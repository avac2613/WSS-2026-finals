import Link from 'next/link'
import Badge from '@/components/ui/Badge/Badge'
import Button, { LinkButton } from '@/components/ui/Button/Button'
import ThemeToggle from '@/components/layout/themeToggle/ThemeToggle'
import styles from './Header.module.css'

export const SITE_NAME = 'StudyNote'

type HeaderProps = {
  variant?: 'full' | 'minimal' | 'app'
  onMenuClick?: () => void

  // 로그인·포인트·프리미엄·출석 정보 (app/(main)/layout.tsx에서 불러와 MainShell이 넘겨 줌)
  isLoggedIn?: boolean
  userName?: string
  onLogout?: () => void
  points?: number
  isPremium?: boolean
  attendedToday?: boolean
  onAttend?: () => void
}

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export function LogoMark({ size = 18 }: { size?: number }) {
  return (
    <svg {...svgProps} width={size} height={size}>
      <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
      <path d="M14 3v6h6M8 13h8M8 17h5" />
    </svg>
  )
}

export default function Header({
  variant = 'full',
  onMenuClick,
  isLoggedIn = false,
  userName,
  onLogout,
  points,
  isPremium = false,
  attendedToday = false,
  onAttend,
}: HeaderProps) {
  const headerClass = [styles.header, styles[variant]].filter(Boolean).join(' ')

  return (
    <header className={headerClass}>
      <div className={styles.left}>
        {onMenuClick && (
          <button
            type="button"
            className={styles.menuButton}
            onClick={onMenuClick}
            aria-label="메뉴 열기"
            aria-controls="app-sidebar"
          >
            <svg {...svgProps} width={20} height={20}>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        <Link href="/" className={styles.logo}>
          <span className={styles.logoMark}>
            <LogoMark />
          </span>
          <span>{SITE_NAME}</span>
        </Link>
      </div>

      <div className={styles.right}>
        {variant === 'app' && isLoggedIn && (
          <>
            {onAttend && (
              <Button
                variant="secondary"
                size="sm"
                onClick={onAttend}
                disabled={attendedToday}
                className={styles.attend}
              >
                {attendedToday ? '출석 완료' : '출석체크'}
              </Button>
            )}
            {points !== undefined && (
              <Link
                href="/points"
                className={`${styles.points} tabular`}
                aria-label={`포인트 ${points}점`}
              >
                <span className={styles.pointDot} aria-hidden="true" />
                {points.toLocaleString()} P
              </Link>
            )}
            {isPremium && (
              <Link href="/premium" className={styles.premium}>
                <Badge variant="premium">PREMIUM</Badge>
              </Link>
            )}
          </>
        )}

        <ThemeToggle />

        {variant !== 'minimal' &&
          (isLoggedIn ? (
            <>
              {userName && (
                <span className={styles.userName}>{userName}님</span>
              )}
              <Button variant="ghost" size="sm" onClick={onLogout}>
                로그아웃
              </Button>
            </>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm">
                로그인
              </LinkButton>
              <LinkButton href="/signup" size="sm" className={styles.signup}>
                회원가입
              </LinkButton>
            </>
          ))}
      </div>
    </header>
  )
}
