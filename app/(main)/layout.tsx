import type { ReactNode } from 'react'
import { getCurrentUser } from '@/features/auth/lib/session'
import { getPremiumUntil } from '@/features/payments/lib/orders'
import { hasAttendedToday } from '@/features/points/lib/attendance'
import { formatDate } from '@/features/points/lib/date'
import { getBalance } from '@/features/points/lib/points'
import MainShell, { type ShellUser } from './MainShell'

export default async function MainLayout({
  children,
}: {
  children: ReactNode
}) {
  const sessionUser = await getCurrentUser()

  let user: ShellUser | null = null
  if (sessionUser) {
    // 헤더·사이드바에 보여 줄 포인트·프리미엄·출석 정보를 한꺼번에 불러옴
    const [points, premiumUntil, attendedToday] = await Promise.all([
      getBalance(sessionUser.id),
      getPremiumUntil(sessionUser.id),
      hasAttendedToday(sessionUser.id),
    ])
    user = {
      name: sessionUser.name,
      points,
      isPremium: premiumUntil !== null,
      premiumUntil: premiumUntil ? formatDate(premiumUntil) : undefined,
      attendedToday,
    }
  }

  return <MainShell user={user}>{children}</MainShell>
}
