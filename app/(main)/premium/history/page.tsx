import type { Metadata } from 'next'
import Link from 'next/link'
import Badge from '@/components/ui/Badge/Badge'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import Pagination from '@/components/ui/Pagination/Pagination'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import styles from '@/features/payments/components/payments.module.css'
import { getMyPaidOrders } from '@/features/payments/lib/orders'
import { formatWon, methodLabel } from '@/features/payments/lib/plans'
import { formatDateTime } from '@/features/points/lib/date'
import { requireUser } from '@/features/points/lib/requireUser'

export const metadata: Metadata = { title: '결제 내역' }

type Props = { searchParams: Promise<{ page?: string }> }

export default async function PaymentHistoryPage({ searchParams }: Props) {
  const user = await requireUser('/premium/history')
  const { page } = await searchParams

  // 로그인한 본인의 결제 완료 주문만
  const {
    orders,
    page: current,
    totalPages,
  } = await getMyPaidOrders(user.id, Number(page))

  return (
    <PageContainer title="결제 내역" width="narrow">
      <Card>
        {orders.length === 0 ? (
          <EmptyState
            title="아직 결제 내역이 없어요"
            action={<LinkButton href="/premium">프리미엄 보러 가기</LinkButton>}
          />
        ) : (
          <ul className={styles.orderList}>
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/premium/history/${order.id}`}
                  className={styles.orderItem}
                >
                  <div>
                    <p className={styles.orderName}>{order.planName}</p>
                    <p className={styles.orderMeta}>
                      {order.paidAt && formatDateTime(order.paidAt)} ·{' '}
                      {methodLabel(order.method)}
                    </p>
                  </div>
                  <div className={styles.orderSide}>
                    <p className={styles.orderAmount}>
                      {formatWon(order.amount)}
                    </p>
                    <Badge variant="success">결제 완료</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <Pagination
          page={current}
          totalPages={totalPages}
          getHref={(target) => `/premium/history?page=${target}`}
          className={styles.pagination}
        />
      </Card>
    </PageContainer>
  )
}
