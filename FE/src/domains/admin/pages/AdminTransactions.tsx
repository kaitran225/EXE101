import { useEffect, useMemo, useState } from 'react'
import { Input, Select, Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../../../components/common'
import { AdminFiltersRow, AdminPageSection, AdminPagination, AdminStatusBadge } from '../components'
import { workflowApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

const PAGE_SIZE = 10

const STATUS_OPTIONS = ['PENDING', 'PAID', 'COMPLETED', 'FAILED', 'REFUNDED', 'CANCELLED'] as const

type PaymentRow = {
  paymentId: number
  userSso: string
  username: string
  email: string
  productType: string
  amount: number
  currency: string
  coinsAmount: number | null
  status: string
  paymentMethod: string
  paymentGatewayId: string
  createdAt: string
  paidAt: string | null
}

function normalizeRow(row: any): PaymentRow {
  return {
    paymentId: Number(row.paymentId ?? 0),
    userSso: String(row.userSso ?? ''),
    username: String(row.username || row.userSso || '-'),
    email: String(row.email || '-'),
    productType: String(row.productType || 'UNKNOWN').toUpperCase(),
    amount: Number(row.amount ?? 0),
    currency: String(row.currency || 'VND'),
    coinsAmount: row.coinsAmount != null ? Number(row.coinsAmount) : null,
    status: String(row.status || 'UNKNOWN').toUpperCase(),
    paymentMethod: String(row.paymentMethod || '-'),
    paymentGatewayId: String(row.paymentGatewayId || '-'),
    createdAt: row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '-',
    paidAt: row.paidAt ? new Date(row.paidAt).toLocaleString('vi-VN') : null,
  }
}

function formatAmount(amount: number, currency: string) {
  return `${amount.toLocaleString('vi-VN')} ${currency}`
}

export default function AdminTransactions() {
  const { t } = useTranslation()
  const [rows, setRows] = useState<PaymentRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)

  const statusOptions = useMemo(
    () => [
      { value: 'all', label: t('admin.transactions.allStatus') },
      ...STATUS_OPTIONS.map((value) => ({
        value,
        label: t(`admin.transactions.status.${value}`),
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
        row.userSso.toLowerCase().includes(q) ||
        row.username.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        String(row.paymentId).includes(q) ||
        row.paymentGatewayId.toLowerCase().includes(q)
      return matchesStatus && matchesQ
    })
  }, [rows, query, status])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    workflowApi
      .getAdminPaymentTransactions()
      .then((res) => {
        if (cancelled) return
        if (res.success && Array.isArray(res.data)) {
          setRows(res.data.map(normalizeRow))
        } else {
          setRows([])
        }
      })
      .catch(() => {
        if (!cancelled) setRows([])
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="flex flex-col gap-4">
      <AdminPageSection title={t('admin.transactions.title')} subtitle={t('admin.transactions.subtitle')}>
        <AdminFiltersRow
          left={
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder={t('admin.transactions.searchPlaceholder')}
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
              className="min-w-[160px]"
            />
          }
        />

        <div className="overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>{t('admin.transactions.id')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.user')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.product')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.amount')}</TableHeaderCell>
                <TableHeaderCell>{t('common.status')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.method')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.createdAt')}</TableHeaderCell>
                <TableHeaderCell>{t('admin.transactions.paidAt')}</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-neutral-500 py-8">
                    {t('admin.transactions.loading')}
                  </TableCell>
                </TableRow>
              ) : pageRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-neutral-500 py-8">
                    {t('admin.transactions.noneFound')}
                  </TableCell>
                </TableRow>
              ) : (
                pageRows.map((row) => (
                  <TableRow key={row.paymentId}>
                    <TableCell className="font-mono text-xs">#{row.paymentId}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium text-neutral-900">{row.username}</span>
                        <span className="text-xs text-neutral-500">{row.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{t(`admin.transactions.product.${row.productType}`)}</span>
                        {row.coinsAmount != null && (
                          <span className="text-xs text-neutral-500">
                            {row.coinsAmount.toLocaleString('vi-VN')} coins
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatAmount(row.amount, row.currency)}</TableCell>
                    <TableCell>
                      <AdminStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-sm">{row.paymentMethod}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{row.createdAt}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">{row.paidAt ?? '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <AdminPagination page={page} totalPages={totalPages} onChange={setPage} />
      </AdminPageSection>
    </div>
  )
}
