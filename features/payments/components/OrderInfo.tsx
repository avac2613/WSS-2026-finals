import type { ReactNode } from 'react'
import Badge from '@/components/ui/Badge/Badge'
import type { OrderView } from '@/features/payments/lib/orders'
import {
  formatWon,
  methodLabel,
  ORDER_STATUS,
} from '@/features/payments/lib/plans'
import { formatDate, formatDateTime } from '@/features/points/lib/date'
import styles from './payments.module.css'

/** 왼쪽 항목 이름, 오른쪽 값 한 줄 */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** 프리미엄 기간 문구: 결제 전 '30일', 결제 후 '2026.12.04 ~ 2027.01.03' */
function periodText(order: OrderView) {
  if (order.days === 0) return '없음 (후원 상품)'
  if (order.premiumFrom && order.premiumUntil) {
    return `${formatDate(order.premiumFrom)} ~ ${formatDate(order.premiumUntil)}`
  }
  return `${order.days}일`
}

/** 주문 정보 표 (결제 화면 · 결제 상세 화면에서 사용) */
export default function OrderInfo({ order }: { order: OrderView }) {
  const status = ORDER_STATUS[order.status]
  const paid = order.status === 'paid'

  return (
    <dl className={styles.info}>
      <Row label="상품">{order.planName}</Row>
      <Row label="상태">
        <Badge variant={status.badge} dot>
          {status.label}
        </Badge>
      </Row>
      <Row label="상품 금액">{formatWon(order.price)}</Row>
      <Row label="프리미엄 기간">{periodText(order)}</Row>
      {order.bonusPoints > 0 && (
        <Row label="감사 포인트">
          +{order.bonusPoints.toLocaleString('ko-KR')}P
        </Row>
      )}

      {/* 결제가 끝난 주문만 보이는 항목 */}
      {paid && (
        <>
          <Row label="포인트 사용">
            {order.pointsUsed > 0
              ? `${order.pointsUsed.toLocaleString('ko-KR')}P`
              : '사용 안 함'}
          </Row>
          <Row label="결제 금액">
            <strong>{formatWon(order.amount)}</strong>
          </Row>
          <Row label="결제 수단">{methodLabel(order.method)}</Row>
          <Row label="결제일">
            {order.paidAt ? formatDateTime(order.paidAt) : '-'}
          </Row>
        </>
      )}

      <Row label="주문 번호">
        <span className={styles.orderId}>{order.id}</span>
      </Row>
    </dl>
  )
}
