'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Button, { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import Input from '@/components/ui/Input/Input'
import { useToast } from '@/components/ui/Toast/Toast'
import { postJson } from '@/features/auth/lib/postJson'
import { formatWon, PAYMENT_METHODS } from '@/features/payments/lib/plans'
import styles from './payments.module.css'

type Props = {
  orderId: string
  price: number // 상품 가격
  balance: number // 내 포인트
}

/** 결제 화면의 입력 부분: 포인트 사용 → 결제 수단 → 최종 금액 → 결제하기 */
export default function CheckoutForm({ orderId, price, balance }: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [usePoints, setUsePoints] = useState(0)
  const [method, setMethod] = useState(PAYMENT_METHODS[0].id)
  const [paying, setPaying] = useState(false)

  const maxPoints = Math.min(balance, price) // 쓸 수 있는 최대 포인트
  const amount = price - usePoints // 실제 결제 금액

  // 입력한 포인트를 0 ~ maxPoints 사이의 정수로 맞춤
  function changePoints(value: number) {
    const whole = Number.isFinite(value) ? Math.floor(value) : 0
    setUsePoints(Math.min(Math.max(whole, 0), maxPoints))
  }

  async function pay() {
    setPaying(true)
    const result = await postJson('/api/payments/approve', {
      orderId,
      method,
      usePoints,
    })
    if (!result.ok) {
      showToast(
        result.data.message ?? '결제하지 못했어요. 다시 시도해 주세요.',
        'error',
      )
      setPaying(false)
      return
    }
    router.push(`/premium/complete/${orderId}`)
    router.refresh() // 헤더·사이드바의 포인트와 PREMIUM 표시도 새로 고침
  }

  return (
    <>
      <Card
        title="포인트 사용"
        description={`보유 ${balance.toLocaleString('ko-KR')}P · 1P = 1원으로 할인돼요.`}
      >
        <div className={styles.pointRow}>
          <Input
            className={styles.pointInput}
            type="number"
            inputMode="numeric"
            min={0}
            max={maxPoints}
            step={1}
            value={usePoints}
            onChange={(event) => changePoints(event.target.valueAsNumber)}
            aria-label="사용할 포인트"
            disabled={maxPoints === 0}
            hint={
              maxPoints === 0
                ? '쓸 수 있는 포인트가 없어요. 출석체크로 모아 보세요.'
                : `최대 ${maxPoints.toLocaleString('ko-KR')}P까지 쓸 수 있어요.`
            }
          />
          <Button
            variant="secondary"
            onClick={() => changePoints(maxPoints)}
            disabled={maxPoints === 0}
          >
            전액 사용
          </Button>
        </div>
      </Card>

      <Card
        title="결제 수단"
        description="실제 결제는 이루어지지 않는 시연용 결제예요."
      >
        {amount === 0 ? (
          <p className={styles.muted}>
            포인트로 전액 결제돼서 결제 수단이 필요 없어요.
          </p>
        ) : (
          <div
            className={styles.methods}
            role="radiogroup"
            aria-label="결제 수단"
          >
            {PAYMENT_METHODS.map((item) => (
              <label
                key={item.id}
                className={
                  method === item.id
                    ? `${styles.method} ${styles.methodSelected}`
                    : styles.method
                }
              >
                <input
                  type="radio"
                  name="method"
                  value={item.id}
                  checked={method === item.id}
                  onChange={() => setMethod(item.id)}
                />
                {item.label}
              </label>
            ))}
          </div>
        )}
      </Card>

      <Card title="결제 금액">
        <dl className={styles.total}>
          <div>
            <dt>상품 금액</dt>
            <dd>{formatWon(price)}</dd>
          </div>
          <div>
            <dt>포인트 할인</dt>
            <dd>-{formatWon(usePoints)}</dd>
          </div>
          <div className={styles.totalRow}>
            <dt>최종 결제 금액</dt>
            <dd>{formatWon(amount)}</dd>
          </div>
        </dl>
      </Card>

      <div className={styles.actions}>
        <LinkButton href="/premium" variant="secondary">
          취소
        </LinkButton>
        <Button onClick={pay} loading={paying}>
          {formatWon(amount)} 결제하기
        </Button>
      </div>
    </>
  )
}
