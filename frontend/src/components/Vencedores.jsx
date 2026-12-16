import { useState, useEffect } from 'react'
import NavBar from './NavBar'
import Footer from './Footer'
import { API_BASE_URL } from '../utils/api'
import './Vencedores.css'

function Vencedores() {
  const [vencedores, setVencedores] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/list_vencedores`)
      .then(res => res.json())
      .then(data => {
        setVencedores(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(() => {
        setVencedores([])
        setLoading(false)
      })
  }, [])

  return (
    <>
      <NavBar page="vencedores" />
      <main className="vencedores-page">
        <h1>Vencedores</h1>
        {loading ? (
          <p>Carregando...</p>
        ) : vencedores.length === 0 ? (
          <p>Nenhum vencedor registrado ainda.</p>
        ) : (
          vencedores.map(item => (
            <section key={item.id} className="vencedores-section">
              <div className="vencedores-section-inner">
                <div className="vencedores-page-rect"></div>
                <p className="vencedores-page-text">
                  {item.category} - {item.year}
                  {item.indicado_nome ? ` - ${item.indicado_nome}` : ''}
                </p>
              </div>
            </section>
          ))
        )}
      </main>
      <Footer />
    </>
  )
}

export default Vencedores
