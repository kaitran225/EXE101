import { useEffect, useState, useCallback } from 'react'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { Button, Card, Input } from '../../../components/common'
import { useAuth } from '../../../contexts/AuthContext'
import { useTranslation } from '../../../contexts/LanguageContext'
import { getReturnToPath } from '../../../components/auth/RequireAuth'

const GOOGLE_WEB_CLIENT_ID =
  '86569125365-696pntgpnum4je6iontfukfq4p8hhh57.apps.googleusercontent.com'

function isNativeApp(): boolean {
  try {
    return !!(window as any).Capacitor?.isNativePlatform?.()
  } catch {
    return false
  }
}

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 11.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

export default function Welcome() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useTranslation()
  const { login, loginWithGoogle, user, isAuthenticated, isAuthReady } = useAuth()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [emailUnverified, setEmailUnverified] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const native = isNativeApp()

  const resolvePostLoginPath = (role?: string | null) => {
    const fallback = role === 'ADMIN' ? '/admin/overview' : '/dashboard'
    const fromState = (location.state as { from?: string } | null)?.from
    if (fromState && fromState.startsWith('/') && !fromState.startsWith('//')) {
      if (
        !fromState.startsWith('/welcome') &&
        !fromState.startsWith('/sign-up') &&
        !fromState.startsWith('/login') &&
        !fromState.startsWith('/callback')
      ) {
        try {
          sessionStorage.removeItem('auth_return_to')
        } catch {
          // ignore
        }
        return fromState
      }
    }
    return getReturnToPath(fallback)
  }

  const finishGoogleLogin = useCallback(
    async (idToken: string) => {
      const result = await loginWithGoogle(idToken)
      if (!result.ok) {
        setError(result.error ?? t('auth.googleLoginFailed'))
        return
      }
      setError('')
      if (result.isNewUser || result.user?.referralPromptPending) {
        try {
          sessionStorage.setItem('show_referral_prompt', '1')
        } catch {
          // ignore
        }
      }
      navigate(resolvePostLoginPath(result.user?.systemRole), { replace: true })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loginWithGoogle, navigate, t],
  )

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setEmailUnverified(false)
    try {
      const result = await login({ identifier, password })
      if (!result.ok) {
        const raw = result.error ?? ''
        if (raw === 'USER_EMAIL_INVALID' || raw.includes('USER_EMAIL_INVALID')) {
          setEmailUnverified(true)
          setError(t('auth.emailNotVerified'))
        } else {
          setError(raw || t('auth.loginFailed'))
        }
        return
      }
      navigate(resolvePostLoginPath(result.user?.systemRole), { replace: true })
    } catch (err: any) {
      setError(err.message || t('auth.unexpectedError'))
    }
  }

  useEffect(() => {
    if (!isAuthReady || !isAuthenticated) return
    navigate(resolvePostLoginPath(user?.systemRole), { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthReady, isAuthenticated, navigate, user?.systemRole])

  // Web: Google Identity Services button (works in browsers; often blank in Capacitor WebView)
  useEffect(() => {
    if (native) return

    const handleGoogleCredential = async (response: { credential?: string }) => {
      if (!response?.credential) return
      try {
        await finishGoogleLogin(response.credential)
      } catch (err: any) {
        setError(err.message || t('auth.googleUnexpectedError'))
      }
    }

    const initializeGoogle = () => {
      const { google } = window as any
      const el = document.getElementById('google-btn')
      if (!google?.accounts?.id || !el) return false
      google.accounts.id.initialize({
        client_id: GOOGLE_WEB_CLIENT_ID,
        callback: handleGoogleCredential,
        use_fedcm_for_prompt: false,
      })
      el.innerHTML = ''
      const width = Math.min(364, Math.max(240, el.clientWidth || 320))
      google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width, text: 'continue_with' })
      return true
    }

    if (initializeGoogle()) return

    const interval = setInterval(() => {
      if (initializeGoogle()) clearInterval(interval)
    }, 400)
    return () => clearInterval(interval)
  }, [native, finishGoogleLogin, t])

  const handleNativeGoogleLogin = async () => {
    setError('')
    setGoogleLoading(true)
    try {
      const GoogleAuth = (window as any).Capacitor?.Plugins?.GoogleAuth
      if (!GoogleAuth?.signIn) {
        setError(
          'Google Sign-In chưa sẵn sàng trên bản app này. Dùng email/password, hoặc cập nhật app sau khi bật Google Auth.',
        )
        return
      }
      try {
        await GoogleAuth.initialize?.({
          serverClientId: GOOGLE_WEB_CLIENT_ID,
          grantOfflineAccess: false,
        })
      } catch {
        // already initialized
      }
      const user = await GoogleAuth.signIn()
      const idToken = user?.authentication?.idToken || user?.idToken
      if (!idToken) {
        setError(t('auth.googleLoginFailed'))
        return
      }
      await finishGoogleLogin(idToken)
    } catch (err: any) {
      const msg = err?.message || err?.error || String(err)
      if (/cancel|canceled|cancelled|popup_closed/i.test(msg)) return
      if (/10|DEVELOPER_ERROR|ApiException: 10/i.test(msg) || /something went wrong/i.test(msg)) {
        setError(
          'Google từ chối app (thường thiếu SHA-1 / Android OAuth client). Thêm SHA-1 từ Play Console → App signing vào Google Cloud.',
        )
        return
      }
      setError(msg || t('auth.googleUnexpectedError'))
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-full w-full max-w-[440px] mx-auto">
      <Card className="w-full max-w-[420px] p-7 md:p-8 flex flex-col gap-6 bg-[var(--color-surface)] border border-[var(--color-border)]">
        <div className="space-y-2">
          <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold uppercase tracking-[0.12em] bg-primary/20 text-neutral-900 border border-primary/35">
            {t('auth.studyWorkspace')}
          </span>
          <h2 className="text-neutral-900 text-3xl font-bold tracking-tight">{t('auth.welcomeBack')}</h2>
          <p className="text-neutral-600 text-sm">{t('auth.welcomeSubtitle')}</p>
        </div>
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          {native ? (
            <button
              type="button"
              onClick={handleNativeGoogleLogin}
              disabled={googleLoading}
              className="w-full min-h-[48px] rounded-xl border border-[var(--color-border)] bg-white text-neutral-800 font-medium flex items-center justify-center gap-3 hover:bg-neutral-50 disabled:opacity-60"
            >
              <GoogleLogo />
              {googleLoading ? '...' : 'Continue with Google'}
            </button>
          ) : (
            <div id="google-btn" className="w-full flex justify-center min-h-[44px]" />
          )}
          <div className="relative py-2">
            <hr className="border-t border-[var(--color-border)]" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[var(--color-surface)] px-3 text-sm text-neutral-500">{t('auth.or')}</span>
          </div>
          <Input
            label={t('auth.emailOrUsername')}
            placeholder={t('auth.emailOrUsernamePlaceholder')}
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="label-study">{t('auth.password')}</span>
              <Link to="/confirm-mail" className="text-xs text-neutral-700 hover:text-neutral-900">{t('auth.forgotPassword')}</Link>
            </div>
            <Input
              placeholder={t('auth.passwordPlaceholder')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-error">{error}</p>}
          {emailUnverified && (
            <p className="text-sm text-neutral-600">
              <Link
                to={`/check-email?email=${encodeURIComponent(identifier.trim())}`}
                className="font-semibold text-accent hover:opacity-90"
              >
                {t('auth.resendVerification')}
              </Link>
            </p>
          )}
          <Button type="submit" variant="primary" size="lg" className="w-full min-h-[48px] rounded-xl border-0 font-semibold uppercase tracking-wide">
            {t('auth.logIn')}
          </Button>
        </form>
        <p className="text-center text-sm text-neutral-500 pt-2 border-t border-[var(--color-border)]">
          {t('auth.noAccount')}{' '}
          <Link to="/sign-up" className="font-semibold text-neutral-800 hover:text-neutral-900 underline-offset-2 hover:underline">{t('auth.signUp')}</Link>
        </p>
      </Card>
    </div>
  )
}
