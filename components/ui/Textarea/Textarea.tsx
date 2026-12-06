'use client'

import {
  forwardRef,
  useId,
  useState,
  type ChangeEvent,
  type TextareaHTMLAttributes,
} from 'react'
import styles from './Textarea.module.css'

/* 여러 줄 입력창: 댓글, 수정 의견, 서술형 답안 등에 사용
   import Textarea from "@/components/ui/Textarea/Textarea";
   <Textarea label="댓글" maxLength={500} showCount placeholder="..." />
   <Textarea label="수정 의견" error="내용을 입력해 주세요" /> */

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  /** 입력창 위에 표시되는 이름 */
  label?: string
  /** 입력창 아래 안내 문구 */
  hint?: string
  /** 값이 있으면 빨간 테두리 + 에러 문구로 표시 (hint보다 우선) */
  error?: string
  /** true면 오른쪽 아래에 "글자 수 / 최대" 표시 (maxLength와 함께 사용) */
  showCount?: boolean
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      hint,
      error,
      showCount = false,
      id,
      className,
      rows = 4,
      maxLength,
      value,
      defaultValue,
      onChange,
      ...rest
    },
    ref,
  ) {
    const autoId = useId()
    const inputId = id ?? autoId
    const messageId = `${inputId}-message`
    const message = error ?? hint

    // 글자 수 세기: 직접 값을 관리하는 경우(value)와 아닌 경우 모두 지원
    const [innerLength, setInnerLength] = useState(
      String(defaultValue ?? '').length,
    )
    const length = value !== undefined ? String(value).length : innerLength

    const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
      setInnerLength(event.target.value.length)
      onChange?.(event)
    }

    return (
      <div className={[styles.field, className].filter(Boolean).join(' ')}>
        {label && (
          <label htmlFor={inputId} className={styles.label}>
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          onChange={handleChange}
          className={
            error ? `${styles.textarea} ${styles.invalid}` : styles.textarea
          }
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          {...rest}
        />
        {(message || showCount) && (
          <div className={styles.bottom}>
            {message ? (
              <p
                id={messageId}
                className={
                  error
                    ? `${styles.message} ${styles.errorMessage}`
                    : styles.message
                }
              >
                {message}
              </p>
            ) : (
              <span />
            )}
            {showCount && (
              <span className={`${styles.count} tabular`}>
                {length}
                {maxLength ? ` / ${maxLength}` : ''}
              </span>
            )}
          </div>
        )}
      </div>
    )
  },
)

export default Textarea
