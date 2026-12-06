import 'server-only'
import { Types } from 'mongoose'
import {
  connectPaymentsDb,
  PaymentOrder,
  type PaymentOrderDoc,
} from '@/features/payments/lib/db'
import {
  PAYMENT_METHODS,
  POINT_ONLY_METHOD,
  type OrderStatus,
  type Plan,
} from '@/features/payments/lib/plans'
import { DAY_MS } from '@/features/points/lib/date'
import { addPoints, spendPoints } from '@/features/points/lib/points'

/* 프리미엄 결제 (시연용: 실제로 돈이 나가지는 않음)
   흐름: 상품 선택 → createOrder(주문 만들기) → 결제 화면 → payOrder(결제 승인) → 완료 화면

   다른 기능에서 프리미엄인지 확인하는 법 (예: AI 요약 횟수 늘려 주기)
   import { isPremiumUser } from '@/features/payments/lib/orders'
   if (await isPremiumUser(user.id)) { ... } */

/** 화면에 넘길 주문 정보 (DB 값인 ObjectId·Date를 문자열로 바꿔 둠) */
export type OrderView = {
  id: string
  planName: string
  price: number
  days: number
  bonusPoints: number
  status: OrderStatus
  method: string | null
  pointsUsed: number
  amount: number
  premiumFrom: string | null
  premiumUntil: string | null
  paidAt: string | null
  createdAt: string
}

function toView(doc: PaymentOrderDoc): OrderView {
  return {
    id: String(doc._id),
    planName: doc.planName,
    price: doc.price,
    days: doc.days,
    bonusPoints: doc.bonusPoints,
    status: doc.status,
    method: doc.method,
    pointsUsed: doc.pointsUsed,
    amount: doc.amount,
    premiumFrom: doc.premiumFrom?.toISOString() ?? null,
    premiumUntil: doc.premiumUntil?.toISOString() ?? null,
    paidAt: doc.paidAt?.toISOString() ?? null,
    createdAt: doc.createdAt.toISOString(),
  }
}

/* ---------- 1. 주문 만들기 ---------- */
/** 결제 대기 주문을 만들고 주문 번호를 돌려줌 (가격은 서버 상품표 값) */
export async function createOrder(userId: string, plan: Plan) {
  await connectPaymentsDb()
  const order = await PaymentOrder.create({
    userId,
    planId: plan.id,
    planName: plan.name,
    price: plan.price,
    days: plan.days,
    bonusPoints: plan.bonusPoints,
  })
  return String(order._id)
}

/* ---------- 2. 주문 조회 ---------- */
/** 내 주문 하나 (없거나 남의 주문이면 null) */
export async function getMyOrder(userId: string, orderId: string) {
  if (!Types.ObjectId.isValid(orderId)) return null
  await connectPaymentsDb()
  // 주문 번호(_id)와 함께 회원(userId)도 조건에 넣음
  // → 주소창에 남의 주문 번호를 넣어도 찾을 수 없음
  const doc = await PaymentOrder.findOne({
    _id: orderId,
    userId,
  }).lean<PaymentOrderDoc>()
  return doc ? toView(doc) : null
}

const ORDER_PAGE_SIZE = 10 // 한 페이지에 보여 줄 개수

/** 내 결제 내역 한 페이지 (결제 완료된 주문만, 최신순) */
export async function getMyPaidOrders(userId: string, page: number) {
  await connectPaymentsDb()

  // 전체 개수로 마지막 페이지를 구하고, 범위를 벗어난 페이지 번호는 안쪽으로 맞춤
  const total = await PaymentOrder.countDocuments({ userId, status: 'paid' })
  const totalPages = Math.max(1, Math.ceil(total / ORDER_PAGE_SIZE))
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages)

  const docs = await PaymentOrder.find({ userId, status: 'paid' })
    .sort({ paidAt: -1, _id: -1 }) // 결제 시각이 같으면 나중에 만든 주문이 위로
    .skip((current - 1) * ORDER_PAGE_SIZE)
    .limit(ORDER_PAGE_SIZE)
    .lean<PaymentOrderDoc[]>()
  return { orders: docs.map(toView), page: current, totalPages }
}

