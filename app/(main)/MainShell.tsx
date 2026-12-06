'use client'

import { useCallback, useState, type ReactNode } from 'react'
import Header from '@/components/layout/header/Header'
import Sidebar from '@/components/layout/sidebar/Sidebar'
import { useLogout } from '@/features/auth/lib/useLogout'
import { useAttendance } from '@/features/points/hooks/useAttendance'
import styles from './layout.module.css'

export type ShellUser = {
  name: string
  points?: number
  isPremium: boolean
  premiumUntil?: string
  attendedToday: boolean
}

type Props = {
  user: ShellUser | null
  children: ReactNode
}

export default function MainShell({ user, children }: Props) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const logout = useLogout()
  const { attend } = useAttendance()

  return (
    <div className={styles.shell}>
      <a href="#main-content" className={styles.skipLink}>
        본문으로 건너뛰기
      </a>

      <Sidebar
        open={sidebarOpen}
        onClose={closeSidebar}
        points={user?.points}
        isPremium={user?.isPremium}
        premiumUntil={user?.premiumUntil}
      />

      <div className={styles.column}>
        <Header
          variant="app"
          onMenuClick={() => setSidebarOpen(true)}
          isLoggedIn={user !== null}
          userName={user?.name}
          points={user?.points}
          isPremium={user?.isPremium}
          attendedToday={user?.attendedToday}
          onAttend={user ? attend : undefined}
          onLogout={logout}
        />
        <main id="main-content" className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  )
}
