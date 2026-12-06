'use client'

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import styles from './Tabs.module.css'

/* 탭 (커뮤니티 자료 상세의 미리보기 · 댓글 · 수정 의견 등)
   import Tabs from "@/components/ui/Tabs/Tabs";

   <Tabs
     items={[
       { id: "preview", label: "미리보기", content: <미리보기 /> },
       { id: "comments", label: "댓글", count: 12, content: <댓글 목록 /> },
       { id: "suggestions", label: "수정 의견", count: 3, content: <수정 의견 목록 /> },
     ]}
   />

   - 탭마다 content에 각자 만든 화면을 넣으면 돼요.
   - 바깥에서 선택 탭을 관리하려면 value, onChange를 함께 넘기세요.
   - 키보드 ← → 로도 탭을 옮길 수 있어요. */

export type TabItem = {
  id: string
  label: string
  /** 이름 옆 숫자 (댓글 수 등) */
  count?: number
  content: ReactNode
}

type TabsProps = {
  items: TabItem[]
  /** 처음 선택할 탭 id (없으면 첫 번째) */
  defaultValue?: string
  /** 바깥에서 선택 탭을 관리할 때 */
  value?: string
  onChange?: (id: string) => void
  className?: string
}

export default function Tabs({
  items,
  defaultValue,
  value,
  onChange,
  className,
}: TabsProps) {
  const baseId = useId()
  const [innerValue, setInnerValue] = useState(defaultValue ?? items[0]?.id)
  const current = value ?? innerValue
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  const select = (id: string) => {
    setInnerValue(id)
    onChange?.(id)
  }

  // ← → Home End 로 탭 이동
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    let next = -1
    if (event.key === 'ArrowRight') next = (index + 1) % items.length
    if (event.key === 'ArrowLeft')
      next = (index - 1 + items.length) % items.length
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = items.length - 1
    if (next < 0) return
    event.preventDefault()
    select(items[next].id)
    tabRefs.current[next]?.focus()
  }

  const active = items.find((item) => item.id === current) ?? items[0]

  return (
    <div className={[styles.tabs, className].filter(Boolean).join(' ')}>
      <div role="tablist" className={styles.list}>
        {items.map((item, index) => {
          const selected = item.id === active?.id
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              className={
                selected ? `${styles.tab} ${styles.selected}` : styles.tab
              }
              onClick={() => select(item.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              {item.label}
              {item.count !== undefined && (
                <span className={`${styles.count} tabular`}>{item.count}</span>
              )}
            </button>
          )
        })}
      </div>

      {active && (
        <div
          role="tabpanel"
          id={`${baseId}-panel-${active.id}`}
          aria-labelledby={`${baseId}-tab-${active.id}`}
          className={styles.panel}
        >
          {active.content}
        </div>
      )}
    </div>
  )
}
