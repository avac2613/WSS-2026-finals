import 'server-only'

/* Gemini API 공통 호출 도우미 (문제 생성·서술형 채점에서 사용)
   - API 키는 서버 환경변수(GEMINI_API_KEY)로만 읽는다. 절대 NEXT_PUBLIC_ 붙이지 말 것!
   - 키는 URL(?key=)이 아니라 헤더로 보낸다 → 서버/프록시 로그에 남지 않음
   - 응답은 JSON 스키마로 강제하지만, 호출한 쪽에서 반드시 한 번 더 검증해야 한다. */

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models'

// .env.local의 GEMINI_MODEL이 없을 때 차례로 시도할 모델들
const DEFAULT_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-3.5-flash',
  'gemini-2.5-flash',
]

/** message는 서버 로그용, userMessage는 화면에 보여 줘도 되는 안내문(비밀 정보 X) */
export class GeminiError extends Error {
  constructor(
    message: string,
    public userMessage = 'AI 처리 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.',
  ) {
    super(message)
  }
}

type Part =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } }

export async function generateJson(params: {
  systemPrompt: string
  parts: Part[]
  schema: unknown
  temperature?: number
  signal?: AbortSignal
  logTag?: string
}): Promise<unknown> {
  const tag = params.logTag ?? '[gemini]'
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new GeminiError(
      'GEMINI_API_KEY가 설정되지 않았습니다.',
      '서버에 AI 키가 설정되지 않았어요. .env.local을 확인하고 서버를 다시 켜 주세요.',
    )
  }

  const models = [
    ...new Set(
      [process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter(
        (m): m is string => !!m,
      ),
    ),
  ]

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: params.systemPrompt }] },
    contents: [{ role: 'user', parts: params.parts }],
    generationConfig: {
      temperature: params.temperature ?? 0.4,
      responseMimeType: 'application/json',
      responseSchema: params.schema,
    },
  })

  let res: Response | null = null
  for (const model of models) {
    try {
      res = await fetch(
        `${API_URL}/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body,
          signal: params.signal,
        },
      )
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') throw e
      throw new GeminiError(
        `Gemini 연결 실패: ${e instanceof Error ? e.message : String(e)}`,
        'AI 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.',
      )
    }

    // 404: 모델 없음 / 403·429(limit 0): 이 키로는 못 쓰는 모델 → 다음 후보로
    if (res.status === 404) continue
    if (res.status === 429 || res.status === 403) {
      const peek = await res
        .clone()
        .text()
        .catch(() => '')
      if (/limit: 0|not available|permission/i.test(peek)) continue
    }
    break
  }

  if (!res) throw new GeminiError('사용 가능한 모델 후보가 없습니다.')

  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    console.error(tag, 'Gemini error', res.status, detail.slice(0, 500))
    if (res.status === 429) {
      throw new GeminiError(
        'AI 사용량 한도 초과',
        'AI 무료 사용량을 잠시 다 썼어요. 1분 정도 뒤에 다시 시도해 주세요.',
      )
    }
    if (
      res.status === 401 ||
      res.status === 403 ||
      (res.status === 400 && /API key/i.test(detail))
    ) {
      throw new GeminiError(
        `API 키 오류 (${res.status})`,
        'AI 키가 올바르지 않아요. .env.local의 GEMINI_API_KEY를 확인해 주세요.',
      )
    }
    if (res.status === 400 || res.status === 413) {
      throw new GeminiError(
        `요청 거부 (${res.status})`,
        'AI가 이 자료를 읽지 못했어요. 파일 크기를 줄이거나 다른 PDF로 시도해 주세요.',
      )
    }
    if (res.status === 404) {
      throw new GeminiError(
        '모든 모델 후보가 404',
        '사용할 수 있는 AI 모델을 찾지 못했어요. .env.local에 GEMINI_MODEL을 지정해 주세요.',
      )
    }
    throw new GeminiError(`AI 호출 실패 (${res.status})`)
  }

  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const raw =
    data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ??
    ''
  try {
    return JSON.parse(raw)
  } catch {
    console.error(tag, 'JSON parse failed', raw.slice(0, 300))
    throw new GeminiError('AI 응답 형식이 올바르지 않습니다.')
  }
}
