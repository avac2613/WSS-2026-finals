import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import Tabs from '@/components/ui/Tabs/Tabs'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import CommentSection from '@/features/comments/components/CommentSection'
import CommunityMaterialActions from '@/features/community/components/CommunityMaterialActions'
import CorrectionSuggestionSection from '@/features/community/components/CorrectionSuggestionSection'
import { getCommunityMaterialDetail, getCommunitySuggestions } from '@/features/community/server/community'
import { getPointBalance } from '@/features/points/server/points'
import { getCurrentUser } from '@/features/auth/lib/session'
import styles from './page.module.css'

export const metadata: Metadata = { title: '자료 보기' }
export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ id: string }> }

export default async function CommunityDetailPage({ params }: Props) {
  const { id } = await params
  const user = await getCurrentUser()
  let material: Awaited<ReturnType<typeof getCommunityMaterialDetail>> = null
  let suggestions: Awaited<ReturnType<typeof getCommunitySuggestions>> = []
  let balance = 0

  try {
    material = await getCommunityMaterialDetail(id, user?.id)
    if (material) {
      if (material.hasAccess || material.isOwner) {
        suggestions = await getCommunitySuggestions(id, user?.id)
      }
      if (user) balance = await getPointBalance(user.id)
    }
  } catch (error) {
    console.error('[community detail]', error)
  }
  if (!material) notFound()

  return (
    <PageContainer
      title={material.title}
      description={`${material.category} · ${material.ownerName} · ${new Date(material.createdAt).toLocaleDateString('ko-KR')}`}
      actions={<LinkButton href="/community" variant="secondary">목록으로</LinkButton>}
    >
      <Card
        description={material.tags.length ? material.tags.map((tag) => `#${tag}`).join('  ') : '등록된 태그가 없습니다.'}
        action={
          <CommunityMaterialActions
            materialId={material.id}
            title={material.title}
            pricePoints={material.pricePoints}
            hasAccess={material.hasAccess}
            isOwner={material.isOwner}
            isLoggedIn={Boolean(user)}
            balance={balance}
          />
        }
      >
        <div className={styles.stats}>
          <span>{material.pricePoints === 0 ? '무료 자료' : `${material.pricePoints.toLocaleString('ko-KR')} 포인트`}</span>
          <span>구매 {material.purchaseCount}</span>
          <span>검증 {material.verificationCount}</span>
        </div>
      </Card>

      <Tabs
        items={[
          {
            id: 'preview',
            label: '요약 자료',
            content: (
              <Card>
                <div className={styles.summary}>{material.summary}</div>
                {!material.hasAccess && (
                  <div className={styles.locked}>
                    <strong>전체 내용을 보려면 자료를 구매해야 합니다.</strong>
                    <p>현재 화면에는 미리보기 일부만 표시됩니다. 구매 후 전체 요약을 확인할 수 있습니다.</p>
                  </div>
                )}
              </Card>
            ),
          },
          {
            id: 'comments',
            label: '댓글',
            content: <CommentSection materialId={material.id} />,
          },
          {
            id: 'suggestions',
            label: '수정 의견',
            count: suggestions.length,
            content: (
              <Card>
                <CorrectionSuggestionSection
                  materialId={material.id}
                  suggestions={suggestions}
                  isOwner={material.isOwner}
                  isLoggedIn={Boolean(user)}
                  hasAccess={material.hasAccess}
                  isPaid={material.pricePoints > 0}
                />
              </Card>
            ),
          },
        ]}
      />
    </PageContainer>
  )
}
