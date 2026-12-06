import type { Metadata } from 'next'
import Badge from '@/components/ui/Badge/Badge'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import PlanSelectButton from '@/features/payments/components/PlanSelectButton'
import styles from '@/features/payments/components/payments.module.css'
import { getPremiumUntil } from '@/features/payments/lib/orders'
import { formatWon, PLANS } from '@/features/payments/lib/plans'
import { formatDate } from '@/features/points/lib/date'

export const metadata: Metadata = { title: '프리미엄' }

export default async function PremiumPage() {
  // 상품은 로그인 전에도 볼 수 있음 (결제 버튼만 로그인 버튼으로 바뀜)
  const user = await getCurrentUser()
  const premiumUntil = user ? await getPremiumUntil(user.id) : null

  return (
    <PageContainer
      title="프리미엄"
      description="서비스를 후원하고 더 많은 기능을 이용하세요."
      actions={
        <LinkButton href="/premium/history" variant="secondary">
          결제 내역
        </LinkButton>
      }
    >
      {premiumUntil && (
        <div className={styles.premiumBanner}>
          <div>
            <p className={styles.premiumBannerTitle}>
              프리미엄 이용 중 · {formatDate(premiumUntil)}까지
            </p>
            <p className={styles.premiumBannerText}>
              지금 결제하면 남은 기간 뒤에 이어서 늘어나요.
            </p>
          </div>
          <Badge variant="premium">PREMIUM</Badge>
        </div>
      )}

      <div className={styles.planGrid}>
        {PLANS.map((plan) => (
          <Card
            key={plan.id}
            className={
              plan.recommended
                ? `${styles.plan} ${styles.recommended}`
                : styles.plan
            }
          >
            <div className={styles.planHead}>
              <h2 className={styles.planName}>{plan.name}</h2>
              {plan.recommended && <Badge variant="primary">추천</Badge>}
            </div>

            <div>
              <p className={styles.price}>
                {plan.price.toLocaleString('ko-KR')}
                <span className={styles.priceUnit}>원</span>
              </p>
              <p className={styles.planSummary}>{plan.summary}</p>
            </div>

            <ul className={styles.benefits}>
              {plan.benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>

            <PlanSelectButton
              planId={plan.id}
              label={`${formatWon(plan.price)} 결제하기`}
              isLoggedIn={user !== null}
              variant={plan.recommended ? 'primary' : 'secondary'}
            />
          </Card>
        ))}
      </div>

      <p className={styles.notice}>
        출석체크로 모은 포인트는 결제할 때 1P = 1원으로 쓸 수 있어요. 시연용
        결제라 실제로 돈이 나가지 않아요.
      </p>
    </PageContainer>
  )
}
