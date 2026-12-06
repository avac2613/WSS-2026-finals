import { NextRequest, NextResponse } from 'next/server'
import mongoose, { Types } from 'mongoose'
import { getRequestUser } from '@/features/auth/lib/session'
import { changePoints, getPointBalance, InsufficientPointsError } from '@/features/points/server/points'
import CommunityMaterial from '@/models/CommunityMaterial'
import PointAccount from '@/models/PointAccount'
import CommunityPurchase from '@/models/CommunityPurchase'
import connectMongoDB from '@/lib/mongodb'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

function isDuplicateKeyError(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000
}

export async function POST(request: NextRequest, context: Context) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ ok: false, message: '로그인이 필요합니다.' }, { status: 401 })

  const { id } = await context.params
  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ ok: false, message: '자료를 찾을 수 없습니다.' }, { status: 404 })
  }

  await connectMongoDB()
  const session = await mongoose.startSession()
  let result: { alreadyPurchased: boolean; balance: number } = { alreadyPurchased: false, balance: 0 }

  try {
    await session.withTransaction(async () => {
      const material = await CommunityMaterial.findOne({ _id: id, isPublic: true }).session(session).lean()
      if (!material) throw Object.assign(new Error('공개 자료를 찾을 수 없습니다.'), { status: 404 })
      if (String(material.ownerId) === user.id) {
        throw Object.assign(new Error('본인이 공개한 자료는 구매할 필요가 없습니다.'), { status: 400 })
      }

      const existing = await CommunityPurchase.findOne({ materialId: id, buyerId: user.id }).session(session).lean()
      if (existing) {
        const account = await PointAccount.findOne({ userId: user.id }).select('balance').session(session).lean()
        result = { alreadyPurchased: true, balance: account?.balance ?? 0 }
        return
      }

      const price = Number(material.pricePoints ?? 0)
      let balance = 0
      if (price > 0) {
        balance = await changePoints({
          userId: user.id,
          amount: -price,
          type: 'material_purchase',
          description: `자료 구매: ${material.title}`.slice(0, 160),
          referenceId: id,
        }, session)
      } else {
        const account = await PointAccount.findOne({ userId: user.id }).select('balance').session(session).lean()
        balance = account?.balance ?? 0
      }

      await CommunityPurchase.create([{
        materialId: material._id,
        buyerId: user.id,
        sellerId: String(material.ownerId),
        pricePoints: price,
      }], { session })
      await CommunityMaterial.updateOne({ _id: id }, { $inc: { purchaseCount: 1 } }, { session })
      result = { alreadyPurchased: false, balance }
    })

    return NextResponse.json({ ok: true, alreadyPurchased: result.alreadyPurchased, balance: result.balance })
  } catch (error) {
    if (error instanceof InsufficientPointsError) {
      return NextResponse.json({ ok: false, message: '보유 포인트가 부족합니다.' }, { status: 402 })
    }
    const status = typeof error === 'object' && error !== null && 'status' in error && typeof error.status === 'number'
      ? error.status
      : 500
    if (isDuplicateKeyError(error)) {
      const existing = await CommunityPurchase.findOne({ materialId: id, buyerId: user.id }).lean()
      if (existing) {
        return NextResponse.json({ ok: true, alreadyPurchased: true, balance: await getPointBalance(user.id) })
      }
    }
    if (status !== 500) {
      return NextResponse.json({ ok: false, message: error instanceof Error ? error.message : '요청을 처리할 수 없습니다.' }, { status })
    }
    console.error('[community purchase]', error)
    return NextResponse.json({ ok: false, message: '자료 구매 중 오류가 발생했습니다.' }, { status: 500 })
  } finally {
    await session.endSession()
  }
}
