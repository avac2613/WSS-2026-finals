'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button, { LinkButton } from '@/components/ui/Button/Button'
import { useToast } from '@/components/ui/Toast/Toast'
import { postJson } from '@/features/auth/lib/postJson'
import { withNext } from '@/features/auth/lib/redirect'

type Props = {
  planId: string
  label: string
  isLoggedIn: boolean
  variant?: 'primary' | 'secondary'
}

/** 상품 선택 버튼: 주문을 만들고 결제 화면으로 이동 */
export default function PlanSelectButton({
  planId,
  label,
  isLoggedIn,
  variant = 'primary',
}: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(false)

  // 로그인 전이면 로그인 화면으로 (로그인 후 이 화면으로 돌아옴)
  if (!isLoggedIn) {
    return (
      <LinkButton
        href={withNext('/login', '/premium')}
        variant={variant}
        fullWidth
      >
        로그인하고 시작하기
      </LinkButton>
    )
  }

  async function handleClick() {
    setLoading(true)
    // 상품 id만 보냄 (가격은 서버가 상품표에서 정함)
    const result = await postJson('/api/payments/orders', { planId })
    if (!result.ok) {
      showToast(result.data.message ?? '주문을 만들지 못했어요.', 'error')
      setLoading(false)
      return
    }
    // 서버가 돌려준 주문 번호로 결제 화면 이동
    const { orderId } = result.data as { orderId: string }
    router.push(`/premium/checkout/${orderId}`)
  }

  return (
    <Button variant={variant} fullWidth loading={loading} onClick={handleClick}>
      {label}
    </Button>
  )
}
