import { NextRequest, NextResponse } from 'next/server'
import mongoose, { Types } from 'mongoose'
import { getRequestUser } from '@/features/auth/lib/session'
import { CORRECTION_REWARD_POINTS } from '@/features/community/server/community'
import { changePoints } from '@/features/points/server/points'
import CommunityMaterial from '@/models/CommunityMaterial'
import CommunitySuggestion from '@/models/CommunitySuggestion'
import connectMongoDB from '@/lib/mongodb'

type Context = { params: Promise<{ suggestionId: string }> }

class AcceptRouteError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'AcceptRouteError'
    this.status = status
  }
}

export async function POST(request: NextRequest, context: Context) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ ok: false, message: '로그인이 필요합니다.' }, { status: 401 })

  const { suggestionId } = await context.params
  if (!Types.ObjectId.isValid(suggestionId)) {
    return NextResponse.json({ ok: false, message: '수정 의견을 찾을 수 없습니다.' }, { status: 404 })
  }

  await connectMongoDB()
  const session = await mongoose.startSession()

  try {
    await session.withTransaction(async () => {
      const suggestion = await CommunitySuggestion.findById(suggestionId).session(session).lean()
      if (!suggestion) throw new AcceptRouteError('수정 의견을 찾을 수 없습니다.', 404)

      const material = await CommunityMaterial.findById(suggestion.materialId).select('ownerId').session(session).lean()
      if (!material || String(material.ownerId) !== user.id) {
        throw new AcceptRouteError('자료 작성자만 수정 의견을 채택할 수 있습니다.', 403)
      }
      if (String(suggestion.authorId) === user.id) {
        throw new AcceptRouteError('본인의 수정 의견은 채택할 수 없습니다.', 400)
      }

      const accepted = await CommunitySuggestion.findOneAndUpdate(
        { _id: suggestionId, status: 'pending' },
        { $set: { status: 'accepted', rewardPoints: CORRECTION_REWARD_POINTS, acceptedAt: new Date() } },
        { returnDocument: 'after', session },
      ).lean()
      if (!accepted) throw new AcceptRouteError('이미 처리된 수정 의견입니다.', 409)

      await changePoints({
        userId: String(accepted.authorId),
        amount: CORRECTION_REWARD_POINTS,
        type: 'correction_reward',
        description: '수정 의견 채택 보상',
        referenceId: suggestionId,
      }, session)

      const update = await CommunityMaterial.updateOne(
        { _id: material._id },
        { $inc: { verificationCount: 1 } },
        { session },
      )
      if (update.matchedCount !== 1) {
        throw new Error('자료 검증 횟수를 갱신하지 못했습니다.')
      }
    })

    return NextResponse.json({ ok: true, rewardPoints: CORRECTION_REWARD_POINTS })
  } catch (error) {
    if (error instanceof AcceptRouteError) {
      return NextResponse.json({ ok: false, message: error.message }, { status: error.status })
    }
    console.error('[community suggestion accept]', error)
    return NextResponse.json({ ok: false, message: '수정 의견을 채택하지 못했습니다.' }, { status: 500 })
  } finally {
    await session.endSession()
  }
}
