'use client'

import { useId, useState, type FormEvent } from 'react'
import styles from './SearchBar.module.css'

/* 검색창 (커뮤니티 둘러보기, 내 자료실 등)
   import SearchBar from "@/components/ui/SearchBar/SearchBar";

   방법 1) 주소로 이동: 엔터를 누르면 /community?q=검색어 로 이동
   <SearchBar action="/community" defaultValue={q} />

   방법 2) 직접 처리: 검색어를 받아서 원하는 일을 함
   <SearchBar onSearch={(query) => { ... }} />   // TODO: 검색 처리는 쓰는 쪽에서

   - 입력 중일 때 오른쪽 x 버튼으로 지울 수 있어요. */

type SearchBarProps = {
  /** 이동할 주소 (예: "/community"). 넘기면 ?q=검색어 로 이동 */
  action?: string
  /** 주소에 붙을 이름 (기본: "q") */
  name?: string
  /** 엔터·검색 버튼을 눌렀을 때 실행 (action이 없을 때) */
  onSearch?: (query: string) => void
  defaultValue?: string
  placeholder?: string
  /** 화면에는 안 보이지만 스크린리더가 읽는 이름 */
  label?: string
  size?: 'md' | 'lg'
  className?: string
}

export default function SearchBar({
  action,
  name = 'q',
  onSearch,
  defaultValue = '',
  placeholder = '검색어를 입력하세요',
  label = '검색',
  size = 'md',
  className,
}: SearchBarProps) {
  const inputId = useId()
  const [query, setQuery] = useState(defaultValue)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    // action이 있으면 브라우저 기본 동작(주소 이동)을 그대로 사용
    if (action) return
    event.preventDefault()
    onSearch?.(query.trim())
  }

  return (
    <form
      role="search"
      action={action}
      method="get"
      onSubmit={handleSubmit}
      className={[styles.search, styles[size], className]
        .filter(Boolean)
        .join(' ')}
    >
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <svg
        className={styles.icon}
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        id={inputId}
        type="search"
        name={name}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        className={styles.input}
        autoComplete="off"
        enterKeyHint="search"
      />
      {query && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => setQuery('')}
          aria-label="검색어 지우기"
        >
          <svg
            width="14"
            height="14"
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
      )}
      <button type="submit" className={styles.submit}>
        검색
      </button>
    </form>
  )
}
