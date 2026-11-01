import { useState } from 'react'
import { API_BASE_URL } from '../utils/api'
import { getStoredUser } from '../utils/session'
import './Auth.css'

function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Senha atual é obrigatória')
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
    if (password !== confirmPassword) {
      setError('As senhas não coincidem')
      return
    }

    const user = getStoredUser()
    if (!user?.email) {
      setError('Sessão inválida. Faça login novamente.')
      return
    }

    const token = localStorage.getItem('token')
    setLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/update`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: user.name,
          email: user.email,
          currentPassword,
          password
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao alterar senha')
      }

      setSuccess('Senha alterada com sucesso')
      setCurrentPassword('')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="password-form">
      {error && <div className="auth-error">{error}</div>}
      {success && <div className="auth-success">{success}</div>}
      <div className="auth-field">
        <label htmlFor="currentPassword">Senha Atual</label>
        <input
          type="password"
          id="currentPassword"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          required
        />
      </div>
      <div className="auth-field">
        <label htmlFor="newPassword">Nova Senha</label>
        <input
          type="password"
          id="newPassword"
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
        {loading ? 'Alterando...' : 'Salvar Nova Senha'}
      </button>
    </form>
  )
}

export default PasswordForm
