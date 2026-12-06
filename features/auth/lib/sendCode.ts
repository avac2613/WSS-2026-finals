import 'server-only'
import { CODE_TTL_SEC } from '@/features/auth/lib/constants'
import type { VerifyMethod } from '@/features/auth/lib/users'
import { formatPhone } from '@/features/auth/lib/validation'

export async function sendVerificationCode(
  method: VerifyMethod,
  target: string,
  code: string,
) {
  // TODO(실제 발송): 문자/메일 발송 API 호출 → return { devMode: false }

  const canPrint =
    process.env.NODE_ENV !== 'production' ||
    process.env.AUTH_PRINT_CODE === 'true'
  if (!canPrint) {
    throw new Error('인증번호 발송 수단이 설정되지 않았습니다. (sendCode.ts)')
  }

  const to = method === 'phone' ? `휴대폰 ${formatPhone(target)}` : target
  console.info(
    `\n[본인인증] ${to} 로 보낼 인증번호: ${code}  (${CODE_TTL_SEC / 60}분 안에 입력)\n`,
  )
  return { devMode: true }
}
