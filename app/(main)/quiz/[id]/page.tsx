import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { LinkButton } from '@/components/ui/Button/Button'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import QuizSolveForm from '@/features/quiz/components/QuizSolveForm'
import { getQuizForSolve } from '@/features/quiz/server/quizzes'
import { DIFFICULTIES } from '@/features/quiz/types'

export const metadata: Metadata = { title: '문제 풀기' }
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export default async function QuizSolvePage({ params }: Props) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/quiz/${id}`)}`)

  // 본인 문제 세트만 조회 (정답·해설은 아예 꺼내지 않음)
  const quiz = await getQuizForSolve(id, user.id)
  if (!quiz) notFound()

  const difficulty =
    DIFFICULTIES.find((d) => d.value === quiz.difficulty)?.label ?? ''

  return (
    <PageContainer
      title={quiz.title}
      description={`${quiz.questions.length}문제 · 난이도 ${difficulty} · ${quiz.fileName}`}
      width="narrow"
      actions={
        <LinkButton href="/quiz" variant="secondary">
          나가기
        </LinkButton>
      }
    >
      <QuizSolveForm quizId={quiz.id} questions={quiz.questions} />
    </PageContainer>
  )
}
