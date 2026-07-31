import { useState, useEffect } from 'react'
import './App.css'
import Home from './components/Home'
import Sobre from './components/Sobre'
import Vencedores from './components/Vencedores'
import Recomendacoes from './components/Recomendacoes'
import Login from './components/Login'
import Register from './components/Register'
import ChangePassword from './components/ChangePassword'
import ForgotPassword from './components/ForgotPassword'
import Admin from './components/Admin'
import User from './components/User'

const pages = {
  home: Home,
  sobre: Sobre,
  vencedores: Vencedores,
  recomendacoes: Recomendacoes,
  login: Login,
  register: Register,
  'change-password': ChangePassword,
  'forgot-password': ForgotPassword,
  admin: Admin,
  user: User,
}

function App() {
  const [page, setPage] = useState('home')

  useEffect(() => {
    function onHashChange() {
      const hash = window.location.hash.split('?')[0].replace('#', '') || 'home'
      setPage(hash)
    }
    window.addEventListener('hashchange', onHashChange)
    onHashChange()
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const Page = pages[page] || Home
  return <Page />
}

export default App
