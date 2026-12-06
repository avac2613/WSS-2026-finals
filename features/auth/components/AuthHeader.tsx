'use client'

import type { ComponentProps } from 'react'
import Header from '@/components/layout/header/Header'
import { useLogout } from '@/features/auth/lib/useLogout'

type AuthHeaderProps = Omit<
  ComponentProps<typeof Header>,
  'isLoggedIn' | 'userName' | 'onLogout'
> & {
  userName?: string
}

export default function AuthHeader({
  userName,
  ...headerProps
}: AuthHeaderProps) {
  const logout = useLogout()

  return (
    <Header
      {...headerProps}
      isLoggedIn={userName !== undefined}
      userName={userName}
      onLogout={logout}
    />
  )
}
