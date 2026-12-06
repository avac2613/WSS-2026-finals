'use client'

import Button from '@/components/ui/Button/Button'
import { useAttendance } from '@/features/points/hooks/useAttendance'

type Props = {
  /** 오늘 이미 출석했으면 true → 버튼이 '출석 완료'로 바뀌고 눌리지 않음 */
  attended: boolean
  size?: 'sm' | 'md'
  fullWidth?: boolean
}

/** 출석체크 버튼 (포인트 화면·대시보드에서 사용) */
export default function AttendanceButton({
  attended,
  size = 'md',
  fullWidth = false,
}: Props) {
  const { attend, pending } = useAttendance()

  return (
    <Button
      size={size}
      fullWidth={fullWidth}
      variant={attended ? 'secondary' : 'primary'}
      onClick={attend}
      loading={pending}
      disabled={attended}
    >
      {attended ? '오늘 출석 완료' : '출석체크하기'}
    </Button>
  )
}
