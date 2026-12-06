import { NextRequest, NextResponse } from 'next/server'
import { getRequestUser } from '@/features/auth/lib/session'
import CommunityMaterial from '@/models/CommunityMaterial'
import CommunityPurchase from '@/models/CommunityPurchase'
import { Types } from 'mongoose'
import connectMongoDB from '@/lib/mongodb'
import { createCorrectionSuggestion, getCommunitySuggestions } from '@/features/community/server/community'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params
  const user = await getRequestUser(request)
  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ ok: false, message: '자료를 찾을 수 없습니다.' }, { status: 404 })
  }
  try {
    await connectMongoDB()
    const material = await CommunityMaterial.findById(id).select('ownerId isPublic pricePoints').lean()
    if (!material) {
      return NextResponse.json({ ok: false, message: '자료를 찾을 수 없습니다.' }, { status: 404 })
    }
    const isOwner = String(material.ownerId) === user?.id
    const purchased = user && Number(material.pricePoints ?? 0) > 0
      ? await CommunityPurchase.exists({ materialId: material._id, buyerId: user.id })
      : false
    if (!material.isPublic && !isOwner && !purchased) {
      return NextResponse.json({ ok: false, message: '자료를 찾을 수 없습니다.' }, { status: 404 })
    }
    if (Number(material.pricePoints ?? 0) > 0 && !isOwner && !purchased) {
      return NextResponse.json({ ok: false, message: '자료를 구매한 사용자만 수정 의견을 확인할 수 있습니다.' }, { status: 403 })
    }
    const suggestions = await getCommunitySuggestions(id, user?.id)
    return NextResponse.json({ ok: true, suggestions }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('[community suggestions GET]', error)
    return NextResponse.json({ ok: false, message: '수정 의견을 불러오지 못했습니다.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest, context: Context) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ ok: false, message: '로그인이 필요합니다.' }, { status: 401 })
  const { id } = await context.params
  try {
    const body = await request.json()
    const content = typeof body.content === 'string' ? body.content.trim() : ''
    if (content.length < 10 || content.length > 2000) {
      return NextResponse.json({ ok: false, message: '수정 의견은 10~2,000자로 입력해 주세요.' }, { status: 400 })
    }
    const suggestion = await createCorrectionSuggestion({
      materialId: id,
      authorId: user.id,
      authorName: user.name,
      content,
    })
    return NextResponse.json({ ok: true, suggestion }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : '수정 의견을 등록하지 못했습니다.'
    const duplicate = typeof error === 'object' && error !== null && 'code' in error && error.code === 11000
    const status = message.includes('이미') || duplicate ? 409 : 400
    return NextResponse.json({ ok: false, message: duplicate ? '이미 검토 대기 중인 수정 의견이 있습니다.' : message }, { status })
  }
}
