/* 날짜 도우미 (서버·브라우저 어디서나 사용 가능)

   서버(Vercel 등)는 보통 UTC(세계 표준시)로 돌아가서 new Date()를 그대로 쓰면
   한국 시간 오전 0시~9시 사이에는 '어제' 날짜가 나와요.
   그래서 UTC 시각에 9시간을 더해서 한국 날짜를 만듭니다.
   (한국은 서머타임이 없어서 항상 +9시간) */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000

/** 하루 (밀리초) */
export const DAY_MS = 24 * 60 * 60 * 1000

/** 한국 날짜 'YYYY-MM-DD' (예: '2026-12-04') */
export function kstDate(time: number = Date.now()) {
  return new Date(time + KST_OFFSET_MS).toISOString().slice(0, 10)
}

/** 화면에 보여 줄 날짜 (예: '2026.12.04') */
export function formatDate(value: Date | string | number) {
  return kstDate(new Date(value).getTime()).replaceAll('-', '.')
}

/** 화면에 보여 줄 날짜와 시간 (예: '2026.12.04 14:05') */
export function formatDateTime(value: Date | string | number) {
  const iso = new Date(new Date(value).getTime() + KST_OFFSET_MS).toISOString()
  return `${iso.slice(0, 10).replaceAll('-', '.')} ${iso.slice(11, 16)}`
}
