import { useState } from 'react'
import { Button, Input, Modal } from '../../../components/common'
import { authApi } from '../../../api/client'
import { useTranslation } from '../../../contexts/LanguageContext'

type Props = {
  open: boolean
  onDone: () => void
}

export default function ReferralPromptModal({ open, onDone }: Props) {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const finish = () => {
    setCode('')
    setError('')
    onDone()
  }

  const handleApply = async () => {
    if (!code.trim()) {
      setError(t('auth.referralRequired'))
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await authApi.applyReferralCode(code.trim())
      if (!res.success) {
        const msg = res.message || ''
        if (msg.includes('REFERRAL_CODE_INVALID')) setError(t('auth.referralInvalid'))
        else if (msg.includes('REFERRAL_CODE_ALREADY_USED')) setError(t('auth.referralAlreadyUsed'))
        else if (msg.includes('REFERRAL_CODE_SELF')) setError(t('auth.referralSelf'))
        else setError(msg || t('auth.referralApplyFailed'))
        return
      }
      finish()
    } catch (err: any) {
      setError(err?.message || t('auth.referralApplyFailed'))
    } finally {
      setSubmitting(false)
    }
  }

  const handleSkip = async () => {
    setSubmitting(true)
    setError('')
    try {
      await authApi.dismissReferralPrompt()
    } catch {
      // still close locally
    } finally {
      setSubmitting(false)
      finish()
    }
  }

  return (
    <Modal open={open} onClose={handleSkip} title={t('auth.referralPromptTitle')} size="max-w-md">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-neutral-600">{t('auth.referralPromptBody')}</p>
        <Input
          label={t('auth.referralCode')}
          placeholder={t('auth.referralCodePlaceholder')}
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        {error && <p className="text-sm text-error">{error}</p>}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" size="sm" disabled={submitting} onClick={handleSkip}>
            {t('auth.referralSkip')}
          </Button>
          <Button type="button" variant="primary" size="sm" disabled={submitting} onClick={handleApply}>
            {submitting ? t('common.sending') : t('auth.referralApply')}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
