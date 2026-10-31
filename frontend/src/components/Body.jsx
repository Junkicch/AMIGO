import { useState, useEffect } from 'react'
import { API_BASE_URL } from '../utils/api'
import './Body.css'

function Body() {
  const [current, setCurrent] = useState(0)
  const [vencedores, setVencedores] = useState([])
  const [recomendacoes, setRecomendacoes] = useState([])

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/list_vencedores`)
      .then(res => res.json())
      .then(data => setVencedores(Array.isArray(data) ? data : []))
      .catch(() => setVencedores([]))

    fetch(`${API_BASE_URL}/api/list_recomendacoes`)
      .then(res => res.json())
      .then(data => setRecomendacoes(Array.isArray(data) ? data : []))
      .catch(() => setRecomendacoes([]))
  }, [])

  // Slide 1 = última recomendação adicionada, slide 2 = penúltima,
  // slide 3 = antepenúltima (maior id = mais recente).
  const slides = recomendacoes.length > 0
    ? [...recomendacoes]
        .sort((a, b) => (b.id ?? 0) - (a.id ?? 0))
        .slice(0, 3)
        .map(r => ({ id: r.id, name: r.name, author: r.author, month: r.month }))
    : [{ id: 'empty', name: 'Nenhuma recomendação ainda' }]

  function prev() {
    setCurrent(c => (c === 0 ? slides.length - 1 : c - 1))
  }

  function next() {
    setCurrent(c => (c === slides.length - 1 ? 0 : c + 1))
  }

  return (
    <main className="body">
      <div className="slider">
        <div className="slider-track" style={{ transform: `translateX(-${current * 100}%)` }}>
          {slides.map(slide => (
            <div key={slide.id} className="slider-slide">
              <span className="slider-slide-title">{slide.name}</span>
              {slide.author && (
                <span className="slider-slide-sub">
                  {slide.author}{slide.month ? ` — ${slide.month}` : ''}
                </span>
              )}
            </div>
          ))}
        </div>

        <button className="slider-btn slider-btn-left" onClick={prev}>
          <span className="arrow arrow-left">&#8249;</span>
        </button>
        <button className="slider-btn slider-btn-right" onClick={next}>
          <span className="arrow arrow-right">&#8250;</span>
        </button>
      </div>

      <div className="slider-controls">
        {slides.map((_, i) => (
          <span
            key={i}
            className={`dot ${i === current ? 'active' : ''}`}
            onClick={() => setCurrent(i)}
          />
        ))}
      </div>

      <section className="vencedores">
        <a href="#vencedores" className="vencedores-arrow">&#8250;</a>
        <h2 className="vencedores-title">Vencedores</h2>
        <div className="vencedores-grid">
          {vencedores.length > 0 ? (
            vencedores.slice(0, 3).map(item => (
              <div key={item.id} className="vencedor-item">
                <div className="vencedor-rect"></div>
                <span className="vencedor-label">{item.category || `Vencedor ${item.id}`}</span>
              </div>
            ))
          ) : (
            <>
              <div className="vencedor-item">
                <div className="vencedor-rect"></div>
                <span className="vencedor-label">Filme do Ano</span>
              </div>
              <div className="vencedor-item">
                <div className="vencedor-rect"></div>
                <span className="vencedor-label">Album do Ano</span>
              </div>
              <div className="vencedor-item">
                <div className="vencedor-rect"></div>
                <span className="vencedor-label">Musica do Ano</span>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="recomendacoes">
        <a href="#recomendacoes" className="recomendacoes-arrow">&#8250;</a>
        <h2 className="recomendacoes-title">Recomendações</h2>
        <div className="recomendacoes-grid">
          {recomendacoes.length > 0 ? (
            recomendacoes.slice(0, 5).map(item => (
              <div key={item.id} className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">{item.name}</span>
              </div>
            ))
          ) : (
            <>
              <div className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">Recomendação 1</span>
              </div>
              <div className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">Recomendação 2</span>
              </div>
              <div className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">Recomendação 3</span>
              </div>
              <div className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">Recomendação 4</span>
              </div>
              <div className="recomendacao-item">
                <div className="recomendacao-rect"></div>
                <span className="recomendacao-label">Recomendação 5</span>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  )
}

export default Body
