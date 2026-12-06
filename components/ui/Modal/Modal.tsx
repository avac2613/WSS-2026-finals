'use client'

import { useEffect, useId, useRef, type ReactNode } from 'react'
import Button from '@/components/ui/Button/Button'
import styles from './Modal.module.css'

/* 확인 창 (자료 구매 확인, 결제 확인, 삭제 확인 등)
   import Modal from "@/components/ui/Modal/Modal";

   const [open, setOpen] = useState(false);
   <Modal
     open={open}
     onClose={() => setOpen(false)}
     title="자료를 구매할까요?"
     description="50 포인트가 차감돼요."
     confirmLabel="구매하기"
     onConfirm={...}          // TODO: 누른 뒤 할 일은 쓰는 쪽에서 작성
   />

   - onConfirm을 넘기면 아래에 [취소] [확인] 버튼이 자동으로 생겨요.
   - 버튼을 직접 꾸미고 싶으면 footer에 원하는 버튼을 넣으세요.
   - Esc 키, 바깥 어두운 영역 클릭, 오른쪽 위 X로 닫혀요. */

type ModalProps = {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  /** 본문 (금액 요약, 입력창 등) */
  children?: ReactNode
  /** 버튼 영역을 직접 만들 때 */
  footer?: ReactNode
  /** 확인 버튼을 눌렀을 때 실행 (넘기면 기본 버튼 표시) */
  onConfirm?: () => void
  confirmLabel?: string
  cancelLabel?: string
  /** true면 확인 버튼이 빨간색 (삭제 등) */
  danger?: boolean
  /** true면 확인 버튼에 스피너, 창이 닫히지 않음 (처리 중) */
  loading?: boolean
  /** 창 너비 */
  size?: 'sm' | 'md' | 'lg'
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  onConfirm,
  confirmLabel = '확인',
  cancelLabel = '취소',
  danger = false,
  loading = false,
  size = 'sm',
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const descId = useId()

  // open 값에 맞춰 브라우저 기본 <dialog>를 열고 닫음
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // 처음엔 창 자체에 초점을 둠 (X·구매 버튼이 실수로 눌리지 않게)
      panelRef.current?.focus()
      document.body.style.overflow = 'hidden' // 뒤 화면 스크롤 막기
    } else if (!open && dialog.open) {
      dialog.close()
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  // 처리 중에는 닫히지 않게
  const requestClose = () => {
    if (!loading) onClose()
  }

  const hasFooter = footer || onConfirm

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles[size]}`}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      // Esc 키: 기본 동작 대신 onClose로 처리해 상태와 맞춤
      onCancel={(event) => {
        event.preventDefault()
        requestClose()
      }}
      // 창 바깥(어두운 영역) 클릭 시 닫기
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose()
      }}
    >
      <div ref={panelRef} className={styles.panel} tabIndex={-1}>
        <div className={styles.header}>
          <div className={styles.heading}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {description && (
              <p id={descId} className={styles.description}>
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            className={styles.close}
            onClick={requestClose}
            aria-label="닫기"
            disabled={loading}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        {children && <div className={styles.body}>{children}</div>}

        {hasFooter && (
          <div className={styles.footer}>
            {footer ?? (
              <>
                <Button
                  variant="secondary"
                  onClick={requestClose}
                  disabled={loading}
                >
                  {cancelLabel}
                </Button>
                <Button
                  variant={danger ? 'danger' : 'primary'}
                  onClick={onConfirm}
                  loading={loading}
                >
                  {confirmLabel}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  )
}
