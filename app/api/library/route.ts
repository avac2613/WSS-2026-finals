import { NextResponse, type NextRequest } from 'next/server'
import { fail, rejectCrossSite } from '@/features/auth/lib/http'
import { consumeRateLimit } from '@/features/auth/lib/rateLimit'
import { getRequestUser } from '@/features/auth/lib/session'
import { createLecture } from '@/lib/lectures'

const MAX_BODY = 300_000
const LIMITS = {
  title: 200,
  category: 80,
  fileName: 200,
  summary: 50_000,
  content: 100_000,
}

function field(body: Record<string, unknown>, key: keyof typeof LIMITS) {
  const value = body[key]
  return typeof value === 'string' ? value.trim() : ''
}

/* 내 자료실 저장: POST /api/library
   { title, summary, content?, category?, fileName?, tags? }
   작성자는 로그인 세션에서만 정함 (본문에 author가 와도 무시) */
export async function POST(request: NextRequest) {
  const blocked = rejectCrossSite(request)
  if (blocked) return blocked

  const user = await getRequestUser(request)
  if (!user) return fail(401, '로그인 후 저장할 수 있어요.')

  if (!request.headers.get('content-type')?.includes('application/json')) {
    return fail(415, 'JSON 형식으로 보내 주세요.')
  }
  const text = await request.text()
  if (text.length > MAX_BODY) return fail(413, '자료가 너무 길어요.')

  let body: Record<string, unknown>
  try {
    const parsed: unknown = JSON.parse(text)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('not object')
    }
    body = parsed as Record<string, unknown>
  } catch {
    return fail(400, '요청 형식이 올바르지 않아요.')
  }

  const title = field(body, 'title')
  const summary = field(body, 'summary')
  if (!title || !summary) return fail(400, '제목과 요약 내용이 필요해요.')
  for (const key of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (field(body, key).length > LIMITS[key]) {
      return fail(400, '입력한 내용이 너무 길어요.')
    }
  }

  const limit = await consumeRateLimit(`library:${user.id}`, 30, 60 * 60 * 1000)
  if (!limit.allowed) {
    return fail(429, '저장 요청이 너무 많아요. 잠시 후 다시 시도해 주세요.', {
      retryAfter: limit.retryAfterSec,
    })
  }

  const lecture = await createLecture(user.id, {
    title,
    summary,
    content: field(body, 'content'),
    category: field(body, 'category'),
    fileName: field(body, 'fileName'),
    tags: body.tags,
  })
  return NextResponse.json(
    { ok: true, lecture: { id: lecture.id } },
    { status: 201 },
  )
}
