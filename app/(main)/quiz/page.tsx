import type { Metadata } from 'next'
import Link from 'next/link'
import Badge from '@/components/ui/Badge/Badge'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import QuizCreatePanel from '@/features/quiz/components/QuizCreatePanel'
import { listMyQuizzes } from '@/features/quiz/server/quizzes'
import styles from '@/features/quiz/components/quiz.module.css'

export const metadata: Metadata = { title: '문제 만들기' }
export const dynamic = 'force-dynamic'

export default async function QuizPage() {
  const user = await getCurrentUser()

  if (!user || !user.verified) {
    return (
      <PageContainer title="문제 만들기">
        <Card>
          <EmptyState
            title={user ? '본인인증이 필요해요' : '로그인이 필요해요'}
            description="만든 문제는 내 계정에만 저장돼요."
            action={
              <LinkButton href={user ? '/verify' : '/login?next=%2Fquiz'}>
                {user ? '본인인증 하기' : '로그인'}
              </LinkButton>
            }
          />
        </Card>
      </PageContainer>
    )
  }

  let recent: Awaited<ReturnType<typeof listMyQuizzes>> = []
  try {
    recent = await listMyQuizzes(user.id)
  } catch (e) {
    console.error('[quiz] 목록 조회 실패', e)
  }

  return (
    <PageContainer
      title="문제 만들기"
      description="강의자료 PDF로 여러 유형의 문제를 만들어 풀어 보세요."
    >
      <QuizCreatePanel />

      {recent.length > 0 && (
        <Card title="최근 만든 문제">
          <div className={styles.recentList}>
            {recent.map((q) => (
              <Link
                key={q.id}
                href={q.score === null ? `/quiz/${q.id}` : `/quiz/${q.id}/result`}
                className={styles.recentItem}
              >
                <span>
                  <span className={styles.recentTitle}>{q.title}</span>
                  <span className={styles.muted}>
                    {' '}
                    · {q.count}문제 ·{' '}
                    {new Date(q.createdAt).toLocaleDateString('ko-KR')}
                  </span>
                </span>
                {q.score === null ? (
                  <Badge variant="warning">안 풂</Badge>
                ) : (
                  <Badge variant="primary">{q.score}점</Badge>
                )}
              </Link>
            ))}
          </div>
        </Card>
      )}
    </PageContainer>
  )
}
