'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'
import { LogoMark, SITE_NAME } from '@/components/layout/header/Header'
import styles from './Sidebar.module.css'

type SidebarProps = {
  open: boolean
  onClose: () => void

  // 포인트·프리미엄 정보 (app/(main)/layout.tsx에서 불러와 MainShell이 넘겨 줌)
  points?: number
  isPremium?: boolean
  premiumUntil?: string
}

const svgProps = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

type MenuItem = { label: string; href: string; icon: ReactNode }

const menuGroups: { title: string; items: MenuItem[] }[] = [
  {
    title: '학습',
    items: [
      {
        label: '대시보드',
        href: '/dashboard',
        icon: (
          <svg {...svgProps}>
            <rect x="3" y="3" width="7" height="9" rx="1.5" />
            <rect x="14" y="3" width="7" height="5" rx="1.5" />
            <rect x="14" y="12" width="7" height="9" rx="1.5" />
            <rect x="3" y="16" width="7" height="5" rx="1.5" />
          </svg>
        ),
      },
      {
        label: 'AI 요약하기',
        href: '/ai',
        icon: (
          <svg {...svgProps}>
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
            <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
          </svg>
        ),
      },
      {
        label: '문제 만들기',
        href: '/quiz',
        icon: (
          <svg {...svgProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9.5a2.5 2.5 0 1 1 3.3 2.4c-.5.2-.8.6-.8 1.1v.5M12 16.5h.01" />
          </svg>
        ),
      },
      {
        label: '내 자료실',
        href: '/library',
        icon: (
          <svg {...svgProps}>
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          </svg>
        ),
      },
    ],
  },
  {
    title: '커뮤니티',
    items: [
      {
        label: '둘러보기',
        href: '/community',
        icon: (
          <svg {...svgProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M15.5 8.5l-2 5-5 2 2-5z" />
          </svg>
        ),
      },
      {
        label: '내 공유 자료',
        href: '/community/mine',
        icon: (
          <svg {...svgProps}>
            <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
            <path d="M16 6l-4-4-4 4M12 2v13" />
          </svg>
        ),
      },
    ],
  },
  {
    title: '내 정보',
    items: [
      {
        label: '포인트',
        href: '/points',
        icon: (
          <svg {...svgProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 16V8h3.2a2.4 2.4 0 0 1 0 4.8H9.5" />
          </svg>
        ),
      },
      {
        label: '마이페이지',
        href: '/mypage',
        icon: (
          <svg {...svgProps}>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
        ),
      },
    ],
  },
]

function findActiveHref(pathname: string) {
  const all = menuGroups.flatMap((group) =>
    group.items.map((item) => item.href),
  )
  return all
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0]
}

export default function Sidebar({
  open,
  onClose,
  points,
  isPremium = false,
  premiumUntil,
}: SidebarProps) {
  const pathname = usePathname()
  const activeHref = findActiveHref(pathname)

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  return (
    <>
      <div
        className={
          open ? `${styles.overlay} ${styles.overlayVisible}` : styles.overlay
        }
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        id="app-sidebar"
        className={open ? `${styles.sidebar} ${styles.open}` : styles.sidebar}
        aria-label="주 메뉴"
      >
        <div className={styles.top}>
          <Link href="/dashboard" className={styles.logo} onClick={onClose}>
            <span className={styles.logoMark}>
              <LogoMark />
            </span>
            <span>{SITE_NAME}</span>
          </Link>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="메뉴 닫기"
          >
            <svg {...svgProps}>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <nav className={styles.nav}>
          {menuGroups.map((group) => (
            <div key={group.title} className={styles.group}>
              <p className={styles.groupTitle}>{group.title}</p>
              <ul className={styles.list}>
                {group.items.map((item) => {
                  const active = item.href === activeHref
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={
                          active
                            ? `${styles.link} ${styles.active}`
                            : styles.link
                        }
                        aria-current={active ? 'page' : undefined}
                        onClick={onClose}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles.bottom}>
          {points !== undefined && (
            <Link href="/points" className={styles.pointCard} onClick={onClose}>
              <span className={styles.cardLabel}>내 포인트</span>
              <span className={`${styles.pointValue} tabular`}>
                {points.toLocaleString()}
                <span className={styles.pointUnit}>P</span>
              </span>
            </Link>
          )}

          {isPremium ? (
            <Link
              href="/premium/history"
              className={styles.premiumCard}
              onClick={onClose}
            >
              <span className={styles.premiumTitle}>프리미엄 이용 중</span>
              {premiumUntil && (
                <span className={styles.cardLabel}>{premiumUntil}까지</span>
              )}
            </Link>
          ) : (
            // 혜택 문구는 features/payments/lib/plans.ts의 PREMIUM_BENEFITS와 맞춤
            <Link
              href="/premium"
              className={styles.premiumCard}
              onClick={onClose}
            >
              <span className={styles.premiumTitle}>
                프리미엄으로 업그레이드
              </span>
              <span className={styles.cardLabel}>
                출석 포인트 2배 · 더 많은 요약
              </span>
            </Link>
          )}
        </div>
      </aside>
    </>
  )
}
