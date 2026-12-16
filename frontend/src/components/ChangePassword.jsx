import { useState, useEffect } from 'react'
import { API_BASE_URL } from '../utils/api'
import './Auth.css'

function ChangePassword() {
  const [token, setToken] = useState('')
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [validating, setValidating] = useState(true)

  useEffect(() => {
    const hash = window.location.hash
    const tokenMatch = hash.match(/token=([^&]+)/)
    
    if (tokenMatch) {
      const resetToken = tokenMatch[1]
      setToken(resetToken)
      
      fetch(`${API_BASE_URL}/api/verify-reset-token/${resetToken}`)
        .then(async (res) => {
          const data = await res.json()
          if (!res.ok) {
            throw new Error(data.error || 'Link inválido ou expirado')
          }
          return data
        })
        .then((data) => {
          if (data.valid) {
            setUserName(data.name)
          } else {
            setError('Link inválido ou expirado')
          }
        })
        .catch((err) => setError(err.message || 'Erro ao validar link'))
        .finally(() => setValidating(false))
    } else {
      setError('Link inválido')
      setValidating(false)
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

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

    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao alterar senha')
      }

      setSuccess('Senha alterada com sucesso! Você pode fazer login agora.')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (validating) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Alterar Senha</h1>
          <p>Validando link...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Alterar Senha</h1>
        {error && <div className="auth-error">{error}</div>}
        {success && <div className="auth-success">{success}</div>}
        
        {userName && !success && (
          <form onSubmit={handleSubmit}>
            <p className="auth-info">Redefinindo senha para: <strong>{userName}</strong></p>
            <div className="auth-field">
              <label htmlFor="password">Nova Senha</label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="auth-field">
              <label htmlFor="confirmPassword">Confirmar Nova Senha</label>
              <input
                type="password"
                id="confirmPassword"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="auth-btn" disabled={loading}>
              {loading ? 'Alterando...' : 'Alterar Senha'}
            </button>
          </form>
        )}
        
        <div className="auth-links">
          <a href="#login">Voltar ao login</a>
        </div>
      </div>
    </div>
  )
}

export default ChangePassword
