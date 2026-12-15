import { useEffect, useRef } from 'react'
import { AlertTriangle, Trash2, UserCheck, X } from 'lucide-react'

const ICONS = {
  delete: Trash2,
  discharge: UserCheck,
  warning: AlertTriangle,
}

export default function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  icon = 'warning',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const confirmButtonRef = useRef(null)
  const cancelButtonRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !loading) {
        onCancel?.()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    const focusTarget = variant === 'danger' ? cancelButtonRef.current : confirmButtonRef.current
    focusTarget?.focus()
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, loading, onCancel, variant])

  if (!isOpen) return null

  const IconComponent = ICONS[icon] || AlertTriangle

  return (
    <div className="modal-overlay" onClick={() => !loading && onCancel?.()} role="presentation">
      <div
        className="modal confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        aria-describedby="confirm-modal-description"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close dialog"
        >
          <X size={18} />
        </button>
        <div className={`confirm-icon confirm-icon-${variant}`}>
          <IconComponent size={26} />
        </div>
        <h3 id="confirm-modal-title">{title}</h3>
        <p id="confirm-modal-description" className="confirm-description">
          {description}
        </p>
        <div className="modal-actions">
          <button
            type="button"
            ref={cancelButtonRef}
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            ref={confirmButtonRef}
            className={`btn ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
