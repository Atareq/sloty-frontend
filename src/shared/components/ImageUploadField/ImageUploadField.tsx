import { CheckCircle2, ImageUp, X } from 'lucide-react'
import { useEffect, useId, useMemo, useRef } from 'react'

export interface ImageUploadFieldProps {
  label: string
  /** Main line inside the empty dropzone. */
  emptyTitle: string
  /** Muted hint inside the empty dropzone. */
  emptyHint?: string
  file: File | null
  onChange: (file: File | null) => void
  errorMessage?: string | null
  disabled?: boolean
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

/**
 * Single image picker: dashed dropzone when empty; thumbnail + name + size +
 * «تغيير» + remove when chosen. The label always sits above (Rule 2).
 */
export function ImageUploadField({
  label,
  emptyTitle,
  emptyHint,
  file,
  onChange,
  errorMessage = null,
  disabled = false,
}: ImageUploadFieldProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrl = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  )

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  function openPicker() {
    inputRef.current?.click()
  }

  return (
    <div className="space-y-2">
      <label className="block text-sm font-bold text-[var(--sloty-text-primary)]" htmlFor={inputId}>
        {label}
      </label>
      <input
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        disabled={disabled}
        id={inputId}
        onChange={(event) => {
          onChange(event.target.files?.[0] ?? null)
          event.target.value = ''
        }}
        ref={inputRef}
        type="file"
      />
      {file && previewUrl ? (
        <div className="flex items-center gap-3 rounded-2xl border border-green-200 bg-white p-3">
          <img
            alt="صورة التحويل"
            className="h-24 w-[72px] shrink-0 rounded-xl border border-[var(--sloty-border)] object-cover"
            src={previewUrl}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-black text-[var(--sloty-text-primary)]" dir="ltr" style={{ textAlign: 'right' }}>
              {file.name}
            </p>
            <p className="text-xs font-bold text-[var(--sloty-text-muted)]" dir="ltr" style={{ textAlign: 'right' }}>
              {formatFileSize(file.size)}
            </p>
            <p className="flex items-center gap-1 text-xs font-bold text-[var(--sloty-success)]">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              الصورة اترفعت
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              className="min-h-11 rounded-xl px-2 text-sm font-black text-[var(--sloty-primary)] hover:bg-[var(--sloty-soft-mint)]"
              disabled={disabled}
              onClick={openPicker}
              type="button"
            >
              تغيير
            </button>
            <button
              aria-label="شيل الصورة"
              className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--sloty-text-muted)] hover:bg-[var(--sloty-bg)]"
              disabled={disabled}
              onClick={() => onChange(null)}
              type="button"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : (
        <button
          className={[
            'flex min-h-[120px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-5 text-center transition focus:outline-none focus:ring-2 focus:ring-[var(--sloty-primary)]/30',
            errorMessage
              ? 'border-[var(--sloty-danger)] bg-[var(--sloty-danger-soft)]/40 text-[var(--sloty-danger)]'
              : 'border-[var(--sloty-border)] bg-[var(--sloty-bg)] text-[var(--sloty-text-primary)] hover:border-[var(--sloty-primary)]',
          ].join(' ')}
          disabled={disabled}
          onClick={openPicker}
          type="button"
        >
          <ImageUp aria-hidden="true" className="h-7 w-7" />
          <span className="text-sm font-black">{emptyTitle}</span>
          {emptyHint ? (
            <span className="text-xs font-bold text-[var(--sloty-text-muted)]">{emptyHint}</span>
          ) : null}
        </button>
      )}
      {errorMessage ? (
        <p className="text-xs font-bold text-[var(--sloty-danger)]" role="alert">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
