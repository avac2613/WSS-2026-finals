'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button/Button'
import Card from '@/components/ui/Card/Card'
import PdfDropzone from '@/features/summary/components/PdfDropzone'
import {
  COUNT_CHOICES,
  DEFAULT_QUIZ_OPTIONS,
  DIFFICULTIES,
  QUESTION_TYPES,
  type QuestionType,
  type QuizOptions,
} from '../types'
import styles from './quiz.module.css'

/* /quiz 페이지: PDF 업로드 + 문제 설정 → /api/quiz → /quiz/[id] 로 이동 */
export default function QuizCreatePanel() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [options, setOptions] = useState<QuizOptions>(DEFAULT_QUIZ_OPTIONS)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const abortRef = useRef<AbortController | null>(null)

  const toggleType = (t: QuestionType) =>
    setOptions((o) => ({
      ...o,
      types: o.types.includes(t)
        ? o.types.filter((x) => x !== t)
        : [...o.types, t],
    }))

  const noType = !options.auto && options.types.length === 0

  const submit = async () => {
    if (!file || noType || loading) return
    setError('')
    setLoading(true)
    const ctrl = new AbortController()
    abortRef.current = ctrl

    const form = new FormData()
    form.append('file', file)
    form.append('options', JSON.stringify(options))
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        body: form,
        signal: ctrl.signal,
      })
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean
        id?: string
        message?: string
      } | null
      if (!res.ok || !json?.ok || !json.id) {
        throw new Error(json?.message ?? '문제를 만들지 못했어요.')
      }
      router.push(`/quiz/${json.id}`)
    } catch (e) {
      if (ctrl.signal.aborted) return
      setError(e instanceof Error ? e.message : '문제를 만들지 못했어요.')
      setLoading(false)
    }
  }

  const cancel = () => {
    abortRef.current?.abort()
    setLoading(false)
  }

  return (
    <>
      <Card title="자료 선택" description="문제를 만들 강의자료 PDF를 올려 주세요.">
        <PdfDropzone file={file} disabled={loading} onChange={setFile} />
      </Card>

      <Card title="문제 설정" description="유형, 개수, 난이도를 정하세요.">
        <div className={styles.options}>
          <fieldset className={styles.fieldset} disabled={loading}>
            <legend className={styles.legend}>문제 유형</legend>
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={options.auto}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, auto: e.target.checked }))
                }
              />
              자동 선택 — AI가 자료 내용에 맞는 유형을 골라 섞어요
            </label>
            <div
              className={[styles.typeGrid, options.auto && styles.dimmed]
                .filter(Boolean)
                .join(' ')}
              aria-disabled={options.auto}
            >
              {QUESTION_TYPES.map((t) => {
                const checked = options.types.includes(t.value)
                return (
                  <label
                    key={t.value}
                    className={checked ? styles.typeCardActive : styles.typeCard}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={options.auto}
                      onChange={() => toggleType(t.value)}
                    />
                    <span className={styles.typeName}>{t.label}</span>
                    <span className={styles.typeHint}>{t.hint}</span>
                  </label>
                )
              })}
            </div>
            {noType && (
              <p className={styles.error} role="alert">
                유형을 하나 이상 고르거나 자동 선택을 켜 주세요.
              </p>
            )}
          </fieldset>

          <fieldset className={styles.fieldset} disabled={loading}>
            <legend className={styles.legend}>문제 수</legend>
            <div className={styles.segment}>
              {COUNT_CHOICES.map((n) => (
                <label
                  key={n}
                  className={
                    options.count === n ? styles.segActive : styles.segItem
                  }
                >
                  <input
                    type="radio"
                    name="count"
                    checked={options.count === n}
                    onChange={() => setOptions((o) => ({ ...o, count: n }))}
                  />
                  {n}문제
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className={styles.fieldset} disabled={loading}>
            <legend className={styles.legend}>난이도</legend>
            <div className={styles.segment}>
              {DIFFICULTIES.map((d) => (
                <label
                  key={d.value}
                  className={
                    options.difficulty === d.value
                      ? styles.segActive
                      : styles.segItem
                  }
                >
                  <input
                    type="radio"
                    name="difficulty"
                    checked={options.difficulty === d.value}
                    onChange={() =>
                      setOptions((o) => ({ ...o, difficulty: d.value }))
                    }
                  />
                  {d.label}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Card>

      <div className={styles.submitRow}>
        {loading && (
          <>
            <span className={styles.muted} role="status">
              AI가 문제를 만들고 있어요… (보통 20~40초)
            </span>
            <Button variant="ghost" onClick={cancel}>
              취소
            </Button>
          </>
        )}
        <Button
          size="lg"
          loading={loading}
          disabled={!file || noType}
          onClick={submit}
        >
          {loading ? '만드는 중' : '문제 만들기'}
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
