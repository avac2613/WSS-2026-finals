import type { Metadata } from 'next'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import { getMyCommunityMaterials } from '@/features/community/server/community'
import CommunityMineList from '@/features/community/components/CommunityMineList'

export const metadata: Metadata = { title: '내 공유 자료' }
export const dynamic = 'force-dynamic'

export default async function CommunityMinePage() {
  const user = await getCurrentUser()
  let materials: Awaited<ReturnType<typeof getMyCommunityMaterials>> = []
  let loadError = false
  if (user) {
    try {
      materials = await getMyCommunityMaterials(user.id)
    } catch (error) {
      console.error('[community mine]', error)
      loadError = true
    }
  }

  return (
    <PageContainer
      title="내 공유 자료"
      description="커뮤니티에 공개한 자료와 받은 수정 의견을 관리하세요."
      actions={<LinkButton href="/community/publish">새 자료 공개</LinkButton>}
    >
      {!user ? (
        <Card><EmptyState title="로그인이 필요합니다" description="공개한 자료를 관리하려면 로그인해 주세요." action={<LinkButton href="/login">로그인</LinkButton>} /></Card>
      ) : loadError ? (
        <Card><EmptyState title="자료를 불러오지 못했습니다" description="잠시 후 다시 시도해 주세요." /></Card>
      ) : materials.length === 0 ? (
        <Card><EmptyState title="아직 공개한 자료가 없습니다" description="자료를 공개하면 이곳에서 구매 수와 수정 의견을 관리할 수 있습니다." action={<LinkButton href="/community/publish">자료 공개하기</LinkButton>} /></Card>
      ) : (
        <CommunityMineList materials={materials} />
      )}
    </PageContainer>
  )
}
