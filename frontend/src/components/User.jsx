import { useState, useEffect } from 'react'
import { sanitize } from '../utils/sanitize'
import { API_BASE_URL } from '../utils/api'
import { getStoredUser, verifySession } from '../utils/session'
import PasswordForm from './PasswordForm'
import './User.css'

function User() {
  const [user, setUser] = useState(null)
  const [indicados, setIndicados] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const stored = getStoredUser()
    if (!localStorage.getItem('token') || !stored) {
      window.location.href = '#login'
      return
    }
    if (stored.admin) {
      window.location.href = '#admin'
      return
    }
    setUser(stored)
    fetchIndicados()

    // Confere a sessão com o backend: localStorage é forjável,
    // então o servidor é quem confirma o usuário e validade do token.
    verifySession().then((result) => {
      if (result.reason === 'network') return
      if (!result.ok) {
        window.location.href = '#login'
        return
      }
      if (result.user.admin) {
        window.location.href = '#admin'
        return
      }
      setUser(result.user)
    })
  }, [])

  const fetchIndicados = async () => {
    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/user_list_indicados`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (response.ok) {
        const data = await response.json()
        setIndicados(data)
      }
    } catch (err) {
      console.error('Erro ao buscar indicados:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    if (!Number.isInteger(formData.place) || formData.place < 1 || formData.place > 5) {
      setError('Selecione a posição de 1 a 5')
      return
    }

    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/indicados`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: sanitize(formData.name),
          category: sanitize(formData.category),
          place: formData.place,
          points: 6 - formData.place,
          user_id: user.id
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao adicionar indicado')
      }

      setMessage('Indicado adicionado com sucesso!')
      setFormData({})
      setShowForm(false)
      fetchIndicados()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '#home'
  }

  if (!user) return null

  return (
    <div className="user-container">
      <header className="user-header">
        <h1>Minha Conta</h1>
        <div className="user-info">
          <span>Olá, {user.name}</span>
          <button onClick={handleLogout} className="logout-btn">Sair</button>
        </div>
      </header>

      <main className="user-content">
        <section className="user-section">
          <div className="section-header">
            <h2>Meus Indicados</h2>
            <button onClick={() => setShowForm(!showForm)} className="add-btn">
              {showForm ? 'Cancelar' : '+ Adicionar'}
            </button>
          </div>

          {message && <div className="user-success">{message}</div>}
          {error && <div className="user-error">{error}</div>}

          {showForm && (
            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-field">
                <label>Nome</label>
                <input type="text" name="name" value={formData.name || ''} onChange={handleChange} required />
              </div>
              <div className="form-field">
                <label>Categoria</label>
                <input type="text" name="category" value={formData.category || ''} onChange={handleChange} required />
              </div>
              <div className="form-field">
                <label>Posição</label>
                <div className="place-options">
                  {[1, 2, 3, 4, 5].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`place-option ${formData.place === p ? 'selected' : ''}`}
                      onClick={() => setFormData({ ...formData, place: p })}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <p className="place-hint">
                  {formData.place
                    ? `${formData.place}º lugar = ${6 - formData.place} ${6 - formData.place === 1 ? 'ponto' : 'pontos'}`
                    : '1º = 5 pontos · 5º = 1 ponto'}
                </p>
              </div>
              <button type="submit" className="submit-btn">Adicionar Indicado</button>
            </form>
          )}

          {loading ? (
            <p>Carregando...</p>
          ) : indicados.length === 0 ? (
            <p className="empty-message">Você ainda não tem indicados.</p>
          ) : (
            <div className="indicados-list">
              {indicados.map((indicado) => (
                <div key={indicado.id} className="indicado-card">
                  {indicado.image && <img src={indicado.image} alt={indicado.name} className="indicado-img" />}
                  <h3>{indicado.name}</h3>
                  <p>Categoria: {indicado.category}</p>
                  <p>Posição: {indicado.place}</p>
                  <p>Pontos: {indicado.points}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="user-section">
          <h2>Alterar Senha</h2>
          <PasswordForm />
        </section>

        <section className="user-section">
          <h2>Links Úteis</h2>
          <div className="user-links">
            <a href="#home">Voltar para Home</a>
          </div>
        </section>
      </main>
    </div>
  )
}

export default User
