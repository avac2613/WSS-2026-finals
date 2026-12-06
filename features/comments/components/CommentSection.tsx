'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'
import Link from 'next/link'
import Button from '@/components/ui/Button/Button'
import EmptyState from '@/components/ui/EmptyState/EmptyState'
import Modal from '@/components/ui/Modal/Modal'
import Spinner from '@/components/ui/Spinner/Spinner'
import Textarea from '@/components/ui/Textarea/Textarea'
import { useToast } from '@/components/ui/Toast/Toast'
import {
  COMMENT_MAX_LENGTH,
  REPORT_REASONS,
  type CommentListResponse,
  type CommentView,
  type ReportReason,
} from '../lib/types'
import styles from './CommentSection.module.css'

type Props = {
  materialId: string
}

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return '방금 전'
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}일 전`
  return new Date(iso).toLocaleDateString('ko-KR')
}

async function readError(res: Response, fallback: string) {
  try {
    const data = await res.json()
    return typeof data?.message === 'string' ? data.message : fallback
  } catch {
    return fallback
  }
}

export default function CommentSection({ materialId }: Props) {
  const { showToast } = useToast()

  const [comments, setComments] = useState<CommentView[]>([])
  const [canWrite, setCanWrite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const [deleteTarget, setDeleteTarget] = useState<CommentView | null>(null)
  const [deleting, setDeleting] = useState(false)

  const [reportTarget, setReportTarget] = useState<CommentView | null>(null)
  const [reportReason, setReportReason] = useState<ReportReason>('abuse')
  const [reporting, setReporting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const res = await fetch(
        `/api/comments?materialId=${encodeURIComponent(materialId)}`,
        {
          cache: 'no-store',
        },
      )
      if (!res.ok)
        throw new Error(await readError(res, '댓글을 불러오지 못했어요.'))
      const data: CommentListResponse = await res.json()
      setComments(data.comments)
      setCanWrite(data.canWrite)
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : '댓글을 불러오지 못했어요.',
      )
    } finally {
      setLoading(false)
    }
  }, [materialId])

  useEffect(() => {
    load()
  }, [load])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = content.trim()
    if (!trimmed) {
      setFormError('내용을 입력해 주세요.')
      return
    }
    setSubmitting(true)
    setFormError('')
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ materialId, content: trimmed }),
      })
      if (!res.ok)
        throw new Error(await readError(res, '댓글을 등록하지 못했어요.'))
      const data: { comment: CommentView } = await res.json()
      setComments((prev) => [data.comment, ...prev])
      setContent('')
      showToast('댓글을 등록했어요.', 'success')
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : '댓글을 등록하지 못했어요.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(
        `/api/comments/${encodeURIComponent(deleteTarget.id)}`,
        {
          method: 'DELETE',
        },
      )
      if (!res.ok)
        throw new Error(await readError(res, '댓글을 삭제하지 못했어요.'))
      setComments((prev) => prev.filter((c) => c.id !== deleteTarget.id))
      showToast('댓글을 삭제했어요.', 'success')
      setDeleteTarget(null)
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : '댓글을 삭제하지 못했어요.',
        'error',
      )
    } finally {
      setDeleting(false)
    }
  }

  const handleReport = async () => {
    if (!reportTarget) return
    setReporting(true)
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          commentId: reportTarget.id,
          reason: reportReason,
        }),
      })
      if (!res.ok)
        throw new Error(await readError(res, '신고를 접수하지 못했어요.'))
      showToast('신고를 접수했어요.', 'success')
      setReportTarget(null)
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : '신고를 접수하지 못했어요.',
        'error',
      )
    } finally {
      setReporting(false)
    }
  }

  return (
    <section className={styles.section} aria-label="댓글">
      {canWrite ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <Textarea
            label="댓글 쓰기"
            placeholder="자료에 대한 생각이나 질문을 남겨 주세요."
            rows={3}
            maxLength={COMMENT_MAX_LENGTH}
            showCount
            value={content}
            onChange={(event) => {
              setContent(event.target.value)
              if (formError) setFormError('')
            }}
            error={formError || undefined}
          />
          <div className={styles.formActions}>
            <Button
              type="submit"
              size="sm"
              loading={submitting}
              disabled={!content.trim()}
            >
              등록
            </Button>
          </div>
        </form>
      ) : (
        !loading &&
        !loadError && (
          <p className={styles.loginNotice}>
            <Link href="/login">로그인</Link>하고 본인인증을 마치면 댓글을 쓸 수
            있어요.
          </p>
        )
      )}

      {loading ? (
        <div className={styles.center}>
          <Spinner label="댓글 불러오는 중" />
        </div>
      ) : loadError ? (
        <EmptyState
          title={loadError}
          action={
            <Button variant="secondary" size="sm" onClick={load}>
              다시 시도
            </Button>
          }
        />
      ) : comments.length === 0 ? (
        <EmptyState
          title="아직 댓글이 없어요"
          description="첫 댓글을 남겨 보세요."
        />
      ) : (
        <ul className={styles.list}>
          {comments.map((comment) => (
            <li key={comment.id} className={styles.item}>
              <div className={styles.meta}>
                <span className={styles.author}>{comment.authorName}</span>
                {comment.isMine && <span className={styles.mine}>나</span>}
                <time className={styles.time} dateTime={comment.createdAt}>
                  {timeAgo(comment.createdAt)}
                </time>
              </div>

              {comment.hidden ? (
                <p className={styles.hidden}>
                  신고가 누적되어 가려진 댓글이에요.
                </p>
              ) : (
                <p className={styles.content}>{comment.content}</p>
              )}

              {canWrite && (
                <div className={styles.itemActions}>
                  {comment.isMine ? (
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={() => setDeleteTarget(comment)}
                    >
                      삭제
                    </button>
                  ) : (
                    !comment.hidden && (
                      <button
                        type="button"
                        className={styles.textButton}
                        onClick={() => {
                          setReportReason('abuse')
                          setReportTarget(comment)
                        }}
                      >
                        신고
                      </button>
                    )
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="댓글을 삭제할까요?"
        description="삭제한 댓글은 되돌릴 수 없어요."
        confirmLabel="삭제"
        danger
        loading={deleting}
        onConfirm={handleDelete}
      />

      <Modal
        open={reportTarget !== null}
        onClose={() => setReportTarget(null)}
        title="댓글 신고"
        description="신고 사유를 골라 주세요."
        confirmLabel="신고하기"
        danger
        loading={reporting}
        onConfirm={handleReport}
      >
        <fieldset className={styles.reasons}>
          <legend className="sr-only">신고 사유</legend>
          {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
            <label key={key} className={styles.reason}>
              <input
                type="radio"
                name="report-reason"
                value={key}
                checked={reportReason === key}
                onChange={() => setReportReason(key)}
              />
              {REPORT_REASONS[key]}
            </label>
          ))}
        </fieldset>
      </Modal>
    </section>
  )
}
