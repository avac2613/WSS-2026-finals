import 'server-only'
import { redirect } from 'next/navigation'
import { withNext } from '@/features/auth/lib/redirect'
import { getCurrentUser } from '@/features/auth/lib/session'

/** 로그인 + 본인인증한 회원만 볼 수 있는 페이지에서 사용 (포인트·결제 화면)
    - 로그인 전이면 로그인 화면으로
    - 본인인증 전이면 본인인증 화면으로
    끝나면 ?next= 덕분에 원래 보던 페이지(currentPath)로 돌아옵니다. */
export async function requireUser(currentPath: string) {
  const user = await getCurrentUser()
  if (!user) redirect(withNext('/login', currentPath))
  if (!user.verified) redirect(withNext('/verify', currentPath))
  return user
}
