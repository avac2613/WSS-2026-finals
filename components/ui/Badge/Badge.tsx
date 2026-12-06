import type { ReactNode } from 'react'
import styles from './Badge.module.css'

/* 상태나 등급을 나타내는 작은 표시
   import Badge from "@/components/ui/Badge/Badge";
   <Badge variant="premium">PREMIUM</Badge>
   <Badge variant="point">+20 P</Badge>
   <Badge variant="success" dot>채택</Badge>   // 앞에 점 표시
   <Badge variant="warning" dot>대기</Badge>
   <Badge>검증 3회</Badge> */

type Variant =
  | 'neutral' // 기본 (회색)
  | 'primary' // 강조 (바이올렛)
  | 'success' // 완료·채택 (초록)
  | 'warning' // 대기 (주황)
  | 'danger' // 반려·실패 (빨강)
  | 'premium' // 프리미엄 (금색)
  | 'point' // 포인트 (청록)

type BadgeProps = {
  children: ReactNode
  variant?: Variant
  /** 앞에 작은 점 표시 (상태 표시용) */
  dot?: boolean
  /** 왼쪽 아이콘 */
  icon?: ReactNode
  className?: string
}

export default function Badge({
  children,
  variant = 'neutral',
  dot = false,
  icon,
  className,
}: BadgeProps) {
  return (
    <span
      className={[styles.badge, styles[variant], className]
        .filter(Boolean)
        .join(' ')}
    >
      {dot && <span className={styles.dot} aria-hidden="true" />}
      {icon}
      {children}
    </span>
  )
}
