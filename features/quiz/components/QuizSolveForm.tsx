'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Badge from '@/components/ui/Badge/Badge'
import Button from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import Input from '@/components/ui/Input/Input'
import Textarea from '@/components/ui/Textarea/Textarea'
import {
  QUIZ_LIMITS,
  TYPE_LABEL,
  type PublicQuestion,
  type UserAnswer,
} from '../types'
import styles from './quiz.module.css'

/* 문제 풀이 화면. 정답은 받지 않고, 채점은 서버(/api/quiz/[id]/submit)에서 함.
   ⚠️ AI가 만든 문장은 {문자열}로만 출력 (React 자동 이스케이프 → XSS 방지) */
export default function QuizSolveForm({
  quizId,
  questions,
}: {
  quizId: string
  questions: PublicQuestion[]
}) {
  const router = useRouter()
  const [answers, setAnswers] = useState<UserAnswer[]>(() =>
    questions.map(() => null),
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const setAnswer = (i: number, v: UserAnswer) =>
    setAnswers((prev) => prev.map((a, j) => (j === i ? v : a)))

  const answered = answers.filter(
    (a) => a !== null && !(Array.isArray(a) && a.length === 0) && a !== '',
  ).length

  const submit = async () => {
    if (submitting) return
    if (
      answered < questions.length &&
      !window.confirm(
        `${questions.length - answered}문제를 풀지 않았어요. 그래도 제출할까요?`,
      )
    )
      return
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch(`/api/quiz/${encodeURIComponent(quizId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: answers.map((a) =>
            typeof a === 'string' && !a.trim() ? null : a,
          ),
        }),
      })
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean
        message?: string
      } | null
      if (!res.ok || !json?.ok)
        throw new Error(json?.message ?? '제출하지 못했어요.')
      router.push(`/quiz/${quizId}/result`)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : '제출하지 못했어요.')
      setSubmitting(false)
    }
  }

  return (
    <>
      <div className={styles.questionList}>
        {questions.map((q, i) => (
          <Card key={i}>
            <div className={styles.qHead}>
              <span className={styles.qNum}>Q{i + 1}.</span>
              <Badge>{TYPE_LABEL[q.type]}</Badge>
            </div>
            <p className={styles.qText}>{q.question}</p>
            <AnswerField
              q={q}
              index={i}
              value={answers[i]}
              disabled={submitting}
              onChange={(v) => setAnswer(i, v)}
            />
          </Card>
        ))}
      </div>

      <div className={styles.submitRow}>
        <span className={styles.progress} role="status">
          {answered} / {questions.length} 풀이
          {submitting && ' · 채점 중이에요…'}
        </span>
        <Button size="lg" loading={submitting} onClick={submit}>
          제출하기
        </Button>
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </>
  )
}

function AnswerField({
  q,
  index,
  value,
  disabled,
  onChange,
}: {
  q: PublicQuestion
  index: number
  value: UserAnswer
  disabled: boolean
  onChange: (v: UserAnswer) => void
}) {
  const name = `q${index}`

  if (q.type === 'multiple' || q.type === 'multi_select') {
    const multi = q.type === 'multi_select'
    const picked = multi ? ((value as number[] | null) ?? []) : null
    return (
      <div className={styles.choices}>
        {multi && <p className={styles.muted}>정답을 모두 고르세요.</p>}
        {q.choices.map((c, ci) => {
          const checked = multi ? picked!.includes(ci) : value === ci
          return (
            <label
              key={ci}
              className={checked ? styles.choiceActive : styles.choice}
            >
              <input
                type={multi ? 'checkbox' : 'radio'}
                name={name}
                checked={checked}
                disabled={disabled}
                onChange={() => {
                  if (!multi) return onChange(ci)
                  const next = checked
                    ? picked!.filter((x) => x !== ci)
                    : [...picked!, ci].sort((a, b) => a - b)
                  onChange(next.length ? next : null)
                }}
              />
              <span>
                {ci + 1}. {c}
              </span>
            </label>
          )
        })}
      </div>
    )
  }

  if (q.type === 'ox') {
    return (
      <div className={styles.oxRow} role="radiogroup" aria-label="O 또는 X">
        {[true, false].map((b) => (
          <button
            key={String(b)}
            type="button"
            role="radio"
            aria-checked={value === b}
            disabled={disabled}
            className={value === b ? styles.oxActive : styles.oxButton}
            onClick={() => onChange(b)}
          >
            {b ? 'O' : 'X'}
          </button>
        ))}
      </div>
    )
  }

  if (q.type === 'essay') {
    return (
      <Textarea
        className={styles.answerInput}
        aria-label={`${index + 1}번 답안`}
        placeholder="2~4문장으로 설명해 보세요. AI가 채점 기준에 따라 채점해요."
        rows={5}
        maxLength={QUIZ_LIMITS.maxEssayAnswer}
        showCount
        disabled={disabled}
        value={(value as string | null) ?? ''}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }

  // blank · short
  return (
    <Input
      className={styles.answerInput}
      aria-label={`${index + 1}번 답안`}
      placeholder={q.type === 'blank' ? '빈칸에 들어갈 말' : '정답 입력'}
      maxLength={QUIZ_LIMITS.maxShortAnswer}
      autoComplete="off"
      disabled={disabled}
      value={(value as string | null) ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
