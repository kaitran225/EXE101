import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Card } from '../../../components/common'
import { workflowApi } from '../../../api/client'
import { useAuth } from '../../../contexts/AuthContext'
import { useTranslation } from '../../../contexts/LanguageContext'

type Status = 'loading' | 'success' | 'pending' | 'cancelled' | 'error'

export default function PaymentResult() {
  const { t } = useTranslation()
  const { refreshProfile } = useAuth()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<Status>('loading')
  const [message, setMessage] = useState('')
  const [productType, setProductType] = useState<string | null>(null)
  const requested = useRef(false)

  useEffect(() => {
    if (requested.current) return
    requested.current = true

    const cancelled =
      searchParams.get('cancel') === 'true' ||
      searchParams.get('status') === 'CANCELLED' ||
      searchParams.get('code') === '01'

    const orderCodeRaw =
      searchParams.get('orderCode') ||
      searchParams.get('order_code') ||
      searchParams.get('id')
    const orderCode = orderCodeRaw ? Number(orderCodeRaw) : NaN

    if (cancelled) {
      setStatus('cancelled')
      setMessage(t('billing.paymentCancelled'))
      return
    }

    if (!Number.isFinite(orderCode) || orderCode <= 0) {
      setStatus('error')
      setMessage(t('billing.paymentMissingOrder'))
      return
    }

    workflowApi
      .confirmPayOsPayment(orderCode)
      .then(async (res) => {
        if (!res.success || !res.data) {
          setStatus('error')
          setMessage(res.message || t('billing.paymentConfirmFailed'))
          return
        }
        setProductType(res.data.productType)
        if (res.data.status === 'PAID') {
          setStatus('success')
          setMessage(res.data.message || t('billing.paymentSuccess'))
          try {
            await refreshProfile()
          } catch {
            // profile refresh optional
          }
          return
        }
        setStatus('pending')
        setMessage(res.data.message || t('billing.paymentPending'))
      })
      .catch((err: any) => {
        setStatus('error')
        setMessage(err?.message || t('billing.paymentConfirmFailed'))
      })
  }, [searchParams, refreshProfile, t])

  const nextPath =
    productType === 'SUBSCRIPTION' ? '/subscription' : productType === 'COIN_PACKAGE' ? '/shop' : '/transaction'

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col items-center px-4 py-10">
      <Card className="w-full p-7 md:p-8 flex flex-col gap-5 bg-[var(--color-surface)] border border-[var(--color-border)] text-center">
        <h1 className="text-2xl font-bold text-neutral-900">
          {status === 'loading' && t('billing.paymentChecking')}
          {status === 'success' && t('billing.paymentSuccessTitle')}
          {status === 'pending' && t('billing.paymentPendingTitle')}
          {status === 'cancelled' && t('billing.paymentCancelledTitle')}
          {status === 'error' && t('billing.paymentErrorTitle')}
        </h1>
        {message && (
          <p className={`text-sm ${status === 'error' || status === 'cancelled' ? 'text-error' : 'text-neutral-600'}`}>
            {message}
          </p>
        )}
        {status !== 'loading' && (
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to={nextPath}>
              <Button variant="primary" size="lg" className="w-full min-h-12 rounded-xl">
                {productType === 'SUBSCRIPTION'
                  ? t('billing.backToSubscription')
                  : productType === 'COIN_PACKAGE'
                    ? t('billing.backToShop')
                    : t('billing.backToTransactions')}
              </Button>
            </Link>
            <Link to="/dashboard">
              <Button variant="secondary" size="lg" className="w-full min-h-12 rounded-xl">
                {t('billing.backToDashboard')}
              </Button>
            </Link>
          </div>
        )}
      </Card>
    </div>
  )
}
