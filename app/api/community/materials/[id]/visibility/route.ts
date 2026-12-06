import { NextRequest, NextResponse } from 'next/server'
import { getRequestUser } from '@/features/auth/lib/session'
import { setMaterialVisibility } from '@/features/community/server/community'

type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, context: Context) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ ok: false, message: '로그인이 필요합니다.' }, { status: 401 })
  const { id } = await context.params
  try {
    const body = await request.json()
    if (typeof body.isPublic !== 'boolean') {
      return NextResponse.json({ ok: false, message: '공개 상태 값이 올바르지 않습니다.' }, { status: 400 })
    }
    const updated = await setMaterialVisibility(id, user.id, body.isPublic)
    if (!updated) return NextResponse.json({ ok: false, message: '자료를 찾을 수 없습니다.' }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[community visibility]', error)
    return NextResponse.json({ ok: false, message: '공개 상태를 변경하지 못했습니다.' }, { status: 500 })
  }
}
