import { t } from '../lib/i18n'
import { useState } from 'react'
import { supabase } from '../lib/store'

export default function Login({ language }: { language: React.ReactNode }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  return (
    <form className="login" onSubmit={async (e) => {
      e.preventDefault()
      const { error } = await supabase!.auth.signInWithPassword({ email, password })
      setError(!!error)
    }}>
      {language}
      <h1>{t('app_title')}</h1>
      <label>{t('email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></label>
      <label>{t('password')}<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
      {error && <p className="notice bad" role="alert">{t('bad_login')}</p>}
      <button className="primary">{t('sign_in')}</button>
    </form>
  )
}
