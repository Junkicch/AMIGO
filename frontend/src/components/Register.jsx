import { useState, useEffect } from 'react'
import { sanitize } from '../utils/sanitize'
import { API_BASE_URL } from '../utils/api'
import { getStoredUser, verifySession } from '../utils/session'
import './Auth.css'

function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    const stored = getStoredUser()
    if (!localStorage.getItem('token') || !stored) {
      window.location.href = '#login'
      return
    }
    if (!stored.admin) {
      window.location.href = '#user'
      return
    }
    setAuthorized(true)

    // Confere a sessão com o backend: localStorage é forjável,
    // então o servidor é quem confirma admin e validade do token.
    verifySession().then((result) => {
      if (result.reason === 'network') return
      if (!result.ok) {
        window.location.href = '#login'
        return
      }
      if (!result.user.admin) {
        window.location.href = '#user'
        return
      }
    })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('As senhas não coincidem')
      return
    }

    if (password.length < 8) {
      setError('A senha deve ter pelo menos 8 caracteres')
      return
    }

    if (!/[A-Z]/.test(password)) {
      setError('A senha deve ter pelo menos 1 letra maiúscula')
      return
    }

    if (!/[0-9]/.test(password)) {
      setError('A senha deve ter pelo menos 1 número')
      return
    }

    if (!/[^a-zA-Z0-9]/.test(password)) {
      setError('A senha deve ter pelo menos 1 símbolo')
      return
    }

    setLoading(true);

    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_BASE_URL}/api/admin/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: sanitize(name), email: sanitize(email), password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao registrar')
      }

      setName('')
      setEmail('')
      setPassword('')
      setConfirmPassword('')
      alert('Usuário registrado com sucesso!')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!authorized) return null

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Registrar Novo Usuário</h1>
        {error && <div className="auth-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="auth-field">
            <label htmlFor="name">Nome</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="password">Senha</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <div className="auth-field">
            <label htmlFor="confirmPassword">Confirmar Senha</label>
            <input
              type="password"
              id="confirmPassword"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="auth-btn" disabled={loading}>
            {loading ? 'Criando...' : 'Criar Conta'}
          </button>
        </form>
        <div className="auth-links">
          <a href="#admin">Voltar ao Painel</a>
        </div>
      </div>
    </div>
  )
}

export default Register