/* ---------- 3. 프리미엄 확인 ---------- */
/** 지금 프리미엄이면 끝나는 시각, 아니면 null
    (결제 완료된 주문 중 아직 끝나지 않은 것 + 가장 늦게 끝나는 것) */
export async function getPremiumUntil(userId: string) {
  await connectPaymentsDb()
  const order = await PaymentOrder.findOne({
    userId,
    status: 'paid',
    premiumUntil: { $gt: new Date() },
  })
    .sort({ premiumUntil: -1 })
    .lean<PaymentOrderDoc>()
  return order?.premiumUntil ?? null
}

export async function isPremiumUser(userId: string) {
  return (await getPremiumUntil(userId)) !== null
}

/* ---------- 4. 결제 승인 ---------- */
export type PayResult =
  | { ok: true }
  | { ok: false; status: number; message: string }

/** 결제 승인: 포인트 차감 → 프리미엄 기간 계산 → 주문 '결제 완료' → 보너스 포인트 */
export async function payOrder(
  userId: string,
  orderId: string,
  methodId: string,
  usePoints: number,
): Promise<PayResult> {
  if (!Types.ObjectId.isValid(orderId)) {
    return { ok: false, status: 404, message: '주문을 찾을 수 없어요.' }
  }
  await connectPaymentsDb()

  const order = await PaymentOrder.findOne({
    _id: orderId,
    userId,
  }).lean<PaymentOrderDoc>()
  if (!order) {
    return { ok: false, status: 404, message: '주문을 찾을 수 없어요.' }
  }
  if (order.status === 'paid') {
    return { ok: false, status: 409, message: '이미 결제가 끝난 주문이에요.' }
  }
  if (usePoints > order.price) {
    return {
      ok: false,
      status: 400,
      message: '상품 가격보다 많은 포인트는 쓸 수 없어요.',
    }
  }

  // 실제 결제 금액. 0원이면 포인트로 전액 결제한 것
  const amount = order.price - usePoints
  const method =
    amount === 0
      ? POINT_ONLY_METHOD.id
      : PAYMENT_METHODS.find((item) => item.id === methodId)?.id
  if (!method) {
    return { ok: false, status: 400, message: '결제 수단을 선택해 주세요.' }
  }

  // ① 포인트 차감 (잔액이 모자라면 여기서 멈춤 → 아무것도 바뀌지 않음)
  if (usePoints > 0) {
    const spent = await spendPoints(
      userId,
      usePoints,
      `${order.planName} 결제에 사용`,
      'premium',
    )
    if (!spent) {
      return { ok: false, status: 400, message: '포인트가 부족해요.' }
    }
  }

  // ② 프리미엄 기간 계산: 이미 프리미엄이면 끝나는 날 뒤에 이어 붙임
  const now = new Date()
  let premiumFrom: Date | null = null
  let premiumUntil: Date | null = null
  if (order.days > 0) {
    premiumFrom = (await getPremiumUntil(userId)) ?? now
    premiumUntil = new Date(premiumFrom.getTime() + order.days * DAY_MS)
  }

  // ③ 주문을 '결제 완료'로 바꿈
  //    status가 'pending'인 주문만 바뀌므로, 결제 요청이 동시에 두 번 와도 한 번만 성공함
  const result = await PaymentOrder.updateOne(
    { _id: orderId, status: 'pending' },
    {
      $set: {
        status: 'paid',
        method,
        pointsUsed: usePoints,
        amount,
        premiumFrom,
        premiumUntil,
        paidAt: now,
      },
    },
  )
  if (result.modifiedCount === 0) {
    // 다른 요청이 먼저 결제를 끝낸 경우 → ①에서 뺀 포인트를 돌려줌
    if (usePoints > 0) {
      await addPoints(
        userId,
        usePoints,
        `${order.planName} 중복 결제 환불`,
        'refund',
      )
    }
    return { ok: false, status: 409, message: '이미 결제가 끝난 주문이에요.' }
  }

  // ④ 결제 보너스 포인트 지급 (후원하기 → 300P)
  if (order.bonusPoints > 0) {
    await addPoints(
      userId,
      order.bonusPoints,
      `${order.planName} 감사 포인트`,
      'premium',
    )
  }
  return { ok: true }
}
