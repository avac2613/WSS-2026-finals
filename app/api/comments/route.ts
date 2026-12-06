import { NextResponse, type NextRequest } from 'next/server'
import { asString, fail, readJson, rejectCrossSite } from '@/features/auth/lib/http'
import { consumeRateLimit } from '@/features/auth/lib/rateLimit'
import { getRequestUser } from '@/features/auth/lib/session'
import {
  CommentError,
  createComment,
  listComments,
  normalizeContent,
} from '@/features/comments/server/comments'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  const materialId = request.nextUrl.searchParams.get('materialId') ?? ''
  try {
    const user = await getRequestUser(request)
    const comments = await listComments(materialId, user?.id)
    return NextResponse.json(
      { ok: true, comments, canWrite: Boolean(user?.verified) },
      { headers: { 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if (error instanceof CommentError) return fail(error.status, error.message)
    console.error('[comments GET]', error)
    return fail(500, '댓글을 불러오지 못했어요.')
  }
}

export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증 후 댓글을 쓸 수 있어요.')

  const parsed = await readJson(request)
  if ('error' in parsed) return parsed.error

  try {
    const content = normalizeContent(parsed.body.content)
    const limit = await consumeRateLimit(`comment:${user.id}`, 5, 60_000)
    if (!limit.allowed) {
      return fail(429, '댓글을 너무 빨리 쓰고 있어요. 잠시 후 다시 시도해 주세요.', {
        retryAfter: limit.retryAfterSec,
      })
    }
    const comment = await createComment({
      materialId: asString(parsed.body.materialId),
      authorId: user.id,
      authorName: user.name,
      content,
    })
    return NextResponse.json({ ok: true, comment }, { status: 201 })
  } catch (error) {
    if (error instanceof CommentError) return fail(error.status, error.message)
    console.error('[comments POST]', error)
    return fail(500, '댓글을 등록하지 못했어요.')
  }
}
