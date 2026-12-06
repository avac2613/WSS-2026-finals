import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { checkRateLimit } from '@/features/summary/server/rateLimit'
import { gradeQuiz, sanitizeAnswers } from '@/features/quiz/server/grade'
import { getQuizFull, saveAttempt } from '@/features/quiz/server/quizzes'
import { GeminiError } from '@/lib/gemini'

/* POST /api/quiz/[id]/submit  (JSON: { answers: UserAnswer[] })
   서버에서 채점하고 결과를 저장 → 클라이언트가 /quiz/[id]/result로 이동 */

export const runtime = 'nodejs'
export const maxDuration = 60

// 서술형 2000자 × 20문항 정도를 넉넉히 받을 수 있는 크기
const MAX_BODY = 64 * 1024

type Ctx = { params: Promise<{ id: string }> }

export async function POST(req: NextRequest, { params }: Ctx) {
  const crossSite = rejectCrossSite(req)
  if (crossSite) return crossSite

  const user = await getRequestUser(req)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증 후에 이용할 수 있어요.')

  const { id } = await params
  // 본인 문제 세트만 조회됨 (남의 id면 null → 404로 동일 처리해 존재 여부도 숨김)
  const quiz = await getQuizFull(id, user.id)
  if (!quiz) return fail(404, '문제 세트를 찾을 수 없어요.')

  if (!req.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'JSON 형식으로 보내 주세요.')
  }
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) {
    return fail(413, '답안이 너무 길어요.')
  }
  const text = await req.text()
  if (text.length > MAX_BODY) return fail(413, '답안이 너무 길어요.')

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요.')
  }
  const answers = sanitizeAnswers(
    (body as { answers?: unknown } | null)?.answers,
    quiz.questions,
  )
  if (!answers) return fail(400, '답안 형식이 올바르지 않아요.')

  // 서술형이 있으면 AI를 부르므로 횟수 제한
  if (quiz.questions.some((q) => q.type === 'essay')) {
    const rl = checkRateLimit(`quiz-grade:user:${user.id}`)
    if (!rl.ok) {
      return fail(
        429,
        `채점 요청이 너무 많아요. ${Math.ceil(rl.retryAfterSec / 60)}분 뒤에 다시 시도해 주세요.`,
        { retryAfter: rl.retryAfterSec },
      )
    }
  }

  try {
    const graded = await gradeQuiz(quiz.questions, answers, req.signal)
    await saveAttempt(id, user.id, {
      answers,
      results: graded.results,
      score: graded.score,
      correctCount: graded.correctCount,
      submittedAt: new Date(),
    })
    return NextResponse.json({
      ok: true,
      score: graded.score,
      correctCount: graded.correctCount,
    })
  } catch (err) {
    if (err instanceof GeminiError) {
      console.error('[quiz:submit]', err.message)
      return fail(502, `서술형 채점 중 문제가 생겼어요. ${err.userMessage}`)
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return fail(499, '요청이 취소되었어요.')
    }
    console.error('[quiz:submit] unexpected', err)
    return fail(500, '알 수 없는 오류가 발생했어요.')
  }
}
