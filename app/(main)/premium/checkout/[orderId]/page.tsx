import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Card from '@/components/ui/Card/Card'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import CheckoutForm from '@/features/payments/components/CheckoutForm'
import OrderInfo from '@/features/payments/components/OrderInfo'
import { getMyOrder } from '@/features/payments/lib/orders'
import { getBalance } from '@/features/points/lib/points'
import { requireUser } from '@/features/points/lib/requireUser'

export const metadata: Metadata = { title: '결제하기' }

type Props = { params: Promise<{ orderId: string }> }

export default async function CheckoutPage({ params }: Props) {
  const { orderId } = await params
  const user = await requireUser(`/premium/checkout/${orderId}`)

  // 내 주문만 불러옴 (없거나 남의 주문이면 404)
  const order = await getMyOrder(user.id, orderId)
  if (!order) notFound()
  // 이미 결제한 주문이면 완료 화면으로
  if (order.status === 'paid') redirect(`/premium/complete/${order.id}`)

  const balance = await getBalance(user.id)

  return (
    <PageContainer title="결제하기" width="narrow">
      <Card title="주문 내역">
        <OrderInfo order={order} />
      </Card>

      {/* 포인트 사용 · 결제 수단 · 결제하기 (화면에서 바로 바뀌는 부분이라 클라이언트 컴포넌트) */}
      <CheckoutForm orderId={order.id} price={order.price} balance={balance} />
    </PageContainer>
  )
}
