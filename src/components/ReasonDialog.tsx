//
// 사유를 받아 확인하는 창 — 경고 · 차단 · 차단 해제 · 콘텐츠 삭제 · 신고 판정
// - 사유는 1~200자 (SanctionRequest). optional이면 비워도 돼요 (신고 판정 메모)
// - 실패하면 창을 닫지 않고 오류를 보여줘요
//
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ApiError } from '../api/client'

export const REASON_LIMIT = 200

export function ReasonDialog({
  open,
  title,
  description,
  confirmLabel,
  danger = false,
  placeholder = '사유를 적어 주세요',
  fieldLabel = '사유',
  optional = false,
  children,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description?: ReactNode
  confirmLabel: string
  danger?: boolean
  placeholder?: string
  fieldLabel?: string
  /** 비워도 되는지 */
  optional?: boolean
  /** 설명 아래 · 입력칸 위에 더 보여줄 것 */
  children?: ReactNode
  /** 실패하면 던져 주세요 — 메시지를 창 안에 보여줘요 */
  onConfirm: (reason: string) => Promise<void>
  onClose: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wasOpen, setWasOpen] = useState(open)

  // 새로 열릴 때마다 비워요
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setReason('')
      setError(null)
      setSubmitting(false)
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const trimmed = reason.trim()

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (submitting) return
    if (!trimmed && !optional) {
      setError(`${fieldLabel}를 적어 주세요.`)
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await onConfirm(trimmed)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : '처리하지 못했어요.')
      setSubmitting(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      onCancel={(e) => {
        // Esc — 처리 중에는 닫지 않아요
        e.preventDefault()
        if (!submitting) onClose()
      }}
      aria-labelledby="reason-dialog-title"
    >
      <form onSubmit={onSubmit} className="dialog-body">
        <h2 id="reason-dialog-title" className="dialog-title">
          {title}
        </h2>
        {description && <div className="dialog-desc">{description}</div>}
        {children}
        <label className="field">
          <span>
            {fieldLabel}
            {optional && <span className="muted"> (선택)</span>}
          </span>
          <textarea
            rows={4}
            maxLength={REASON_LIMIT}
            placeholder={placeholder}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            disabled={submitting}
            autoFocus
          />
          <span className="counter">
            {reason.length}/{REASON_LIMIT}
          </span>
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button ghost" onClick={onClose} disabled={submitting}>
            취소
          </button>
          <button type="submit" className={danger ? 'button danger' : 'button primary'} disabled={submitting || (!trimmed && !optional)}>
            {submitting ? '처리 중…' : confirmLabel}
          </button>
        </div>
      </form>
    </dialog>
  )
}
