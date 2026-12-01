import { useState } from 'react'

export default function PasswordConfirmation({ onSubmit, disabled = false }: { onSubmit: (email: string, password: string) => Promise<void>; disabled?: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const mismatch = confirm.length > 0 && password !== confirm
  const valid = password.length > 0 && password === confirm
  const inputClass = 'w-full rounded-md border border-zinc-500 bg-zinc-800 p-2 text-white'
  return <form className='space-y-4' onSubmit={async (event) => {
    event.preventDefault()
    if (!valid || disabled) return
    await onSubmit(email, password)
  }}>
    <label className='block'>Email address<input className={inputClass} type='email' autoComplete='email' required value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label className='block'>Password<input className={inputClass} type='password' autoComplete='new-password' required value={password} onChange={e => setPassword(e.target.value)} /></label>
    <label className='block'>Confirm Password<input className={inputClass} type='password' autoComplete='new-password' required value={confirm} onChange={e => setConfirm(e.target.value)} aria-invalid={mismatch} aria-describedby={mismatch ? 'password-mismatch' : undefined} /></label>
    {mismatch && <p id='password-mismatch' role='alert' className='text-red-300'>Passwords do not match.</p>}
    <button className='w-full rounded-md bg-blue-700 p-2 text-white disabled:opacity-50' type='submit' disabled={!valid || disabled}>Continue</button>
  </form>
}
