import { LinkButton } from '@/components/ui/Button/Button'
import { withNext } from '@/features/auth/lib/redirect'
import { getCurrentUser } from '@/features/auth/lib/session'
import AttendanceButton from '@/features/points/components/AttendanceButton'
import { getAttendanceSummary } from '@/features/points/lib/attendance'
import { getBalance, getPointHistory } from '@/features/points/lib/points'
import styles from './points.module.css'

/* 대시보드의 '오늘의 출석', '내 포인트' 카드 안에 들어가는 내용
   서버 컴포넌트라서 DB에서 직접 읽어 옵니다. */

/** 로그인·본인인증 전일 때 보여 줄 안내 */
function Notice({
  text,
  href,
  label,
}: {
  text: string
  href: string
  label: string
}) {
  return (
    <div className={styles.widget}>
      <p className={styles.widgetHint}>{text}</p>
      <LinkButton href={href} size="sm" variant="secondary">
        {label}
      </LinkButton>
    </div>
  )
}

/** 오늘의 출석: 출석 여부 · 연속 출석일 · 출석 버튼 */
export async function AttendanceWidget() {
  const user = await getCurrentUser()
  if (!user) {
    return (
      <Notice
        text="로그인하면 출석체크하고 포인트를 받을 수 있어요."
        href={withNext('/login', '/dashboard')}
        label="로그인"
      />
    )
  }
  if (!user.verified) {
    return (
      <Notice
        text="본인인증을 마치면 출석체크할 수 있어요."
        href={withNext('/verify', '/dashboard')}
        label="본인인증하기"
      />
    )
  }

  const summary = await getAttendanceSummary(user.id)
  return (
    <div className={styles.widget}>
      <p className={styles.widgetTitle}>
        {summary.attendedToday ? '오늘 출석 완료!' : '아직 출석 전이에요'}
      </p>
      <p className={styles.widgetHint}>
        {summary.streak > 0
          ? `${summary.streak}일 연속 출석 중`
          : '오늘부터 연속 출석을 시작해 보세요'}
        {` · 이번 달 ${summary.attendedDays.length}일 출석`}
      </p>
      <AttendanceButton attended={summary.attendedToday} />
    </div>
  )
}

/** 내 포인트: 잔액 · 최근 변동 3개 */
export async function PointWidget() {
  const user = await getCurrentUser()
  if (!user) {
    return (
      <Notice
        text="로그인하면 내 포인트를 볼 수 있어요."
        href={withNext('/login', '/dashboard')}
        label="로그인"
      />
    )
  }

  const [balance, history] = await Promise.all([
    getBalance(user.id),
    getPointHistory(user.id, 1, 3), // 1페이지, 3개만
  ])
  return (
    <div className={styles.widget}>
      <p className={styles.balance}>
        {balance.toLocaleString('ko-KR')}
        <span className={styles.balanceUnit}>P</span>
      </p>
      {history.items.length > 0 ? (
        <ul className={styles.recentList}>
          {history.items.map((item) => (
            <li key={item.id} className={styles.recentItem}>
              <span className={styles.recentReason}>{item.reason}</span>
              <span className={item.amount > 0 ? styles.plus : styles.minus}>
                {item.amount > 0 ? '+' : ''}
                {item.amount.toLocaleString('ko-KR')} P
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.widgetHint}>아직 포인트 변동이 없어요.</p>
      )}
    </div>
  )
}
