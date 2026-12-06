import { NextResponse, type NextRequest } from 'next/server'
import { asString, fail, readJson, rejectCrossSite } from '@/features/auth/lib/http'
import { consumeRateLimit } from '@/features/auth/lib/rateLimit'
import { getRequestUser } from '@/features/auth/lib/session'
import {
  CommentError,
  isReportReason,
  reportComment,
} from '@/features/comments/server/comments'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증 후 신고할 수 있어요.')

  const parsed = await readJson(request)
  if ('error' in parsed) return parsed.error

  const reason = parsed.body.reason
  if (!isReportReason(reason)) return fail(400, '신고 사유를 골라 주세요.')

  try {
    const limit = await consumeRateLimit(`report:${user.id}`, 10, 60 * 60_000)
    if (!limit.allowed) {
      return fail(429, '신고가 너무 많아요. 잠시 후 다시 시도해 주세요.', {
        retryAfter: limit.retryAfterSec,
      })
    }
    await reportComment(asString(parsed.body.commentId), user.id, reason)
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    if (error instanceof CommentError) return fail(error.status, error.message)
    console.error('[reports POST]', error)
    return fail(500, '신고를 접수하지 못했어요.')
  }
}
