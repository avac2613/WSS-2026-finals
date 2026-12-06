/* 프리미엄 상품표와 결제 수단

   가격은 반드시 이 파일의 값을 씁니다.
   브라우저는 상품 id('month1')만 보내고, 서버가 이 표에서 가격을 찾아 주문에 적어요.
   → 개발자 도구로 가격을 1원으로 바꿔 보내도 소용없음

   DB를 쓰지 않는 파일이라 화면(브라우저) 코드에서도 import 할 수 있어요. */

/** 프리미엄 회원 혜택 (상품 카드·사이드바에 표시) */
export const PREMIUM_BENEFITS = [
  '출석 포인트 2배 (하루 20P)',
  '더 많은 AI 요약',
  '고급 문제 유형',
]

export type Plan = {
  id: string
  name: string
  price: number // 가격 (원)
  days: number // 늘어나는 프리미엄 기간 (0이면 늘지 않음)
  bonusPoints: number // 결제하면 덤으로 주는 포인트
  summary: string // 가격 아래 한 줄 설명
  benefits: string[]
  recommended?: boolean // true면 '추천' 표시
}

export const PLANS: Plan[] = [
  {
    id: 'month1',
    name: '프리미엄 1개월',
    price: 4900,
    days: 30,
    bonusPoints: 0,
    summary: '30일 동안 프리미엄 이용',
    benefits: PREMIUM_BENEFITS,
  },
  {
    id: 'month3',
    name: '프리미엄 3개월',
    price: 12900,
    days: 90,
    bonusPoints: 0,
    summary: '90일 이용 · 한 달에 4,300원꼴',
    benefits: PREMIUM_BENEFITS,
    recommended: true,
  },
  {
    id: 'donation',
    name: '후원하기',
    price: 3000,
    days: 0,
    bonusPoints: 300,
    summary: '개발팀에 커피 한 잔 보내기',
    benefits: ['고마운 마음을 담아 300P 지급', '서비스 운영에 큰 힘이 돼요'],
  },
]

/** id로 상품 찾기 (없는 id면 null) */
export function findPlan(id: unknown) {
  return PLANS.find((plan) => plan.id === id) ?? null
}

/* ---------- 결제 수단 (시연용: 카드 번호 같은 정보는 받지 않음) ---------- */
export const PAYMENT_METHODS = [
  { id: 'card', label: '신용·체크카드' },
  { id: 'easy', label: '간편결제' },
  { id: 'transfer', label: '계좌이체' },
]

/** 포인트로 전액 결제해서 결제 금액이 0원일 때 */
export const POINT_ONLY_METHOD = { id: 'point', label: '포인트 전액 결제' }

/** 결제 수단 id → 화면에 보여 줄 이름 */
export function methodLabel(id: string | null) {
  if (id === POINT_ONLY_METHOD.id) return POINT_ONLY_METHOD.label
  return PAYMENT_METHODS.find((method) => method.id === id)?.label ?? '-'
}

/* ---------- 주문 상태 ---------- */
export type OrderStatus = 'pending' | 'paid'

export const ORDER_STATUS = {
  pending: { label: '결제 대기', badge: 'warning' },
  paid: { label: '결제 완료', badge: 'success' },
} as const

/** 4900 → '4,900원' */
export function formatWon(value: number) {
  return `${value.toLocaleString('ko-KR')}원`
}
