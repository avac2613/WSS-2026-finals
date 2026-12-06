import Link from 'next/link'
import type { ReactNode } from 'react'
import styles from './Tag.module.css'

/* 주제 태그: AI가 뽑은 태그 표시, 커뮤니티 검색 필터
   import Tag from "@/components/ui/Tag/Tag";
   <Tag>운영체제</Tag>                                  // 보기만
   <Tag href="/community?tag=운영체제">운영체제</Tag>    // 누르면 이동
   <Tag active onClick={...}>운영체제</Tag>              // 필터 선택
   <Tag onRemove={...}>운영체제</Tag>                    // 공개 전 태그 편집 (x 버튼)

   ※ onClick, onRemove는 "use client" 컴포넌트 안에서만 넘길 수 있어요. */

type TagProps = {
  children: ReactNode
  /** 있으면 링크로 동작 */
  href?: string
  /** 있으면 버튼으로 동작 */
  onClick?: () => void
  /** 선택된 필터일 때 진하게 표시 */
  active?: boolean
  /** 있으면 오른쪽에 x 버튼 표시 */
  onRemove?: () => void
  /** 앞에 # 붙이기 (기본: 붙임) */
  hash?: boolean
  className?: string
}

export default function Tag({
  children,
  href,
  onClick,
  active = false,
  onRemove,
  hash = true,
  className,
}: TagProps) {
  const tagClass = [
    styles.tag,
    (href || onClick) && styles.clickable,
    active && styles.active,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {hash && <span className={styles.hash}>#</span>}
      {children}
    </>
  )

  // x 버튼이 있으면 바깥은 span, 안쪽에 삭제 버튼
  if (onRemove) {
    return (
      <span className={tagClass}>
        {content}
        <button
          type="button"
          className={styles.remove}
          onClick={onRemove}
          aria-label={`${typeof children === 'string' ? children : '태그'} 삭제`}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </span>
    )
  }

  if (href) {
    return (
      <Link href={href} className={tagClass}>
        {content}
      </Link>
    )
  }

  if (onClick) {
    return (
      <button
        type="button"
        className={tagClass}
        onClick={onClick}
        aria-pressed={active}
      >
        {content}
      </button>
    )
  }

  return <span className={tagClass}>{content}</span>
}
