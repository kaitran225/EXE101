import { useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, Select, Textarea } from '../../../components/common'
import { workflowApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

type FeedbackItem = {
  feedbackId: number
  rating: number
  category: string
  message: string
  status: string
  createdAt: string
}

const CATEGORIES = ['BUG', 'FEATURE', 'UX', 'OTHER'] as const

function formatTime(iso?: string): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function normalizeItem(row: any): FeedbackItem {
  return {
    feedbackId: Number(row.feedbackId ?? 0),
    rating: Number(row.rating ?? 0),
    category: String(row.category ?? 'OTHER').toUpperCase(),
    message: String(row.message ?? ''),
    status: String(row.status ?? 'NEW').toUpperCase(),
    createdAt: formatTime(row.createdAt),
  }
}

export default function Feedback() {
  const { t } = useTranslation()
  const [rating, setRating] = useState(5)
  const [category, setCategory] = useState<string>('FEATURE')
  const [message, setMessage] = useState('')
  const [items, setItems] = useState<FeedbackItem[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const categoryOptions = useMemo(
    () => CATEGORIES.map((value) => ({ value, label: t(`feedback.category.${value}`) })),
    [t],
  )

  const loadMine = async () => {
    setLoading(true)
    try {
      const res = await workflowApi.getMyFeedback()
      if (res.success && Array.isArray(res.data)) {
        setItems(res.data.map(normalizeItem))
      } else {
        setItems([])
      }
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMine()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    const text = message.trim()
    if (!text) {
      setError(t('feedback.errorMessageRequired'))
      return
    }
    setSending(true)
    try {
      const res = await workflowApi.submitFeedback({ rating, category, message: text })
      if (res.success) {
        setSuccess(t('feedback.submitSuccess'))
        setMessage('')
        setRating(5)
        setCategory('FEATURE')
        await loadMine()
      } else {
        setError(res.message || t('feedback.submitFailed'))
      }
    } catch {
      setError(t('feedback.submitError'))
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto w-full">
      <div>
        <Badge variant="milestone" className="mb-2 normal-case tracking-normal">
          {t('feedback.badge')}
        </Badge>
        <h1 className="text-2xl font-bold text-neutral-900 uppercase tracking-tight">{t('feedback.title')}</h1>
        <p className="text-sm text-neutral-600 mt-1">{t('feedback.subtitle')}</p>
      </div>

      <Card className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select
            label={t('feedback.categoryLabel')}
            options={categoryOptions}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          />

          <div>
            <p className="text-sm font-medium text-neutral-700 mb-2">{t('feedback.ratingLabel')}</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`text-2xl leading-none transition-colors ${
                    star <= rating ? 'text-warning' : 'text-neutral-300'
                  }`}
                  aria-label={t('feedback.starAria', { star })}
                >
                  ★
                </button>
              ))}
              <span className="ml-2 text-sm text-neutral-600">{rating}/5</span>
            </div>
          </div>

          <Textarea
            label={t('feedback.messageLabel')}
            rows={4}
            placeholder={t('feedback.messagePlaceholder')}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          {error && <p className="text-sm text-error">{error}</p>}
          {success && <p className="text-sm text-success">{success}</p>}

          <Button type="submit" variant="primary" className="w-full" disabled={sending}>
            {sending ? t('common.sending') : t('feedback.submit')}
          </Button>
        </form>
      </Card>

      <Card className="p-4">
        <h2 className="text-sm font-bold uppercase tracking-wide text-neutral-900 mb-3">
          {t('feedback.historyTitle')}
        </h2>
        {loading ? (
          <p className="text-sm text-neutral-500">{t('common.loading')}</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-neutral-500">{t('feedback.historyEmpty')}</p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li
                key={item.feedbackId}
                className="rounded-xl border border-[var(--color-border)] p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-warning">{'★'.repeat(item.rating)}</span>
                    <span className="text-neutral-600">{t(`feedback.category.${item.category}`)}</span>
                  </div>
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.status === 'RESOLVED'
                        ? 'bg-success/22 text-neutral-800 border border-success/45'
                        : item.status === 'REVIEWED'
                          ? 'bg-primary/20 text-neutral-900 border border-primary/35'
                          : 'bg-warning/22 text-neutral-900 border border-warning/40'
                    }`}
                  >
                    {t(`feedback.status.${item.status}`)}
                  </span>
                </div>
                <p className="text-sm text-neutral-800 whitespace-pre-wrap">{item.message}</p>
                <p className="text-[11px] text-neutral-500">{item.createdAt}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
