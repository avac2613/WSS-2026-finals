import { NextResponse, type NextRequest } from 'next/server'
import {
  asString,
  fail,
  getClientIp,
  readJson,
  rejectCrossSite,
} from '@/features/auth/lib/http'
import { verifyDummyPassword, verifyPassword } from '@/features/auth/lib/password'
import {
  checkRateLimit,
  consumeRateLimit,
  resetRateLimit,
} from '@/features/auth/lib/rateLimit'
import { createSession, setSessionCookie } from '@/features/auth/lib/session'
import { findUserByEmail } from '@/features/auth/lib/users'
import {
  normalizeEmail,
  PASSWORD_MAX,
  validateEmail,
} from '@/features/auth/lib/validation'

const WRONG_LOGIN = '이메일 또는 비밀번호가 올바르지 않아요.'
const IP_LIMIT = 30
const ACCOUNT_LIMIT = 5
const WINDOW_MS = 15 * 60 * 1000

/* 로그인: POST /api/auth/login  { email, password }
   - IP당 15분 30번, 계정당 15분 5번 실패까지 (무차별 대입 방지)
   - 없는 이메일도 같은 메시지·비슷한 시간으로 응답 (가입 여부 노출 방지) */
export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const ipLimit = await consumeRateLimit(
    `login:ip:${getClientIp(request)}`,
    IP_LIMIT,
    WINDOW_MS,
  )
  if (!ipLimit.allowed) {
    return tooMany(ipLimit.retryAfterSec)
  }

  const parsed = await readJson(request)
  if ('error' in parsed) return parsed.error

  const email = normalizeEmail(asString(parsed.body.email))
  const password = asString(parsed.body.password)

  if (validateEmail(email) || !password || password.length > PASSWORD_MAX) {
    return fail(400, '이메일과 비밀번호를 확인해 주세요.')
  }

  const accountKey = `login:account:${email}`
  const accountLimit = await checkRateLimit(accountKey, ACCOUNT_LIMIT)
  if (!accountLimit.allowed) {
    return tooMany(accountLimit.retryAfterSec)
  }

  const user = await findUserByEmail(email)
  const matched = user
    ? await verifyPassword(password, user.passwordHash)
    : await verifyDummyPassword(password)

  if (!user || !matched) {
    await consumeRateLimit(accountKey, ACCOUNT_LIMIT, WINDOW_MS)
    return fail(401, WRONG_LOGIN)
  }

  await resetRateLimit(accountKey)

  const response = NextResponse.json({
    ok: true,
    verified: user.verifiedAt !== null,
  })
  setSessionCookie(response, await createSession(user.id))
  return response
}

function tooMany(retryAfterSec: number) {
  return fail(429, '로그인 시도가 너무 많아요. 잠시 후 다시 시도해 주세요.', {
    retryAfter: retryAfterSec,
  })
}
