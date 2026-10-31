import { useState, useEffect } from 'react'
import NavBar from './NavBar'
import Footer from './Footer'
import { API_BASE_URL } from '../utils/api'
import './Recomendacoes.css'

function Recomendacoes() {
  const [recomendacoes, setRecomendacoes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/list_recomendacoes`)
      .then(res => res.json())
      .then(data => {
        setRecomendacoes(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => {
        setRecomendacoes([])
        setLoading(false)
      })
  }, [])

  const agruparPorMes = (items) => {
    const meses = {}
    items.forEach(item => {
      const mes = item.month || 'Sem mês'
      if (!meses[mes]) meses[mes] = []
      meses[mes].push(item)
    })
    return meses
  }

  const porMes = agruparPorMes(recomendacoes)

  return (
    <>
      <NavBar page="recomendacoes" />
      <main className="recomendacoes-page">
        <h1>Recomendações</h1>
        {loading ? (
          <p>Carregando...</p>
        ) : recomendacoes.length === 0 ? (
          <p>Nenhuma recomendação registrada ainda.</p>
        ) : (
          Object.entries(porMes).map(([mes, items]) => (
            <section key={mes} className="recomendacoes-section">
              <div className="recomendacoes-section-inner">
                <h2 className="recomendacoes-section-title">{mes}</h2>
                <div className="recomendacoes-grid-page">
                  {items.map(item => (
                    <div key={item.id} className="recomendacoes-page-rect">
                      <span>{item.name}</span>
                      <small>{item.author}</small>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          ))
        )}
      </main>
      <Footer />
    </>
  )
}

export default Recomendacoes
