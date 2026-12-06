import { NextRequest, NextResponse } from 'next/server'
import { getRequestUser } from '@/features/auth/lib/session'
import {
  createCommunityMaterial,
  listPublicMaterials,
} from '@/features/community/server/community'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams
    const data = await listPublicMaterials({
      q: params.get('q') ?? '',
      tag: params.get('tag') ?? '',
      page: Number(params.get('page') ?? 1),
    })
    return NextResponse.json({ ok: true, ...data }, {
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('[community materials GET]', error)
    return NextResponse.json({ ok: false, message: '공개 자료를 불러오지 못했습니다.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ ok: false, message: '로그인이 필요합니다.' }, { status: 401 })

  try {
    const body = await request.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const category = typeof body.category === 'string' ? body.category.trim() : '미분류'
    const summary = typeof body.summary === 'string' ? body.summary.trim() : ''
    const pricePoints = Number(body.pricePoints)
    const tags: string[] = Array.isArray(body.tags)
      ? body.tags.filter((value: unknown): value is string => typeof value === 'string')
      : []

    if (title.length < 2 || title.length > 120) {
      return NextResponse.json({ ok: false, message: '제목은 2~120자로 입력해 주세요.' }, { status: 400 })
    }
    if (summary.length < 20 || summary.length > 50000) {
      return NextResponse.json({ ok: false, message: '요약 내용은 20~50,000자로 입력해 주세요.' }, { status: 400 })
    }
    if (!Number.isInteger(pricePoints) || pricePoints < 0 || pricePoints > 100000) {
      return NextResponse.json({ ok: false, message: '가격은 0~100,000 포인트의 정수로 입력해 주세요.' }, { status: 400 })
    }


    const material = await createCommunityMaterial({
      ownerId: user.id,
      ownerName: user.name,
      title,
      category: category.slice(0, 80),
      tags: tags.map((tag) => tag.slice(0, 30)),
      summary,
      pricePoints,
    })
    return NextResponse.json({ ok: true, material }, { status: 201 })
  } catch (error) {
    console.error('[community materials POST]', error)
    return NextResponse.json({ ok: false, message: '자료 공개에 실패했습니다.' }, { status: 500 })
  }
}
