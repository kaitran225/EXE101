import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, Input } from '../../../components/common'
import { authApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

export default function CheckEmail() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const emailFromQuery = useMemo(() => (searchParams.get('email') || '').trim(), [searchParams])
  const [emailInput, setEmailInput] = useState(emailFromQuery)
  const email = emailInput.trim()
  const [resendStatus, setResendStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [resendMessage, setResendMessage] = useState('')

  const handleResend = async () => {
    if (!email) {
      setResendStatus('error')
      setResendMessage(t('auth.checkEmailMissing'))
      return
    }
    setResendStatus('sending')
    setResendMessage('')
    try {
      const result = await authApi.resendVerification(email)
      if (!result.success) {
        setResendStatus('error')
        setResendMessage(result.message ?? t('auth.resendVerificationFailed'))
        return
      }
      setResendStatus('sent')
      setResendMessage(t('auth.resendVerificationSent'))
    } catch (err: any) {
      setResendStatus('error')
      setResendMessage(err.message || t('auth.unexpectedError'))
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-full w-full">
      <Card className="w-full max-w-[420px] p-7 md:p-8 flex flex-col gap-6 bg-[var(--color-surface)] border border-[var(--color-border)] text-center">
        <div className="space-y-2">
          <Badge variant="milestone" className="normal-case tracking-normal">
            {t('auth.checkEmailBadge')}
          </Badge>
          <h2 className="text-neutral-900 text-3xl font-bold tracking-tight">{t('auth.checkEmailTitle')}</h2>
          <p className="text-neutral-600 text-sm">
            {emailFromQuery
              ? t('auth.checkEmailBodyWithEmail', { email: emailFromQuery })
              : t('auth.checkEmailBody')}
          </p>
          <p className="text-neutral-500 text-xs">{t('auth.checkEmailSpamHint')}</p>
        </div>

        {!emailFromQuery && (
          <Input
            label={t('auth.email')}
            placeholder={t('auth.emailPlaceholder')}
            type="email"
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
          />
        )}

        {resendMessage && (
          <p className={`text-sm ${resendStatus === 'error' ? 'text-error' : 'text-neutral-700'}`}>
            {resendMessage}
          </p>
        )}

        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            disabled={resendStatus === 'sending' || !email}
            className="w-full min-h-[48px] rounded-xl font-semibold"
            onClick={handleResend}
          >
            {resendStatus === 'sending' ? t('auth.resendingVerification') : t('auth.resendVerification')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            className="w-full min-h-[48px] rounded-xl border-0 font-semibold uppercase tracking-wide"
            onClick={() => navigate('/welcome')}
          >
            {t('auth.goToLogin')}
          </Button>
        </div>

        <p className="text-center text-sm text-neutral-500">
          <Link to="/sign-up" className="font-semibold text-accent hover:opacity-90">
            {t('auth.backToSignUp')}
          </Link>
        </p>
      </Card>
    </div>
  )
}
