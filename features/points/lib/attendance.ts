import 'server-only'
import { isUniqueViolation } from '@/features/auth/lib/db'
import { isPremiumUser } from '@/features/payments/lib/orders'
import { DAY_MS, kstDate } from '@/features/points/lib/date'
import { Attendance, connectPointsDb } from '@/features/points/lib/db'
import { addPoints } from '@/features/points/lib/points'

/* ---------- 출석체크 규칙 ---------- */
export const ATTENDANCE_POINTS = 10 // 하루 출석 포인트
export const PREMIUM_ATTENDANCE_POINTS = 20 // 프리미엄 회원은 2배
export const STREAK_BONUS_DAYS = 7 // 7일 연속 출석할 때마다
export const STREAK_BONUS_POINTS = 50 // 추가로 주는 보너스

export type CheckInResult =
  | { ok: true; points: number; streak: number; bonus: number }
  | { ok: false } // 오늘 이미 출석함

/** 출석체크 (날짜는 브라우저가 아니라 서버의 한국 날짜 기준) */
export async function checkIn(userId: string): Promise<CheckInResult> {
  await connectPointsDb()
  const now = Date.now()
  const today = kstDate(now)
  const yesterday = kstDate(now - DAY_MS)

  // 1) 어제도 출석했으면 연속 일수 +1, 아니면 1일부터 다시 시작
  const yesterdayRecord = await Attendance.findOne({
    userId,
    date: yesterday,
  }).lean()
  const streak = yesterdayRecord ? yesterdayRecord.streak + 1 : 1

  // 2) 받을 포인트 = 기본 포인트(프리미엄은 2배) + 7일마다 보너스
  const base = (await isPremiumUser(userId))
    ? PREMIUM_ATTENDANCE_POINTS
    : ATTENDANCE_POINTS
  const bonus = streak % STREAK_BONUS_DAYS === 0 ? STREAK_BONUS_POINTS : 0
  const points = base + bonus

  // 3) 오늘 출석 기록 저장
  //    오늘 기록이 이미 있으면 DB가 중복 오류를 냄 (회원+날짜 unique 색인) → 이미 출석한 것
  try {
    await Attendance.create({ userId, date: today, streak, points })
  } catch (error) {
    if (isUniqueViolation(error)) return { ok: false }
    throw error
  }

  // 4) 포인트 지급 (내역에 남을 문구도 같이)
  let reason = streak > 1 ? `출석체크 (${streak}일 연속)` : '출석체크'
  if (bonus > 0) reason += ' + 연속 출석 보너스'
  await addPoints(userId, points, reason, 'attendance')

  return { ok: true, points, streak, bonus }
}

/** 오늘 출석했는지 (헤더의 출석 버튼 표시용) */
export async function hasAttendedToday(userId: string) {
  await connectPointsDb()
  return Boolean(await Attendance.exists({ userId, date: kstDate() }))
}

/** 출석 현황: 오늘 출석 여부, 연속 출석 일수, 이번 달에 출석한 날짜들 */
export async function getAttendanceSummary(userId: string) {
  await connectPointsDb()
  const now = Date.now()
  const today = kstDate(now) // '2026-12-04'
  const yesterday = kstDate(now - DAY_MS)
  const month = today.slice(0, 7) // '2026-12'

  const [monthRecords, latest] = await Promise.all([
    // 이번 달 기록 ('2026-12-01' ~ '2026-12-31' 문자열 범위로 찾음)
    Attendance.find({
      userId,
      date: { $gte: `${month}-01`, $lte: `${month}-31` },
    })
      .select('date')
      .lean(),
    // 가장 최근 출석 기록
    Attendance.findOne({ userId }).sort({ date: -1 }).lean(),
  ])

  // 마지막 출석이 오늘이나 어제여야 '연속'이 이어지는 중 (그보다 오래됐으면 0일)
  const streak =
    latest && (latest.date === today || latest.date === yesterday)
      ? latest.streak
      : 0

  return {
    year: Number(today.slice(0, 4)),
    month: Number(today.slice(5, 7)),
    today: Number(today.slice(8, 10)),
    attendedDays: monthRecords.map((record) =>
      Number(record.date.slice(8, 10)),
    ),
    attendedToday: latest?.date === today,
    streak,
  }
}
