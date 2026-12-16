import { useState, useEffect } from 'react'
import { sanitize } from '../utils/sanitize'
import { API_BASE_URL } from '../utils/api'
import { getStoredUser, verifySession } from '../utils/session'
import { groupIndicados } from '../utils/groupIndicados'
import PasswordForm from './PasswordForm'
import './Admin.css'

function Admin() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('register')
  const [formData, setFormData] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [indicados, setIndicados] = useState([])
  const [users, setUsers] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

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
    setUser(stored)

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
      setUser(result.user)
    })
  }, [])

  useEffect(() => {
    setShowForm(false)
    if (activeTab === 'indicados' || activeTab === 'vencedores') {
      fetchIndicados()
    } else if (activeTab === 'users') {
      fetchUsers()
    }
  }, [activeTab])

  const fetchIndicados = async () => {
    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/all_indicados`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setIndicados(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Erro ao buscar indicados:', err)
    }
  }

  const fetchUsers = async () => {
    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/list_users`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setUsers(Array.isArray(data) ? data : [])
      }
    } catch (err) {
      console.error('Erro ao buscar usuários:', err)
    }
  }

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Remover o usuário ${u.name}?`)) return

    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/deleteUsers`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ id: u.id })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao remover usuário')
      }

      setMessage('Usuário removido com sucesso')
      fetchUsers()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDeleteIndicado = async (indicado) => {
    if (!window.confirm(`Remover o indicado ${indicado.name}?`)) return

    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/indicados/${indicado.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao remover indicado')
      }

      setMessage('Indicado removido com sucesso')
      fetchIndicados()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.href = '#home'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setError('')

    const token = localStorage.getItem('token')

    try {
      let url = ''
      let body
      let method = 'POST'
      let headers = { 'Authorization': `Bearer ${token}` }

      if (activeTab === 'register') {
        const password = formData.password
        if (!password || password.length < 8) {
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

        url = `${API_BASE_URL}/api/admin/register`
        body = JSON.stringify({ name: sanitize(formData.name), email: sanitize(formData.email), password })
        headers['Content-Type'] = 'application/json'
      } else if (activeTab === 'indicados') {
        if (editingId) {
          if (!formData.imageFile) {
            setError('Selecione uma imagem para atualizar')
            return
          }
          url = `${API_BASE_URL}/api/admin/indicados/${editingId}`
          method = 'PUT'
          body = new FormData()
          body.append('image', formData.imageFile)
        } else {
          if (!Number.isInteger(formData.place) || formData.place < 1 || formData.place > 5) {
            setError('Selecione a posição de 1 a 5')
            return
          }
          url = `${API_BASE_URL}/api/indicados`
          body = JSON.stringify({
            name: sanitize(formData.name),
            category: sanitize(formData.category),
            place: formData.place,
            points: 6 - formData.place,
            user_id: user.id
          })
          headers['Content-Type'] = 'application/json'
        }
      } else if (activeTab === 'vencedores') {
        url = `${API_BASE_URL}/api/admin/vencedores`
        headers['Content-Type'] = 'application/json'

        if (formData.historico) {
          const nome = sanitize(formData.indicado_nome || '').trim()
          if (!nome) {
            setError('Informe o nome do vencedor')
            return
          }
          body = JSON.stringify({
            category: sanitize(formData.category),
            year: formData.year,
            indicado_nome: nome
          })
        } else {
          if (!Number.isInteger(formData.indicado_id) || formData.indicado_id < 1) {
            setError('Selecione um indicado')
            return
          }
          body = JSON.stringify({
            category: sanitize(formData.category),
            year: formData.year,
            indicado_id: formData.indicado_id
          })
        }
      } else if (activeTab === 'recomendacoes') {
        url = `${API_BASE_URL}/api/admin/recomendacoes`
        body = new FormData()
        body.append('name', sanitize(formData.name))
        body.append('author', sanitize(formData.author))
        body.append('month', sanitize(formData.month))
        if (formData.imageFile) {
          body.append('image', formData.imageFile)
        }
      }

      const response = await fetch(url, { method, headers, body })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao salvar')
      }

      setMessage(data.message || 'Operação realizada com sucesso')
      setFormData({})
      setEditingId(null)

      if (activeTab === 'indicados') {
        setShowForm(false)
        fetchIndicados()
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const handleEditImage = (indicado) => {
    setEditingId(indicado.id)
    setFormData({ imagePreview: indicado.image || '' })
    setMessage('')
    setError('')
  }

  const handleToggleVoting = async (indicado) => {
    setMessage('')
    setError('')
    const token = localStorage.getItem('token')
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/indicados/${indicado.id}/voting`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ voting: !indicado.voting })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Erro ao atualizar votação')
      }

      setMessage(data.message)
      fetchIndicados()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    if (type === 'checkbox') {
      setFormData({ ...formData, [name]: checked })
      return
    }
    const numericFields = ['year', 'indicado_id']
    setFormData({ ...formData, [name]: numericFields.includes(name) ? parseInt(value, 10) || '' : value })
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      const oldPreview = formData.imagePreview
      if (oldPreview && oldPreview.startsWith('blob:')) {
        URL.revokeObjectURL(oldPreview)
      }
      setFormData({ ...formData, imageFile: file, imagePreview: URL.createObjectURL(file) })
    }
  }

  useEffect(() => {
    return () => {
      if (formData.imagePreview && formData.imagePreview.startsWith('blob:')) {
        URL.revokeObjectURL(formData.imagePreview)
      }
    }
  }, [formData.imagePreview])

  if (!user) return null

  return (
    <div className="admin-container">
      <header className="admin-header">
        <h1>Painel Admin</h1>
        <div className="admin-user">
          <span>Olá, {user.name}</span>
          <button onClick={handleLogout} className="logout-btn">Sair</button>
        </div>
      </header>

      <div className="admin-tabs">
        <button
          className={`tab-btn ${activeTab === 'register' ? 'active' : ''}`}
          onClick={() => { setActiveTab('register'); setEditingId(null); setFormData({}) }}
        >
          Registrar Usuário
        </button>
        <button
          className={`tab-btn ${activeTab === 'users' ? 'active' : ''}`}
          onClick={() => { setActiveTab('users'); setEditingId(null); setFormData({}) }}
        >
          Usuários
        </button>
        <button
          className={`tab-btn ${activeTab === 'indicados' ? 'active' : ''}`}
          onClick={() => { setActiveTab('indicados'); setEditingId(null); setFormData({}) }}
        >
          Indicados
        </button>
        <button
          className={`tab-btn ${activeTab === 'vencedores' ? 'active' : ''}`}
          onClick={() => { setActiveTab('vencedores'); setEditingId(null); setFormData({}) }}
        >
          Vencedores
        </button>
        <button
          className={`tab-btn ${activeTab === 'recomendacoes' ? 'active' : ''}`}
          onClick={() => { setActiveTab('recomendacoes'); setEditingId(null); setFormData({}) }}
        >
          Recomendações
        </button>
        <button
          className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`}
          onClick={() => { setActiveTab('password'); setEditingId(null); setFormData({}) }}
        >
          Alterar Senha
        </button>
      </div>

      <div className="admin-content">
        {message && <div className="admin-success">{message}</div>}
        {error && <div className="admin-error">{error}</div>}

        {activeTab === 'register' && (
          <form onSubmit={handleSubmit} className="admin-form">
            <h2>Registrar Novo Usuário</h2>
            <div className="form-field">
              <label>Nome</label>
              <input type="text" name="name" value={formData.name || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input type="email" name="email" value={formData.email || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Senha</label>
              <input type="password" name="password" value={formData.password || ''} onChange={handleChange} required />
            </div>
            <button type="submit" className="submit-btn">Registrar</button>
          </form>
        )}

        {activeTab === 'users' && (
          <div className="users-admin-list">
            <h2>Usuários Registrados</h2>
            {users.length === 0 ? (
              <p className="empty-message">Nenhum usuário encontrado.</p>
            ) : (
              <div className="users-grid">
                {users.map((u) => (
                  <div key={u.id} className="user-admin-card">
                    <div className="user-admin-info">
                      <h3>{u.name}</h3>
                      <p>{u.email}</p>
                    </div>
                    <button type="button" className="delete-btn" onClick={() => handleDeleteUser(u)}>
                      Remover
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'indicados' && (
          <>
            {editingId ? (
              <form onSubmit={handleSubmit} className="admin-form">
                <h2>Atualizar Imagem do Indicado</h2>
                <div className="form-field">
                  <label>Imagem</label>
                  <input type="file" accept="image/*" onChange={handleFileChange} />
                  {formData.imagePreview && (
                    <img src={formData.imagePreview} alt="Preview" className="image-preview" />
                  )}
                </div>
                <div className="form-actions">
                  <button type="submit" className="submit-btn">Salvar</button>
                  <button type="button" className="cancel-btn" onClick={() => { setEditingId(null); setFormData({}) }}>Cancelar</button>
                </div>
              </form>
            ) : (
              <div className="indicados-admin-list">
                <div className="list-header">
                  <h2>Todos os Indicados</h2>
                  <button
                    type="button"
                    className="add-btn"
                    onClick={() => { setShowForm(!showForm); setMessage(''); setError('') }}
                  >
                    {showForm ? 'Cancelar' : '+ Adicionar'}
                  </button>
                </div>

                {showForm && (
                  <form onSubmit={handleSubmit} className="admin-form">
                    <h2>Adicionar Indicado</h2>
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

                {indicados.length === 0 ? (
                  <p className="empty-message">Nenhum indicado encontrado.</p>
                ) : (
                  <div className="indicados-grid">
                    {groupIndicados(indicados).map((group) => (
                      <div key={group.key} className="indicado-admin-card">
                        {group.image && <img src={group.image} alt={group.name} className="indicado-admin-img" />}
                        <div className="indicado-admin-info">
                          <h3>{group.name}</h3>
                          <p>Categoria: {group.category}</p>
                          <p>
                            Pontos: {group.points}
                            {group.rows.length > 1 ? ` (soma de ${group.rows.length} indicações)` : ''}
                          </p>
                          <ul className="indicado-rows">
                            {group.rows.map((indicado) => (
                              <li key={indicado.id} className="indicado-row">
                                <span className="indicado-row-info">
                                  {indicado.user_name} · {indicado.place}º · {indicado.points} pts
                                  {indicado.voting ? ' · em votação' : ''}
                                </span>
                                <span className="indicado-row-actions">
                                  <button
                                    type="button"
                                    className={`vote-btn ${indicado.voting ? 'active' : ''}`}
                                    onClick={() => handleToggleVoting(indicado)}
                                  >
                                    {indicado.voting ? 'Encerrar votação' : 'Para votação'}
                                  </button>
                                  <button type="button" onClick={() => handleEditImage(indicado)} className="edit-btn">
                                    {indicado.image ? 'Editar Imagem' : 'Adicionar Imagem'}
                                  </button>
                                  <button type="button" onClick={() => handleDeleteIndicado(indicado)} className="delete-btn">
                                    Remover
                                  </button>
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'vencedores' && (
          <form onSubmit={handleSubmit} className="admin-form">
            <h2>Adicionar Vencedor</h2>
            <div className="form-field">
              <label>Categoria</label>
              <input type="text" name="category" value={formData.category || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Ano</label>
              <input type="number" name="year" value={formData.year || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  name="historico"
                  checked={!!formData.historico}
                  onChange={handleChange}
                />
                Vencedor de edição anterior
              </label>
            </div>
            {formData.historico ? (
              <div className="form-field">
                <label>Nome do vencedor</label>
                <input
                  type="text"
                  name="indicado_nome"
                  value={formData.indicado_nome || ''}
                  onChange={handleChange}
                  required
                />
              </div>
            ) : (
              <div className="form-field">
                <label>Indicado</label>
                <select
                  name="indicado_id"
                  value={formData.indicado_id || ''}
                  onChange={handleChange}
                  required
                >
                  <option value="">Selecione um indicado</option>
                  {indicados.map((indicado) => (
                    <option key={indicado.id} value={indicado.id}>
                      {indicado.name} - {indicado.category}
                    </option>
                  ))}
                </select>
                {indicados.length === 0 && (
                  <small>Cadastre um indicado antes de adicionar um vencedor.</small>
                )}
              </div>
            )}
            <button type="submit" className="submit-btn">Adicionar</button>
          </form>
        )}

        {activeTab === 'recomendacoes' && (
          <form onSubmit={handleSubmit} className="admin-form">
            <h2>Adicionar Recomendação</h2>
            <div className="form-field">
              <label>Nome</label>
              <input type="text" name="name" value={formData.name || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Autor</label>
              <input type="text" name="author" value={formData.author || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Mês</label>
              <input type="text" name="month" value={formData.month || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>Imagem (opcional)</label>
              <input type="file" accept="image/*" onChange={handleFileChange} />
              {formData.imagePreview && (
                <img src={formData.imagePreview} alt="Preview" className="image-preview" />
              )}
            </div>
            <button type="submit" className="submit-btn">Adicionar</button>
          </form>
        )}

        {activeTab === 'password' && (
          <div className="admin-form">
            <PasswordForm />
          </div>
        )}
      </div>
    </div>
  )
}

export default Admin
