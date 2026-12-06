import { NextResponse, type NextRequest } from 'next/server'
import { fail, readJson, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { createOrder } from '@/features/payments/lib/orders'
import { findPlan } from '@/features/payments/lib/plans'

/* 주문 만들기: POST /api/payments/orders  { planId }  →  { ok, orderId }
   가격은 받지 않음! 상품 id로 서버 상품표(plans.ts)에서 찾은 가격만 씀 */
export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증을 마친 뒤 결제할 수 있어요.')

  const parsed = await readJson(request)
  if ('error' in parsed) return parsed.error

  const plan = findPlan(parsed.body.planId)
  if (!plan) return fail(400, '상품을 다시 선택해 주세요.')

  const orderId = await createOrder(user.id, plan)
  return NextResponse.json({ ok: true, orderId }, { status: 201 })
}
