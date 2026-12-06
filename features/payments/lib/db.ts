import 'server-only'
import mongoose, { Schema, type Model, type Types } from 'mongoose'
import type { OrderStatus } from '@/features/payments/lib/plans'
import connectMongoDB from '@/lib/mongodb'

/* 프리미엄 결제 주문 (payment_orders 컬렉션)

   주문 = '누가 무엇을 얼마에 사는지' 기록
   1) 상품을 고르면 status: 'pending'(결제 대기)으로 만들어지고
   2) 결제가 끝나면 status: 'paid'(결제 완료)로 바뀌면서 premiumUntil이 채워져요.
   결제 완료된 주문의 premiumUntil이 곧 프리미엄 이용 기간입니다. (회원 정보는 고치지 않음) */

export type PaymentOrderDoc = {
  _id: Types.ObjectId
  userId: Types.ObjectId

  // 주문할 때 상품표(plans.ts)에서 복사해 둔 값 → 나중에 가격이 바뀌어도 이 주문은 그대로
  planId: string
  planName: string
  price: number // 상품 가격 (원)
  days: number // 늘어나는 프리미엄 기간
  bonusPoints: number // 결제하면 주는 포인트

  status: OrderStatus

  // 여기부터는 결제가 끝나야 채워짐
  method: string | null // 결제 수단 id
  pointsUsed: number // 사용한 포인트
  amount: number // 실제 결제 금액 = price - pointsUsed
  premiumFrom: Date | null // 이 주문으로 늘어난 기간의 시작
  premiumUntil: Date | null // 이 주문으로 늘어난 기간의 끝
  paidAt: Date | null
  createdAt: Date
}

const PaymentOrderSchema = new Schema<PaymentOrderDoc>({
  userId: { type: Schema.Types.ObjectId, required: true, index: true },
  planId: { type: String, required: true },
  planName: { type: String, required: true },
  price: { type: Number, required: true },
  days: { type: Number, required: true },
  bonusPoints: { type: Number, required: true },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'paid'],
    default: 'pending',
  },
  method: { type: String, default: null },
  pointsUsed: { type: Number, default: 0 },
  amount: { type: Number, default: 0 },
  premiumFrom: { type: Date, default: null },
  premiumUntil: { type: Date, default: null },
  paidAt: { type: Date, default: null },
  createdAt: { type: Date, required: true, default: Date.now },
})

/* 개발 서버가 코드를 다시 불러와도 모델을 두 번 만들지 않도록 */
export const PaymentOrder =
  (mongoose.models.PaymentOrder as Model<PaymentOrderDoc> | undefined) ??
  mongoose.model<PaymentOrderDoc>(
    'PaymentOrder',
    PaymentOrderSchema,
    'payment_orders',
  )

export async function connectPaymentsDb() {
  await connectMongoDB()
}
