import { useState, useEffect } from 'react'
import { sanitize } from '../utils/sanitize'
import './Admin.css'

function Admin() {
  const [user, setUser] = useState(null)
  const [activeTab, setActiveTab] = useState('register')
  const [formData, setFormData] = useState({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [indicados, setIndicados] = useState([])
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      const parsed = JSON.parse(userData)
      if (!parsed.admin) {
        window.location.href = '#user'
        return
      }
      setUser(parsed)
    } else {
      window.location.href = '#login'
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'indicados') {
      fetchIndicados()
    }
  }, [activeTab])

  const fetchIndicados = async () => {
    const token = localStorage.getItem('token')
    try {
      const response = await fetch('http://localhost:3001/api/admin/all_indicados', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (response.ok) {
        const data = await response.json()
        setIndicados(data)
      }
    } catch (err) {
      console.error('Erro ao buscar indicados:', err)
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

        url = 'http://localhost:3001/api/admin/register'
        body = JSON.stringify({ name: sanitize(formData.name), email: sanitize(formData.email), password })
        headers['Content-Type'] = 'application/json'
      } else if (activeTab === 'indicados') {
        if (editingId) {
          if (!formData.imageFile) {
            setError('Selecione uma imagem para atualizar')
            return
          }
          url = `http://localhost:3001/api/admin/indicados/${editingId}`
          method = 'PUT'
          body = new FormData()
          body.append('image', formData.imageFile)
        } else {
          url = 'http://localhost:3001/api/indicados'
          body = JSON.stringify({ 
            name: sanitize(formData.name), 
            category: sanitize(formData.category), 
            place: formData.place, 
            points: formData.points,
            user_id: user.id
          })
          headers['Content-Type'] = 'application/json'
        }
      } else if (activeTab === 'vencedores') {
        url = 'http://localhost:3001/api/admin/vencedores'
        body = JSON.stringify({ year: formData.year, indicado_id: formData.indicado_id })
        headers['Content-Type'] = 'application/json'
      } else if (activeTab === 'recomendacoes') {
        url = 'http://localhost:3001/api/admin/recomendacoes'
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

  const handleChange = (e) => {
    const { name, value } = e.target
    const numericFields = ['year', 'indicado_id', 'place', 'points']
    setFormData({ ...formData, [name]: numericFields.includes(name) ? parseInt(value, 10) || '' : value })
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      setFormData({ ...formData, imageFile: file, imagePreview: URL.createObjectURL(file) })
    }
  }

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
                <h2>Todos os Indicados</h2>
                {indicados.length === 0 ? (
                  <p className="empty-message">Nenhum indicado encontrado.</p>
                ) : (
                  <div className="indicados-grid">
                    {indicados.map((indicado) => (
                      <div key={indicado.id} className="indicado-admin-card">
                        {indicado.image && <img src={indicado.image} alt={indicado.name} className="indicado-admin-img" />}
                        <div className="indicado-admin-info">
                          <h3>{indicado.name}</h3>
                          <p>Categoria: {indicado.category}</p>
                          <p>Posição: {indicado.place}</p>
                          <p>Pontos: {indicado.points}</p>
                          <p>Usuário: {indicado.user_name}</p>
                        </div>
                        <button onClick={() => handleEditImage(indicado)} className="edit-btn">
                          {indicado.image ? 'Editar Imagem' : 'Adicionar Imagem'}
                        </button>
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
              <label>Ano</label>
              <input type="number" name="year" value={formData.year || ''} onChange={handleChange} required />
            </div>
            <div className="form-field">
              <label>ID do Indicado</label>
              <input type="number" name="indicado_id" value={formData.indicado_id || ''} onChange={handleChange} required />
            </div>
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
      </div>
    </div>
  )
}

export default Admin
