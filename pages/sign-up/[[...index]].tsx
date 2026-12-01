import { AuthenticateWithRedirectCallback, SignUp, useSignUp } from '@clerk/nextjs'
import { useRouter } from 'next/router'
import { useRef, useState } from 'react'
import PasswordConfirmation from '../../components/auth/PasswordConfirmation'

export default function Page() {
  const { signUp, fetchStatus, errors } = useSignUp()
  const router = useRouter()
  const [nativeFlow, setNativeFlow] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const disabled = busy || fetchStatus === 'fetching' || !router.isReady
  async function run(action: () => Promise<void>) {
    if (lock.current || disabled) return
    lock.current = true
    setBusy(true)
    setMessage('')
    try { await action() } catch { setMessage('Unable to continue. Please try again.') } finally { lock.current = false; setBusy(false) }
  }
  async function finish() {
    const { error } = await signUp.finalize({ navigate: ({ session, decorateUrl }) => {
      if (session?.currentTask) { setMessage('Additional account setup is required.'); return }
      const url = decorateUrl('/')
      if (url.startsWith('http')) window.location.assign(url)
      else void router.push(url)
    } })
    if (error) setMessage('Unable to finish registration. Please try again.')
  }
  // Preserve Clerk's existing continuation screens for non-password flows.
  if (router.query.index?.[0] === 'sso-callback') return <AuthenticateWithRedirectCallback />
  if (nativeFlow || (Array.isArray(router.query.index) && router.query.index.length > 0)) return <div className='my-10 flex justify-center'><SignUp /></div>
  return <div className='my-10 flex justify-center px-4'>
    <section className='w-full max-w-md space-y-5 rounded-xl bg-zinc-900 p-8 text-white shadow-lg'>
      <h1 className='text-center text-xl font-bold'>{verifying ? 'Verify your email' : 'Create your account'}</h1>
      {!verifying ? <>
        <button type='button' disabled={disabled} className='w-full rounded-md border border-zinc-500 p-2' onClick={() => void run(async () => { const { error } = await signUp.sso({ strategy: 'oauth_google', redirectUrl: '/sign-up/sso-callback', redirectCallbackUrl: '/' }); if (error) setMessage('Unable to continue with Google.') })}>Continue with Google</button>
        <PasswordConfirmation disabled={disabled} onSubmit={(emailAddress, password) => run(async () => {
          const { error } = await signUp.password({ emailAddress, password })
          if (error) { setMessage('Unable to register. Check your email and password.'); return }
          if (signUp.status === 'complete') { await finish(); return }
          if (signUp.missingFields.length > 0) { setNativeFlow(true); return }
          setVerifying(true)
          const result = await signUp.verifications.sendEmailCode()
          if (result.error) setMessage('Unable to send code. Please request another.')
        })} />
      </> : <form className='space-y-4' onSubmit={e => { e.preventDefault(); void run(async () => {
        const { error } = await signUp.verifications.verifyEmailCode({ code })
        if (error) { setMessage('Verification failed. Check your code.'); return }
        if (signUp.status === 'complete') await finish()
        else setNativeFlow(true)
      }) }}>
        <label className='block'>Verification code<input className='block w-full rounded border bg-zinc-800 p-2' required autoComplete='one-time-code' inputMode='numeric' value={code} onChange={e => setCode(e.target.value)} /></label>
        <button disabled={disabled} className='w-full rounded bg-blue-700 p-2'>Verify</button>
        <button type='button' disabled={disabled} onClick={() => void run(async () => { const { error } = await signUp.verifications.sendEmailCode(); setMessage(error ? 'Unable to resend code.' : 'A new code has been sent.') })}>Resend code</button>
      </form>}
      {errors.fields.emailAddress && <p role='alert'>{errors.fields.emailAddress.message}</p>}
      {errors.fields.password && <p role='alert'>{errors.fields.password.message}</p>}
      {message && <p role='status'>{message}</p>}
      <div id='clerk-captcha' />
      <p className='text-center'>Already have an account? <a className='underline' href='/sign-in'>Sign in</a></p>
    </section>
  </div>
}
