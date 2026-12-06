import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { getRequestUser } from '@/features/auth/lib/session'
import { inspectPdf, PdfError } from '@/features/summary/server/pdf'
import { checkRateLimit } from '@/features/summary/server/rateLimit'
import { LIMITS } from '@/features/summary/types'
import { generateQuiz } from '@/features/quiz/server/generate'
import { createQuiz } from '@/features/quiz/server/quizzes'
import {
  COUNT_CHOICES,
  QUESTION_TYPES,
  type QuestionType,
  type QuizOptions,
} from '@/features/quiz/types'
import { GeminiError } from '@/lib/gemini'

/* POST /api/quiz  (multipart: file=PDF, options=JSON)
   PDF로 문제 세트를 만들고 { ok, id } 를 돌려줌 → 클라이언트가 /quiz/[id]로 이동 */

export const runtime = 'nodejs'
export const maxDuration = 60

const TYPE_VALUES = QUESTION_TYPES.map((t) => t.value)

/** 화이트리스트 검증: 정해진 값 이외는 거부 */
function parseOptions(raw: FormDataEntryValue | null): QuizOptions | null {
  try {
    const o = JSON.parse(typeof raw === 'string' ? raw : '{}') as Record<
      string,
      unknown
    >
    const auto = o.auto === true
    const types = Array.isArray(o.types)
      ? [...new Set(o.types)].filter((t): t is QuestionType =>
          TYPE_VALUES.includes(t as QuestionType),
        )
      : []
    const count = Number(o.count)
    const difficulty = o.difficulty
    if (!auto && types.length === 0) return null
    if (!(COUNT_CHOICES as readonly number[]).includes(count)) return null
    if (difficulty !== 'easy' && difficulty !== 'medium' && difficulty !== 'hard')
      return null
    return { auto, types, count, difficulty }
  } catch {
    return null
  }
}

function sanitizeFileName(name: string) {
  return (
    name
      .replace(/[\\/]/g, '_')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .slice(0, 200) || 'document.pdf'
  )
}

export async function POST(req: NextRequest) {
  // 1) CSRF: 다른 사이트에서 보낸 요청 거부
  const crossSite = rejectCrossSite(req)
  if (crossSite) return crossSite

  // 2) 로그인 + 본인인증 확인
  const user = await getRequestUser(req)
  if (!user) return fail(401, '로그인이 필요해요.')
  if (!user.verified) return fail(403, '본인인증 후에 이용할 수 있어요.')

  // 3) 요청 횟수 제한 (AI 비용·무료 사용량 보호)
  const rl = checkRateLimit(`quiz:user:${user.id}`)
  if (!rl.ok) {
    return fail(
      429,
      `요청이 너무 많아요. ${Math.ceil(rl.retryAfterSec / 60)}분 뒤에 다시 시도해 주세요.`,
      { retryAfter: rl.retryAfterSec },
    )
  }

  // 4) 본문을 다 읽기 전에 크기 1차 검사
  const contentLength = Number(req.headers.get('content-length') ?? 0)
  if (contentLength > LIMITS.maxFileBytes + 64 * 1024) {
    return fail(413, '파일이 너무 커요. 10MB 이하만 올릴 수 있어요.')
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return fail(400, '업로드 형식이 올바르지 않아요.')
  }

  const file = form.get('file')
  if (!(file instanceof File) || file.size === 0) {
    return fail(400, 'PDF 파일을 선택해 주세요.')
  }
  if (file.size > LIMITS.maxFileBytes) {
    return fail(413, '파일이 너무 커요. 10MB 이하만 올릴 수 있어요.')
  }

  const options = parseOptions(form.get('options'))
  if (!options) return fail(400, '문제 설정 값이 올바르지 않아요.')

  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    await inspectPdf(bytes) // 매직 바이트·페이지 수 검사 (확장자는 믿지 않음)

    const { title, questions } = await generateQuiz(bytes, options, req.signal)
    const id = await createQuiz({
      owner: user.id,
      title,
      fileName: sanitizeFileName(file.name),
      auto: options.auto,
      difficulty: options.difficulty,
      questions,
    })
    return NextResponse.json({ ok: true, id, count: questions.length })
  } catch (err) {
    if (err instanceof PdfError) {
      return fail(err.code === 'NOT_PDF' ? 415 : 422, err.message)
    }
    if (err instanceof GeminiError) {
      console.error('[quiz]', err.message)
      return fail(502, err.userMessage)
    }
    if (err instanceof Error && err.name === 'AbortError') {
      return fail(499, '요청이 취소되었어요.')
    }
    console.error('[quiz] unexpected', err)
    return fail(500, '알 수 없는 오류가 발생했어요.')
  }
}
