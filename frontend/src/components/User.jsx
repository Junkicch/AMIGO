import { useState, useEffect, useCallback } from 'react'
import { sanitize } from '../utils/sanitize'
import { API_BASE_URL } from '../utils/api'
import { getStoredUser, verifySession } from '../utils/session'
import { groupIndicados } from '../utils/groupIndicados'
import PasswordForm from './PasswordForm'
import './User.css'

const buildCategories = (rows) => {
  const byCat = new Map()
  for (const row of rows) {
    if (!byCat.has(row.category)) byCat.set(row.category, [])
    byCat.get(row.category).push(row)
  }
  return Array.from(byCat.entries()).map(([category, catRows]) => ({
    category,
    items: groupIndicados(catRows)
  }))
}

function User() {
  const [user, setUser] = useState(null)
  const [indicados, setIndicados] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [votingIndicados, setVotingIndicados] = useState([])
  const [catSelections, setCatSelections] = useState({})
  const [votingIndex, setVotingIndex] = useState(0)
  const [votingLoading, setVotingLoading] = useState(false)
  const [votingMessage, setVotingMessage] = useState('')
  const [votingError, setVotingError] = useState('')
  const [votingDone, setVotingDone] = useState(false)

  const fetchVoting = useCallback(async () => {
    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/voting`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) return

      const data = await response.json()
      const rows = Array.isArray(data?.indicados) ? data.indicados : []
      const myVotes = Array.isArray(data?.myVotes) ? data.myVotes : []
      setVotingIndicados(rows)

      // Pré-preenche as posições já votadas pelo usuário
      const voteMap = Object.fromEntries(myVotes.map((v) => [v.indicado_id, v.place]))
      const selections = {}
      for (const { category, items } of buildCategories(rows)) {
        const sel = {}
        let complete = true
        for (const item of items) {
          const places = item.rows.map((r) => voteMap[r.id])
          if (places.length > 0 && places.every((p) => p !== undefined) && new Set(places).size === 1) {
            sel[item.key] = places[0]
          } else {
            complete = false
          }
        }
        if (complete) selections[category] = sel
      }
      setCatSelections(selections)
    } catch (err) {
      console.error('Erro ao buscar votação:', err)
    }
  }, [])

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
    fetchVoting()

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
  }, [fetchVoting])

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

  const votingCategories = buildCategories(votingIndicados)
  const safeIndex = votingCategories.length > 0 ? Math.min(votingIndex, votingCategories.length - 1) : 0
  const currentCategory = votingCategories[safeIndex]
  const currentSelection = (currentCategory && catSelections[currentCategory.category]) || {}

  const setPlace = (groupKey, place) => {
    if (!currentCategory) return
    setCatSelections((prev) => ({
      ...prev,
      [currentCategory.category]: { ...(prev[currentCategory.category] || {}), [groupKey]: place }
    }))
  }

  const handleConfirmCategory = async () => {
    if (!currentCategory || votingLoading) return

    const selection = catSelections[currentCategory.category] || {}
    const places = currentCategory.items.map((item) => selection[item.key])
    if (places.some((p) => !p)) {
      setVotingError('Posicione todos os indicados antes de confirmar')
      return
    }
    if (new Set(places).size !== places.length) {
      setVotingError('Cada indicado deve ficar em uma posição diferente')
      return
    }

    const votes = []
    for (const item of currentCategory.items) {
      for (const row of item.rows) {
        votes.push({ indicado_id: row.id, place: selection[item.key] })
      }
    }

    setVotingLoading(true)
    setVotingError('')
    setVotingMessage('')
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${API_BASE_URL}/api/voting`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ category: currentCategory.category, votes })
      })

      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao registrar voto')
      }

      if (safeIndex < votingCategories.length - 1) {
        setVotingMessage(`Voto da categoria "${currentCategory.category}" confirmado!`)
        setVotingIndex(safeIndex + 1)
      } else {
        setVotingDone(true)
        setVotingMessage('Votação confirmada em todas as categorias!')
      }
    } catch (err) {
      setVotingError(err.message)
    } finally {
      setVotingLoading(false)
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
              {groupIndicados(indicados).map((group) => (
                <div key={group.key} className="indicado-card">
                  {group.image && <img src={group.image} alt={group.name} className="indicado-img" />}
                  <h3>{group.name}</h3>
                  <p>Categoria: {group.category}</p>
                  {group.rows.length === 1 ? (
                    <>
                      <p>Posição: {group.rows[0].place}</p>
                      <p>Pontos: {group.rows[0].points}</p>
                    </>
                  ) : (
                    <>
                      <p>Posições: {group.rows.map((r) => `${r.place}º`).join(', ')}</p>
                      <p>Pontos: {group.points} (soma de {group.rows.length} indicações)</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="user-section">
          <h2>Votação</h2>

          {votingMessage && <div className="user-success">{votingMessage}</div>}
          {votingError && <div className="user-error">{votingError}</div>}

          {votingIndicados.length === 0 ? (
            <p className="empty-message">Nenhum indicado aberto para votação no momento.</p>
          ) : votingDone ? (
            <div className="voting-done">
              <p>Sua votação foi confirmada com sucesso!</p>
              <button
                type="button"
                className="add-btn"
                onClick={() => { setVotingDone(false); setVotingIndex(0); setVotingMessage('') }}
              >
                Revisar votos
              </button>
            </div>
          ) : (
            <div className="voting-box">
              <p className="voting-progress">
                Categoria {safeIndex + 1} de {votingCategories.length}: <strong>{currentCategory.category}</strong>
              </p>
              <p className="voting-hint">Escolha a posição de cada indicado · 1º = 5 pontos · último = 1 ponto</p>

              <div className="indicados-list">
                {currentCategory.items.map((item) => {
                  const selected = currentSelection[item.key]
                  const selectedPoints = selected ? Math.max(0, 6 - selected) : null
                  const positions = Array.from({ length: currentCategory.items.length }, (_, i) => i + 1)
                  return (
                    <div key={item.key} className="indicado-card">
                      {item.image && <img src={item.image} alt={item.name} className="indicado-img" />}
                      <h3>{item.name}</h3>
                      <p>
                        Pontos: {item.points}
                        {item.rows.length > 1 ? ` (soma de ${item.rows.length} indicações)` : ''}
                      </p>
                      <div className="place-options">
                        {positions.map((p) => (
                          <button
                            key={p}
                            type="button"
                            className={`place-option ${selected === p ? 'selected' : ''}`}
                            onClick={() => setPlace(item.key, p)}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                      <p className="place-hint">
                        {selected
                          ? `${selected}º lugar = ${selectedPoints} ${selectedPoints === 1 ? 'ponto' : 'pontos'}`
                          : 'Escolha uma posição'}
                      </p>
                    </div>
                  )
                })}
              </div>

              <div className="voting-nav">
                {safeIndex > 0 && (
                  <button
                    type="button"
                    className="voting-cancel-btn"
                    onClick={() => { setVotingIndex(safeIndex - 1); setVotingError(''); setVotingMessage('') }}
                  >
                    Voltar
                  </button>
                )}
                <button
                  type="button"
                  className="voting-submit-btn"
                  onClick={handleConfirmCategory}
                  disabled={votingLoading}
                >
                  {votingLoading
                    ? 'Salvando...'
                    : safeIndex === votingCategories.length - 1
                      ? 'Confirmar voto'
                      : 'Confirmar e próxima'}
                </button>
              </div>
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
