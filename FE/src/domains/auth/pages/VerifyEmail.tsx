import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card } from '../../../components/common'
import { authApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

type Status = 'verifying' | 'success' | 'error'

function mapVerifyError(codeOrMessage: string | undefined, t: (key: string) => string): string {
  switch (codeOrMessage) {
    case 'EMAIL_VERIFICATION_INVALID':
      return t('auth.verifyEmailInvalid')
    case 'EMAIL_VERIFICATION_EXPIRED':
      return t('auth.verifyEmailExpired')
    case 'EMAIL_VERIFICATION_ALREADY_USED':
      return t('auth.verifyEmailAlreadyUsed')
    case 'EMAIL_VERIFICATION_TOO_MANY_ATTEMPTS':
      return t('auth.verifyEmailTooManyAttempts')
    case 'EMAIL_VERIFY_SUCCESS':
      return t('auth.verifyEmailSuccessBody')
    default:
      return codeOrMessage || t('auth.verifyEmailFailed')
  }
}

export default function VerifyEmail() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [status, setStatus] = useState<Status>('verifying')
  const [message, setMessage] = useState('')
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const requested = useRef(false)

  useEffect(() => {
    if (requested.current) return
    requested.current = true

    if (!token) {
      setStatus('error')
      setMessage(t('auth.verifyEmailMissingToken'))
      return
    }

    authApi
      .verifyEmail(token)
      .then((result) => {
        if (result.success) {
          setStatus('success')
          return
        }
        const code = result.errorCode || result.message
        setErrorCode(code ?? null)
        setStatus('error')
        setMessage(mapVerifyError(code, t))
      })
      .catch((err: any) => {
        setStatus('error')
        setMessage(err.message || t('auth.unexpectedError'))
      })
  }, [token, t])

  const alreadyUsed = errorCode === 'EMAIL_VERIFICATION_ALREADY_USED'

  return (
    <div className="flex flex-col items-center justify-center min-h-full w-full">
      <Card className="w-full max-w-[420px] p-7 md:p-8 flex flex-col gap-6 bg-[var(--color-surface)] border border-[var(--color-border)] text-center">
        <div className="space-y-2">
          <Badge variant="milestone" className="normal-case tracking-normal">
            {t('auth.verifyEmailBadge')}
          </Badge>
          <h2 className="text-neutral-900 text-3xl font-bold tracking-tight">
            {status === 'verifying' && t('auth.verifyEmailVerifying')}
            {status === 'success' && t('auth.verifyEmailSuccessTitle')}
            {status === 'error' && (alreadyUsed ? t('auth.verifyEmailAlreadyUsedTitle') : t('auth.verifyEmailFailedTitle'))}
          </h2>
          {status === 'error' && <p className="text-sm text-error">{message}</p>}
          {status === 'success' && (
            <p className="text-neutral-600 text-sm">{t('auth.verifyEmailSuccessBody')}</p>
          )}
          {status === 'error' && alreadyUsed && (
            <p className="text-neutral-600 text-sm">{t('auth.verifyEmailAlreadyUsedHint')}</p>
          )}
        </div>
        {status !== 'verifying' && (
          <div className="flex flex-col gap-3">
            <Button
              variant="primary"
              size="lg"
              className="w-full min-h-[48px] rounded-xl border-0 font-semibold uppercase tracking-wide"
              onClick={() => navigate('/welcome')}
            >
              {t('auth.goToLogin')}
            </Button>
            {status === 'error' && !alreadyUsed && (
              <p className="text-center text-sm text-neutral-500">
                <Link to="/check-email" className="font-semibold text-accent hover:opacity-90">
                  {t('auth.resendVerification')}
                </Link>
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  )
}
