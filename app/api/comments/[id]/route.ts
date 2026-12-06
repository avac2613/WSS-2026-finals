import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { CommentError, deleteComment } from '@/features/comments/server/comments'

export const runtime = 'nodejs'
type Context = { params: Promise<{ id: string }> }

export async function DELETE(request: NextRequest, context: Context) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')

  const { id } = await context.params
  try {
    await deleteComment(id, user.id)
    return NextResponse.json({ ok: true })
  } catch (error) {
    if (error instanceof CommentError) return fail(error.status, error.message)
    console.error('[comments DELETE]', error)
    return fail(500, '댓글을 삭제하지 못했어요.')
  }
}
