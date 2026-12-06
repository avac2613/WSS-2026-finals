'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button/Button'
import styles from './CommunityForms.module.css'

export default function CommunityPublishForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('')
  const [tags, setTags] = useState('')
  const [summary, setSummary] = useState('')
  const [pricePoints, setPricePoints] = useState('0')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const price = Number(pricePoints)
    if (!Number.isInteger(price) || price < 0 || price > 100000) {
      setError('가격은 0~100,000 사이의 정수로 입력해 주세요.')
      return
    }
    if (summary.trim().length < 20) {
      setError('요약 내용은 20자 이상 입력해 주세요.')
      return
    }
    setLoading(true)
    try {
      const response = await fetch('/api/community/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
          summary,
          pricePoints: price,
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '자료 공개에 실패했습니다.')
      router.push(`/community/${data.material.id}`)
      router.refresh()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '자료 공개에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label htmlFor="community-title">자료 제목</label>
      <input id="community-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} required placeholder="예: 운영체제 5주차 프로세스 정리" />

      <label htmlFor="community-category">과목 / 분류</label>
      <input id="community-category" value={category} onChange={(event) => setCategory(event.target.value)} maxLength={80} placeholder="예: 운영체제" />

      <label htmlFor="community-tags">주제 태그</label>
      <input id="community-tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="쉼표로 구분: 프로세스, 스케줄링, CPU" />
      <p className={styles.hint}>최대 8개까지 등록되며, 커뮤니티에서 태그별 검색에 사용됩니다.</p>

      <label htmlFor="community-summary">요약 자료</label>
      <textarea id="community-summary" value={summary} onChange={(event) => setSummary(event.target.value)} rows={14} maxLength={50000} required placeholder="다른 학생들과 공유할 요약 내용을 입력해 주세요." />
      <p className={styles.hint}>{summary.length.toLocaleString('ko-KR')} / 50,000자 · 자료는 무료·유료 관계없이 20자 이상 입력해 주세요.</p>

      <label htmlFor="community-price">자료 가격 (포인트)</label>
      <input id="community-price" type="number" min="0" max="100000" step="1" value={pricePoints} onChange={(event) => setPricePoints(event.target.value)} required />
      <p className={styles.hint}>0포인트로 설정하면 누구나 무료로 전체 내용을 볼 수 있습니다.</p>

      {error && <p className={styles.error} role="alert">{error}</p>}
      <Button type="submit" loading={loading} fullWidth>커뮤니티에 공개하기</Button>
    </form>
  )
}
