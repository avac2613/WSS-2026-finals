import type { Metadata } from 'next'
import Card from '@/components/ui/Card/Card'
import Pagination from '@/components/ui/Pagination/Pagination'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import AttendanceButton from '@/features/points/components/AttendanceButton'
import AttendanceCalendar from '@/features/points/components/AttendanceCalendar'
import PointHistoryList from '@/features/points/components/PointHistoryList'
import styles from '@/features/points/components/points.module.css'
import {
  ATTENDANCE_POINTS,
  getAttendanceSummary,
  PREMIUM_ATTENDANCE_POINTS,
  STREAK_BONUS_DAYS,
  STREAK_BONUS_POINTS,
} from '@/features/points/lib/attendance'
import { getBalance, getPointHistory } from '@/features/points/lib/points'
import { requireUser } from '@/features/points/lib/requireUser'

export const metadata: Metadata = { title: '포인트' }

type Props = { searchParams: Promise<{ page?: string }> }

export default async function PointsPage({ searchParams }: Props) {
  const user = await requireUser('/points')
  const { page } = await searchParams

  // 잔액 · 출석 현황 · 내역을 한꺼번에 불러옴
  const [balance, attendance, history] = await Promise.all([
    getBalance(user.id),
    getAttendanceSummary(user.id),
    getPointHistory(user.id, Number(page)),
  ])

  return (
    <PageContainer
      title="포인트"
      description="출석하고, 자료를 공유하고, 검증에 참여해 포인트를 모으세요."
    >
      <div className={styles.topGrid}>
        <Card title="내 포인트">
          <p className={styles.balance}>
            {balance.toLocaleString('ko-KR')}
            <span className={styles.balanceUnit}>P</span>
          </p>
          <ul className={styles.rules}>
            <li>
              출석체크 (프리미엄은 2배)
              <strong>
                +{ATTENDANCE_POINTS}P / +{PREMIUM_ATTENDANCE_POINTS}P
              </strong>
            </li>
            <li>
              {STREAK_BONUS_DAYS}일 연속 출석할 때마다
              <strong>+{STREAK_BONUS_POINTS}P</strong>
            </li>
            <li>
              프리미엄 결제할 때 사용
              <strong>1P = 1원</strong>
            </li>
          </ul>
        </Card>

        <Card
          title="출석체크"
          description={
            attendance.streak > 0
              ? `${attendance.streak}일 연속 출석 중 · 이번 달 ${attendance.attendedDays.length}일 출석`
              : '하루에 한 번, 한국 시간 자정에 초기화돼요.'
          }
          action={<AttendanceButton attended={attendance.attendedToday} />}
        >
          <AttendanceCalendar
            year={attendance.year}
            month={attendance.month}
            today={attendance.today}
            attendedDays={attendance.attendedDays}
          />
        </Card>
      </div>

      <Card title="포인트 내역">
        <PointHistoryList items={history.items} />
        <Pagination
          page={history.page}
          totalPages={history.totalPages}
          getHref={(target) => `/points?page=${target}`}
          className={styles.pagination}
        />
      </Card>
    </PageContainer>
  )
}
