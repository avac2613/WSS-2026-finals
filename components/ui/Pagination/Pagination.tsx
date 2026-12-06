import Link from 'next/link'
import styles from './Pagination.module.css'

/* 페이지 넘김 (커뮤니티 목록, 포인트 내역, 결제 내역 등)
   import Pagination from "@/components/ui/Pagination/Pagination";

   방법 1) 주소로 이동: 각 번호가 링크가 됨 (서버 컴포넌트에서도 사용 가능)
   <Pagination page={3} totalPages={12} getHref={(p) => `/community?page=${p}`} />

   방법 2) 직접 처리: 누른 번호를 받아서 원하는 일을 함 ("use client" 안에서)
   <Pagination page={page} totalPages={12} onChange={setPage} />

   - 페이지가 많으면 1 … 4 5 6 … 12 처럼 가운데를 줄여 보여 줘요.
   - 전체 페이지가 1 이하면 아무것도 보이지 않아요. */

type PaginationProps = {
  /** 현재 페이지 (1부터 시작) */
  page: number
  totalPages: number
  /** 페이지 번호 → 이동할 주소 */
  getHref?: (page: number) => string
  /** 번호를 눌렀을 때 실행 (getHref가 없을 때) */
  onChange?: (page: number) => void
  className?: string
}

/** 보여 줄 번호 목록 만들기: [1, "…", 4, 5, 6, "…", 12] */
function getPageItems(page: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const start = Math.max(2, page - 1)
  const end = Math.min(total - 1, page + 1)
  const items: (number | '…')[] = [1]

  if (start > 2) items.push('…')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < total - 1) items.push('…')
  items.push(total)
  return items
}

export default function Pagination({
  page,
  totalPages,
  getHref,
  onChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null

  const current = Math.min(Math.max(1, page), totalPages)

  /** 번호 하나(또는 화살표)를 링크나 버튼으로 그림 */
  const renderItem = (
    target: number,
    content: React.ReactNode,
    options: {
      label: string
      disabled?: boolean
      active?: boolean
      key: string
    },
  ) => {
    const itemClass = [
      styles.item,
      options.active && styles.active,
      options.disabled && styles.disabled,
    ]
      .filter(Boolean)
      .join(' ')

    if (options.disabled) {
      return (
        <span key={options.key} className={itemClass} aria-hidden="true">
          {content}
        </span>
      )
    }

    if (getHref) {
      return (
        <Link
          key={options.key}
          href={getHref(target)}
          className={itemClass}
          aria-label={options.label}
          aria-current={options.active ? 'page' : undefined}
        >
          {content}
        </Link>
      )
    }

    return (
      <button
        key={options.key}
        type="button"
        className={itemClass}
        onClick={() => onChange?.(target)}
        aria-label={options.label}
        aria-current={options.active ? 'page' : undefined}
      >
        {content}
      </button>
    )
  }

  const arrow = (d: string) => (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )

  return (
    <nav
      aria-label="페이지 이동"
      className={[styles.pagination, className].filter(Boolean).join(' ')}
    >
      {renderItem(current - 1, arrow('M15 6l-6 6 6 6'), {
        key: 'prev',
        label: '이전 페이지',
        disabled: current === 1,
      })}

      {getPageItems(current, totalPages).map((item, index) =>
        item === '…' ? (
          <span key={`gap-${index}`} className={styles.gap} aria-hidden="true">
            …
          </span>
        ) : (
          renderItem(item, item, {
            key: `p-${item}`,
            label: `${item}페이지`,
            active: item === current,
          })
        ),
      )}

      {renderItem(current + 1, arrow('M9 6l6 6-6 6'), {
        key: 'next',
        label: '다음 페이지',
        disabled: current === totalPages,
      })}
    </nav>
  )
}
