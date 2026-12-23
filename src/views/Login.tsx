import { useState } from 'react'
import { supabase } from '../lib/store'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  return (
    <form className="login" onSubmit={async (e) => {
      e.preventDefault()
      const { error } = await supabase!.auth.signInWithPassword({ email, password })
      setError(error ? 'Email or password is not right.' : '')
    }}>
      <h1>Pharmacy duty desk</h1>
      <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></label>
      <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
      {error && <p className="notice bad" role="alert">{error}</p>}
      <button className="primary">Sign in</button>
    </form>
  )
}
