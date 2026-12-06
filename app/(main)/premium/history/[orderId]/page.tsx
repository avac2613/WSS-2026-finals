import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import OrderInfo from '@/features/payments/components/OrderInfo'
import { getMyOrder } from '@/features/payments/lib/orders'
import { requireUser } from '@/features/points/lib/requireUser'

export const metadata: Metadata = { title: '결제 상세' }

type Props = { params: Promise<{ orderId: string }> }

export default async function PaymentDetailPage({ params }: Props) {
  const { orderId } = await params
  const user = await requireUser(`/premium/history/${orderId}`)

  // 남의 주문 번호를 주소창에 넣으면 null → 404 화면
  const order = await getMyOrder(user.id, orderId)
  if (!order) notFound()

  return (
    <PageContainer
      title="결제 상세"
      width="narrow"
      actions={
        <LinkButton href="/premium/history" variant="secondary">
          목록으로
        </LinkButton>
      }
    >
      <Card>
        <OrderInfo order={order} />
      </Card>
    </PageContainer>
  )
}
