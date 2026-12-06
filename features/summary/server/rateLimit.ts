import 'server-only'

const WINDOW_MS = 10 * 60 * 1000 // 10분
const MAX_REQUESTS = 10

const hits = new Map<string, number[]>()

export function checkRateLimit(key: string): {
  ok: boolean
  retryAfterSec: number
} {
  const now = Date.now()
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS)

  if (recent.length >= MAX_REQUESTS) {
    hits.set(key, recent)
    return {
      ok: false,
      retryAfterSec: Math.ceil((WINDOW_MS - (now - recent[0])) / 1000),
    }
  }
  recent.push(now)
  hits.set(key, recent)

  // 메모리 누수 방지: 가끔 오래된 키 정리
  if (hits.size > 5000) {
    for (const [k, arr] of hits)
      if (arr.every((t) => now - t >= WINDOW_MS)) hits.delete(k)
  }
  return { ok: true, retryAfterSec: 0 }
}
