import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import Badge from '@/components/ui/Badge/Badge'
import { LinkButton } from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import PageContainer from '@/components/layout/pageContainer/PageContainer'
import { getCurrentUser } from '@/features/auth/lib/session'
import { getQuizFull } from '@/features/quiz/server/quizzes'
import { TYPE_LABEL } from '@/features/quiz/types'
import type { StoredQuestion } from '@/models/Quiz'
import styles from '@/features/quiz/components/quiz.module.css'

export const metadata: Metadata = { title: '채점 결과' }
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

/** 저장된 내 답안을 화면용 글자로 (DB 값도 모양을 다시 확인) */
function formatMyAnswer(q: StoredQuestion, a: unknown): string {
  if (a === null || a === undefined) return '(무응답)'
  switch (q.type) {
    case 'multiple':
      return typeof a === 'number' && q.choices[a] !== undefined
        ? `${a + 1}. ${q.choices[a]}`
        : '(무응답)'
    case 'multi_select':
      return Array.isArray(a)
        ? a
            .filter((n): n is number => typeof n === 'number' && !!q.choices[n])
            .map((n) => `${n + 1}. ${q.choices[n]}`)
            .join('\n') || '(무응답)'
        : '(무응답)'
    case 'ox':
      return a === true ? 'O' : a === false ? 'X' : '(무응답)'
    default:
      return typeof a === 'string' ? a : '(무응답)'
  }
}

function formatCorrect(q: StoredQuestion): string {
  if (q.type === 'multiple' || q.type === 'multi_select') {
    return q.correctIndices.map((i) => `${i + 1}. ${q.choices[i]}`).join('\n')
  }
  if (q.type === 'blank' || q.type === 'short') {
    return q.accepted.length
      ? `${q.answerText} (인정: ${q.accepted.join(', ')})`
      : q.answerText
  }
  return q.answerText
}

export default async function QuizResultPage({ params }: Props) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) redirect(`/login?next=${encodeURIComponent(`/quiz/${id}/result`)}`)

  const quiz = await getQuizFull(id, user.id)
  if (!quiz) notFound()

  const actions = (
    <>
      <LinkButton href={`/quiz/${id}`} variant="secondary">
        다시 풀기
      </LinkButton>
      <LinkButton href="/quiz">새 문제 만들기</LinkButton>
    </>
  )

  const attempt = quiz.lastAttempt
  if (!attempt) {
    return (
      <PageContainer title="채점 결과" width="narrow" actions={actions}>
        <Card>
          <EmptyState
            title="아직 제출한 답안이 없어요"
            description="문제를 풀고 제출하면 여기에서 결과를 볼 수 있어요."
            action={<LinkButton href={`/quiz/${id}`}>문제 풀러 가기</LinkButton>}
          />
        </Card>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      title="채점 결과"
      description={quiz.title}
      width="narrow"
      actions={actions}
    >
      <Card title="점수">
        <div className={styles.scoreBox}>
          <span className={styles.scoreNum}>{attempt.score}점</span>
          <span className={styles.muted}>
            {quiz.questions.length}문제 중 {attempt.correctCount}문제 정답 ·{' '}
            {new Date(attempt.submittedAt).toLocaleString('ko-KR')} 제출
          </span>
        </div>
      </Card>

      <Card title="문항별 해설">
        {quiz.questions.map((q, i) => {
          const r = attempt.results[i]
          const essay = q.type === 'essay'
          return (
            <div key={i} className={styles.resultItem}>
              <div className={styles.qHead}>
                <span className={styles.qNum}>Q{i + 1}.</span>
                <Badge>{TYPE_LABEL[q.type]}</Badge>
                {essay ? (
                  <Badge variant={r?.correct ? 'success' : 'warning'} dot>
                    {Math.round((r?.score ?? 0) * 100)}점
                  </Badge>
                ) : (
                  <Badge variant={r?.correct ? 'success' : 'danger'} dot>
                    {r?.correct ? '정답' : '오답'}
                  </Badge>
                )}
              </div>
              <p className={styles.qText}>{q.question}</p>
              <dl className={styles.answerGrid}>
                <dt>내 답</dt>
                <dd>{formatMyAnswer(q, attempt.answers[i])}</dd>
                <dt>{essay ? '모범답안' : '정답'}</dt>
                <dd>{formatCorrect(q)}</dd>
                {essay && q.rubric.length > 0 && (
                  <>
                    <dt>채점 기준</dt>
                    <dd>{q.rubric.map((x) => `- ${x}`).join('\n')}</dd>
                  </>
                )}
                {r?.feedback && (
                  <>
                    <dt>{essay ? 'AI 피드백' : '안내'}</dt>
                    <dd>{r.feedback}</dd>
                  </>
                )}
              </dl>
              {q.explanation && (
                <p className={styles.explain}>{q.explanation}</p>
              )}
            </div>
          )
        })}
      </Card>
    </PageContainer>
  )
}
