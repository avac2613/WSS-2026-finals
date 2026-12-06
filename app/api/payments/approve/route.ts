import { NextResponse, type NextRequest } from 'next/server'
import {
  asString,
  fail,
  readJson,
  rejectCrossSite,
} from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { payOrder } from '@/features/payments/lib/orders'

/* 결제 승인: POST /api/payments/approve  { orderId, method, usePoints }
   시연용 결제라 실제 결제 회사(PG)와 통신하지 않고 바로 승인합니다. */
export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증을 마친 뒤 결제할 수 있어요.')

  const parsed = await readJson(request)
  if ('error' in parsed) return parsed.error

  const orderId = asString(parsed.body.orderId)
  const method = asString(parsed.body.method)
  const usePoints = parsed.body.usePoints ?? 0

  // 사용할 포인트는 0 이상의 정수만 (문자열·소수·음수가 오면 거부)
  if (
    typeof usePoints !== 'number' ||
    !Number.isInteger(usePoints) ||
    usePoints < 0
  ) {
    return fail(400, '사용할 포인트를 다시 확인해 주세요.')
  }

  const result = await payOrder(user.id, orderId, method, usePoints)
  if (!result.ok) return fail(result.status, result.message)
  return NextResponse.json({ ok: true })
}
