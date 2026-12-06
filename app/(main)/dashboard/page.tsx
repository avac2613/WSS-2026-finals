import type { Metadata } from 'next'
import Link from 'next/link'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import Tag from '@/components/ui/Tag/Tag'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getLectures } from '@/lib/lectures'
import { getPopularPublicTags } from '@/features/community/server/community'
import {
  AttendanceWidget,
  PointWidget,
} from '@/features/points/components/DashboardWidgets'
import styles from './page.module.css'
import { getCurrentUser } from '@/features/auth/lib/session'

export const metadata: Metadata = { title: '대시보드' }
export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  let recentLectures: Awaited<ReturnType<typeof getLectures>> = []
  let popularTags: Awaited<ReturnType<typeof getPopularPublicTags>> = []
  let libraryError = false
  let communityError = false

  try {
    const user = await getCurrentUser()
    if (user) recentLectures = (await getLectures(user.id)).slice(0, 5)
  } catch (error) {
    console.error('[dashboard recent lectures]', error)
    libraryError = true
  }
  try {
    popularTags = await getPopularPublicTags(12)
  } catch (error) {
    console.error('[dashboard popular tags]', error)
    communityError = true
  }

  return (
    <PageContainer
      title="대시보드"
      description="오늘의 학습 현황을 한눈에 확인하세요."
    >
      <div className={styles.shortcuts}>
        <LinkButton href="/ai">PDF 요약하기</LinkButton>
        <LinkButton href="/quiz" variant="secondary">
          문제 만들기
        </LinkButton>
        <LinkButton href="/community" variant="secondary">
          커뮤니티 둘러보기
        </LinkButton>
      </div>

      <div className={styles.grid}>
        <Card title="오늘의 출석">
          <AttendanceWidget />
        </Card>
        <Card
          title="내 포인트"
          action={
            <LinkButton href="/points" variant="ghost" size="sm">
              전체 보기
            </LinkButton>
          }
        >
          <PointWidget />
        </Card>
      </div>

      <Card
        title="최근 요약한 자료"
        action={
          <LinkButton href="/library" variant="ghost" size="sm">
            전체 보기
          </LinkButton>
        }
      >
        {libraryError ? (
          <EmptyState
            title="최근 자료를 불러오지 못했습니다"
            description="자료실에서 다시 확인해 주세요."
          />
        ) : recentLectures.length === 0 ? (
          <EmptyState
            title="아직 저장한 자료가 없습니다"
            description="PDF를 요약하고 자료실에 저장하면 이곳에 표시됩니다."
            action={<LinkButton href="/ai">PDF 요약하기</LinkButton>}
          />
        ) : (
          <div className={styles.recentList}>
            {recentLectures.map((lecture) => (
              <Link
                key={lecture.id}
                href={`/library/${lecture.id}`}
                className={styles.recentItem}
              >
                <span className={styles.recentTitle}>{lecture.title}</span>
                <span className={styles.recentMeta}>
                  {lecture.category} ·{' '}
                  {new Date(lecture.updatedAt).toLocaleDateString('ko-KR')}
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Card
        title="커뮤니티 인기 태그"
        description="많은 공개 자료에서 사용된 주제 태그입니다."
      >
        {communityError ? (
          <EmptyState title="인기 태그를 불러오지 못했습니다" />
        ) : popularTags.length === 0 ? (
          <EmptyState
            title="아직 인기 태그가 없습니다"
            description="커뮤니티에 자료를 공개하면 태그가 모입니다."
            action={
              <LinkButton href="/community/publish" variant="secondary">
                자료 공개하기
              </LinkButton>
            }
          />
        ) : (
          <div className={styles.popularTags}>
            {popularTags.map(({ tag, count }) => (
              <Tag key={tag} href={`/community?tag=${encodeURIComponent(tag)}`}>
                {tag}
                <span className={styles.tagCount}>{count}</span>
              </Tag>
            ))}
          </div>
        )}
      </Card>
    </PageContainer>
  )
}
