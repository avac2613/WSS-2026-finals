import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { checkIn } from '@/features/points/lib/attendance'

/* 출석체크: POST /api/points/attendance  (보내는 값 없음)
   날짜는 브라우저가 보내지 않고 서버가 정함 → 내 컴퓨터 시계를 바꿔도 소용없음 */
export async function POST(request: NextRequest) {
  // 다른 사이트에서 몰래 보낸 요청 막기 (CSRF)
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  // 로그인 + 본인인증한 회원만 (여러 계정으로 포인트를 모으는 것 방지)
  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified)
    return fail(403, '본인인증을 마친 뒤 출석체크할 수 있어요.')

  const result = await checkIn(user.id)
  if (!result.ok) return fail(409, '오늘은 이미 출석했어요. 내일 또 만나요!')

  const message =
    result.bonus > 0
      ? `${result.streak}일 연속 출석! 보너스 포함 ${result.points}P를 받았어요.`
      : `출석 완료! ${result.points}P를 받았어요.`
  return NextResponse.json({ ok: true, message })
}
