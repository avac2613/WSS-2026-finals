'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Button from '@/components/ui/Button/Button'
import Textarea from '@/components/ui/Textarea/Textarea'
import { useToast } from '@/components/ui/Toast/Toast'
import styles from './CorrectionSuggestionSection.module.css'

type Suggestion = {
  id: string
  authorId: string
  authorName: string
  content: string
  status: 'pending' | 'accepted' | 'rejected'
  rewardPoints: number
  createdAt: string
  isMine: boolean
}

type Props = {
  materialId: string
  suggestions: Suggestion[]
  isOwner: boolean
  isLoggedIn: boolean
  hasAccess: boolean
  isPaid: boolean
}

const statusLabel: Record<Suggestion['status'], string> = {
  pending: '검토 대기',
  accepted: '채택됨',
  rejected: '반려됨',
}

export default function CorrectionSuggestionSection({ materialId, suggestions: initial, isOwner, isLoggedIn, hasAccess, isPaid }: Props) {
  const router = useRouter()
  const { showToast } = useToast()
  const [suggestions, setSuggestions] = useState(initial)
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [acceptingId, setAcceptingId] = useState('')
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const response = await fetch(`/api/community/materials/${materialId}/suggestions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '수정 의견 등록에 실패했습니다.')
      setSuggestions((current) => [data.suggestion, ...current])
      setContent('')
      showToast('수정 의견을 등록했습니다.', 'success')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '수정 의견 등록에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  async function accept(suggestionId: string) {
    setAcceptingId(suggestionId)
    try {
      const response = await fetch(`/api/community/suggestions/${suggestionId}/accept`, { method: 'POST' })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || '수정 의견 채택에 실패했습니다.')
      setSuggestions((current) => current.map((item) => item.id === suggestionId
        ? { ...item, status: 'accepted', rewardPoints: data.rewardPoints }
        : item))
      showToast(`${data.rewardPoints} 포인트를 제안자에게 지급했습니다.`, 'success')
      router.refresh()
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : '수정 의견 채택에 실패했습니다.', 'error')
    } finally {
      setAcceptingId('')
    }
  }

  return (
    <div className={styles.section}>
      <div className={styles.notice}>
        <strong>자료 검증에 참여해 주세요.</strong>
        <p>잘못된 내용이나 빠진 부분을 구체적으로 작성해 주세요. 자료 작성자가 의견을 채택하면 제안자에게 20P가 지급됩니다.</p>
      </div>

      {!isOwner && isPaid && !hasAccess && (
        <p className={styles.login}>유료 자료의 수정 의견은 자료를 구매한 후 확인하고 작성할 수 있습니다.</p>
      )}
      {!isOwner && isLoggedIn && hasAccess && (
        <form className={styles.form} onSubmit={submit}>
          <Textarea
            label="수정 의견 작성"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            showCount
            rows={4}
            placeholder="어떤 부분이 잘못되었는지, 어떤 내용을 추가하면 좋을지 작성해 주세요."
          />
          {error && <p className={styles.error} role="alert">{error}</p>}
          <div className={styles.formFooter}>
            <span>10자 이상 · 최대 2,000자</span>
            <Button type="submit" loading={submitting} disabled={content.trim().length < 10}>의견 등록</Button>
          </div>
        </form>
      )}
      {!isLoggedIn && (!isPaid || hasAccess) && <p className={styles.login}><Link href="/login">로그인</Link>하면 수정 의견을 작성할 수 있습니다.</p>}
      {isOwner && <p className={styles.login}>자료 작성자는 다른 사용자의 수정 의견을 검토하고 채택할 수 있습니다.</p>}

      <div className={styles.list}>
        {suggestions.length === 0 ? (
          <p className={styles.empty}>아직 등록된 수정 의견이 없습니다.</p>
        ) : suggestions.map((item) => (
          <article key={item.id} className={styles.item}>
            <div className={styles.itemHeader}>
              <div><strong>{item.authorName}</strong><span>{new Date(item.createdAt).toLocaleString('ko-KR')}</span></div>
              <span className={`${styles.status} ${styles[item.status]}`}>{statusLabel[item.status]}</span>
            </div>
            <p className={styles.content}>{item.content}</p>
            {item.status === 'accepted' && <p className={styles.reward}>채택 보상 +{item.rewardPoints}P</p>}
            {isOwner && item.status === 'pending' && (
              <div className={styles.acceptRow}>
                <Button size="sm" onClick={() => accept(item.id)} loading={acceptingId === item.id}>의견 채택 · 20P 지급</Button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
