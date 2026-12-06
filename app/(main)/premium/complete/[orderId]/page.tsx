import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getMyOrder } from '@/features/payments/lib/orders'
import { formatWon } from '@/features/payments/lib/plans'
import { formatDate } from '@/features/points/lib/date'
import { requireUser } from '@/features/points/lib/requireUser'

export const metadata: Metadata = { title: '결제 완료' }

type Props = { params: Promise<{ orderId: string }> }

export default async function CompletePage({ params }: Props) {
  const { orderId } = await params
  const user = await requireUser(`/premium/complete/${orderId}`)

  // 내 주문이고 결제가 끝난 상태일 때만 보여 줌
  const order = await getMyOrder(user.id, orderId)
  if (!order || order.status !== 'paid') notFound()

  // 결제 결과 한 줄 요약
  let summary = `${order.planName} · ${formatWon(order.amount)} 결제`
  if (order.pointsUsed > 0) {
    summary += ` (포인트 ${order.pointsUsed.toLocaleString('ko-KR')}P 사용)`
  }
  // 상품에 따라 다른 안내
  const detail = order.premiumUntil
    ? `${formatDate(order.premiumUntil)}까지 프리미엄을 이용할 수 있어요.`
    : `후원해 주셔서 고마워요! 감사 포인트 ${order.bonusPoints.toLocaleString('ko-KR')}P를 드렸어요.`

  return (
    <PageContainer width="narrow">
      <Card>
        <EmptyState
          icon={
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l5 5 9-10" />
            </svg>
          }
          title="결제가 완료됐어요"
          description={`${summary}. ${detail}`}
          action={
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <LinkButton
                href={`/premium/history/${order.id}`}
                variant="secondary"
              >
                결제 내역 보기
              </LinkButton>
              <LinkButton href="/dashboard">대시보드로</LinkButton>
            </div>
          }
        />
      </Card>
    </PageContainer>
  )
}
