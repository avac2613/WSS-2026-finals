import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { deleteLecture } from '@/lib/lectures'

type Context = { params: Promise<{ id: string }> }

/* 내 자료 삭제: DELETE /api/library/:id
   본인 자료가 아니면 없는 자료와 똑같이 404 (남의 자료 id 존재 여부 노출 방지) */
export async function DELETE(request: NextRequest, { params }: Context) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')

  const { id } = await params
  const deleted = await deleteLecture(id, user.id)
  if (!deleted) return fail(404, '자료를 찾을 수 없어요.')

  return NextResponse.json({ ok: true })
}
