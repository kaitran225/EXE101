import { useEffect, useMemo, useState } from 'react'
import { Button, Input, Modal, Select, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/common'
import { AdminActionToast, AdminFiltersRow, AdminPageSection, AdminPagination, AdminStatusBadge } from '../components'
import { useAdminActions } from '../hooks/useAdminActions'
import { workflowApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

const PAGE_SIZE = 8
const STATUS_OPTIONS = ['NEW', 'REVIEWED', 'RESOLVED'] as const

type FeedbackRow = {
  feedbackId: number
  userSso: string
  username: string
  email: string
  rating: number
  category: string
  message: string
  status: string
  createdAt: string
}

function normalizeRow(row: any): FeedbackRow {
  return {
    feedbackId: Number(row.feedbackId ?? 0),
    userSso: String(row.userSso ?? ''),
    username: String(row.username || row.userSso || '-'),
    email: String(row.email || '-'),
    rating: Number(row.rating ?? 0),
    category: String(row.category ?? 'OTHER').toUpperCase(),
    message: String(row.message ?? ''),
    status: String(row.status ?? 'NEW').toUpperCase(),
    createdAt: row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-',
  }
}

export default function AdminFeedback() {
  const { t } = useTranslation()
  const { toast, showToast, closeToast } = useAdminActions()
  const [rows, setRows] = useState<FeedbackRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<FeedbackRow | null>(null)
  const [updating, setUpdating] = useState(false)

  const statusOptions = useMemo(
    () => [
      { value: 'all', label: t('admin.feedback.allStatus') },
      ...STATUS_OPTIONS.map((value) => ({
        value,
        label: t(`feedback.status.${value}`),
      })),
    ],
    [t],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((row) => {
      const matchesStatus = status === 'all' || row.status === status
      const matchesQ =
        !q ||
        row.username.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.userSso.toLowerCase().includes(q) ||
        row.message.toLowerCase().includes(q) ||
        String(row.feedbackId).includes(q)
      return matchesStatus && matchesQ
    })
  }, [rows, query, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const load = async () => {
    setIsLoading(true)
    try {
      const res = await workflowApi.getAdminFeedback()
      if (res.success && Array.isArray(res.data)) {
        setRows(res.data.map(normalizeRow))
      } else {
        setRows([])
      }
    } catch {
      setRows([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const updateStatus = async (feedbackId: number, nextStatus: string) => {
    setUpdating(true)
    try {
      const res = await workflowApi.updateAdminFeedbackStatus(feedbackId, nextStatus)
      if (res.success) {
        showToast(t('admin.feedback.statusUpdated'), 'success')
        setRows((prev) =>
          prev.map((row) => (row.feedbackId === feedbackId ? { ...row, status: nextStatus } : row)),
        )
        setSelected((prev) => (prev && prev.feedbackId === feedbackId ? { ...prev, status: nextStatus } : prev))
      } else {
        showToast(res.message || t('admin.feedback.statusFailed'), 'error')
      }
    } catch {
      showToast(t('admin.feedback.statusError'), 'error')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <AdminPageSection title={t('admin.feedback.title')} subtitle={t('admin.feedback.subtitle')}>
        <AdminFiltersRow
          left={
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder={t('admin.feedback.searchPlaceholder')}
              className="w-full max-w-md"
            />
          }
          right={
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              options={statusOptions}
              className="min-w-40"
            />
          }
        />

        <div className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>{t('admin.feedback.user')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.feedback.rating')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.feedback.category')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.feedback.message')}</TableHeaderCell>
                <TableHeaderCell>{t('common.status')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.feedback.createdAt')}</TableHeaderCell>
                <TableHeaderCell className="text-right">{t('common.actions')}</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-neutral-500 py-8">
                    {t('admin.feedback.loading')}
                  </TableCell>
                </TableRow>
              ) : pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-neutral-500 py-8">
                    {t('admin.feedback.noneFound')}
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((row) => (
                  <TableRow key={row.feedbackId}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-neutral-900">{row.username}</span>
                        <span className="text-xs text-neutral-500">{row.email}</span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-warning font-semibold">
                      {'★'.repeat(row.rating)}
                      <span className="text-neutral-500 font-normal text-xs ml-1">{row.rating}/5</span>
                    </TableCell>
                    <TableCell>{t(`feedback.category.${row.category}`)}</TableCell>
                    <TableCell className="max-w-[240px]">
                      <p className="truncate text-sm">{row.message}</p>
                    </TableCell>
                    <TableCell>
                      <AdminStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{row.createdAt}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="secondary" onClick={() => setSelected(row)}>
                        {t('common.view')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AdminPagination page={page} totalPages={totalPages} onChange={setPage} />
      </AdminPageSection>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={t('admin.feedback.detailTitle')}>
        {selected && (
          <div className="space-y-4 text-sm text-neutral-700">
            <div className="space-y-1.5 border-b border-[var(--color-border)] pb-3">
              <p>
                <span className="font-semibold text-neutral-900">{t('admin.feedback.user')}: </span>
                {selected.username} ({selected.email})
              </p>
              <p>
                <span className="font-semibold text-neutral-900">{t('admin.feedback.rating')}: </span>
                {selected.rating}/5
              </p>
              <p>
                <span className="font-semibold text-neutral-900">{t('admin.feedback.category')}: </span>
                {t(`feedback.category.${selected.category}`)}
              </p>
              <p>
                <span className="font-semibold text-neutral-900">{t('common.status')}: </span>
                {t(`feedback.status.${selected.status}`)}
              </p>
              <p>
                <span className="font-semibold text-neutral-900">{t('admin.feedback.createdAt')}: </span>
                {selected.createdAt}
              </p>
            </div>
            <p className="whitespace-pre-wrap text-neutral-900">{selected.message}</p>
            <div className="flex flex-wrap gap-2">
              {selected.status !== 'REVIEWED' && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={updating}
                  onClick={() => updateStatus(selected.feedbackId, 'REVIEWED')}
                >
                  {t('admin.feedback.markReviewed')}
                </Button>
              )}
              {selected.status !== 'RESOLVED' && (
                <Button
                  size="sm"
                  variant="primary"
                  disabled={updating}
                  onClick={() => updateStatus(selected.feedbackId, 'RESOLVED')}
                >
                  {t('admin.feedback.markResolved')}
                </Button>
              )}
              {selected.status !== 'NEW' && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={updating}
                  onClick={() => updateStatus(selected.feedbackId, 'NEW')}
                >
                  {t('admin.feedback.markNew')}
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {toast && <AdminActionToast message={toast.message} variant={toast.variant} onClose={closeToast} />}
    </div>
  )
}
