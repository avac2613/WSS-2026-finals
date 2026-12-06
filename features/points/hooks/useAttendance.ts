import { useCallback, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@/components/ui/Toast/Toast'
import { postJson } from '@/features/auth/lib/postJson'

/* 출석체크 버튼이 눌렸을 때 할 일 (헤더·대시보드·포인트 화면에서 같이 사용)
   const { attend, pending } = useAttendance()
   <Button onClick={attend} loading={pending}>출석체크</Button> */
export function useAttendance() {
  const router = useRouter()
  const { showToast } = useToast()
  const [pending, setPending] = useState(false)
  const sending = useRef(false) // 연타해도 요청은 한 번만

  const attend = useCallback(async () => {
    if (sending.current) return
    sending.current = true
    setPending(true)

    const result = await postJson('/api/points/attendance')
    showToast(
      result.data.message ?? '출석체크하지 못했어요. 다시 시도해 주세요.',
      result.ok ? 'success' : 'error',
    )
    // 서버 화면(헤더 포인트, 출석 달력 등)을 새 값으로 다시 그림
    router.refresh()

    sending.current = false
    setPending(false)
  }, [router, showToast])

  return { attend, pending }
}
