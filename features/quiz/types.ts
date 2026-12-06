/* 문제 만들기·풀기·채점에서 클라이언트와 서버가 같이 쓰는 타입과 상수 */

export type QuestionType =
  | 'multiple' // 객관식 (정답 1개)
  | 'multi_select' // 다중선택 (정답 2개 이상)
  | 'ox' // OX
  | 'blank' // 빈칸 채우기
  | 'short' // 단답형
  | 'essay' // 서술형 (AI 채점)

export const QUESTION_TYPES: {
  value: QuestionType
  label: string
  hint: string
}[] = [
  { value: 'multiple', label: '객관식', hint: '보기 중 정답 1개' },
  { value: 'multi_select', label: '다중선택', hint: '정답을 모두 고르기' },
  { value: 'ox', label: 'OX', hint: '맞으면 O, 틀리면 X' },
  { value: 'blank', label: '빈칸', hint: '빈칸에 들어갈 말' },
  { value: 'short', label: '단답형', hint: '짧은 용어·숫자' },
  { value: 'essay', label: '서술형', hint: 'AI가 채점' },
]

export const TYPE_LABEL: Record<QuestionType, string> = Object.fromEntries(
  QUESTION_TYPES.map((t) => [t.value, t.label]),
) as Record<QuestionType, string>

export type Difficulty = 'easy' | 'medium' | 'hard'

export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: '쉬움' },
  { value: 'medium', label: '보통' },
  { value: 'hard', label: '어려움' },
]

export const COUNT_CHOICES = [5, 10, 15, 20] as const

export interface QuizOptions {
  /** true면 AI가 자료 내용에 맞는 유형을 골라 섞음 (types는 무시) */
  auto: boolean
  types: QuestionType[]
  count: number
  difficulty: Difficulty
}

export const DEFAULT_QUIZ_OPTIONS: QuizOptions = {
  auto: true,
  types: ['multiple', 'ox', 'short'],
  count: 10,
  difficulty: 'medium',
}

/** 문제 풀이 화면에 내려보내는 문항 (정답·해설은 절대 포함하지 않음) */
export interface PublicQuestion {
  type: QuestionType
  question: string
  choices: string[]
}

/** 문항별 사용자 답안
    multiple: 보기 번호 / multi_select: 보기 번호 배열 / ox: true(O)·false(X)
    blank·short·essay: 문자열 / 답을 안 했으면 null */
export type UserAnswer = number | number[] | boolean | string | null

export interface GradedItem {
  correct: boolean
  /** 0~1 (서술형은 부분 점수) */
  score: number
  feedback: string
}

export const QUIZ_LIMITS = {
  maxShortAnswer: 200,
  maxEssayAnswer: 2000,
} as const
