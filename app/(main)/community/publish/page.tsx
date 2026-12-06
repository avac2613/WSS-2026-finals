import type { Metadata } from 'next'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import CommunityPublishForm from '@/features/community/components/CommunityPublishForm'

export const metadata: Metadata = { title: '자료 공개하기' }
export const dynamic = 'force-dynamic'

export default async function CommunityPublishPage() {
  const user = await getCurrentUser()
  return (
    <PageContainer
      title="자료 공개하기"
      description="직접 작성하거나 저장해 둔 강의 요약 내용을 등록해 다른 학생들과 공유하세요."
      actions={<LinkButton href="/community" variant="secondary">커뮤니티로</LinkButton>}
      width="narrow"
    >
      {user ? (
        <Card><CommunityPublishForm /></Card>
      ) : (
        <Card><EmptyState title="로그인이 필요합니다" description="자료를 공개하려면 먼저 로그인해 주세요." action={<LinkButton href="/login">로그인</LinkButton>} /></Card>
      )}
    </PageContainer>
  )
}
