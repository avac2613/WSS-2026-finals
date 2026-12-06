import EmptyState from '@/components/ui/EmptyState/EmptyState'
import { formatDateTime } from '@/features/points/lib/date'
import type { PointHistoryItem } from '@/features/points/lib/points'
import styles from './points.module.css'

type Props = {
  items: PointHistoryItem[]
}

/** 포인트 적립·사용 내역 목록 */
export default function PointHistoryList({ items }: Props) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="아직 포인트 내역이 없어요"
        description="출석체크하고 첫 포인트를 받아 보세요."
      />
    )
  }

  return (
    <ul className={styles.historyList}>
      {items.map((item) => (
        <li key={item.id} className={styles.historyItem}>
          <div className={styles.historyMain}>
            <p className={styles.historyReason}>{item.reason}</p>
            <p className={styles.historyMeta}>
              {formatDateTime(item.createdAt)}
            </p>
          </div>
          <div className={styles.historySide}>
            {/* 적립은 +, 사용은 - 로 색을 다르게 */}
            <p className={item.amount > 0 ? styles.plus : styles.minus}>
              {item.amount > 0 ? '+' : ''}
              {item.amount.toLocaleString('ko-KR')} P
            </p>
            <p className={styles.historyMeta}>
              잔액 {item.balanceAfter.toLocaleString('ko-KR')} P
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
