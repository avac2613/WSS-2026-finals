import styles from './points.module.css'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

type Props = {
  year: number
  month: number // 1~12
  today: number // 오늘이 며칠인지
  attendedDays: number[] // 출석한 날짜들 (예: [1, 2, 4])
}

/** 이번 달 출석 달력 (출석한 날은 색칠, 오늘은 테두리) */
export default function AttendanceCalendar({
  year,
  month,
  today,
  attendedDays,
}: Props) {
  // 이번 달 1일이 무슨 요일인지(0=일요일)와 마지막 날짜
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()

  // 달력 칸: 1일 앞의 빈칸들 + 1일 ~ 마지막 날
  const cells: (number | null)[] = [
    ...Array<null>(firstWeekday).fill(null),
    ...Array.from({ length: lastDay }, (_, index) => index + 1),
  ]

  return (
    <div className={styles.calendar}>
      <p className={styles.calendarTitle}>
        {year}년 {month}월
      </p>

      {/* 화면 낭독기용 요약 (달력 칸은 눈으로 보는 용도라 읽지 않게 함) */}
      <p className="sr-only">
        {attendedDays.length > 0
          ? `${month}월에 출석한 날: ${attendedDays.map((day) => `${day}일`).join(', ')}`
          : `${month}월에는 아직 출석하지 않았어요.`}
      </p>

      <div className={styles.calendarGrid} aria-hidden="true">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} className={styles.weekday}>
            {weekday}
          </span>
        ))}

        {cells.map((day, index) => {
          if (day === null) return <span key={`blank-${index}`} />

          const className = [
            styles.day,
            attendedDays.includes(day) && styles.attended,
            day === today && styles.today,
            day > today && styles.future,
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <span key={day} className={className}>
              {day}
            </span>
          )
        })}
      </div>

      <div className={styles.legend} aria-hidden="true">
        <span>
          <i className={`${styles.legendMark} ${styles.attended}`} /> 출석한 날
        </span>
        <span>
          <i className={`${styles.legendMark} ${styles.today}`} /> 오늘
        </span>
      </div>
    </div>
  )
}
