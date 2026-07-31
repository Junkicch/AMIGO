import './NavBar.css'

const links = [
  { id: 'home', label: 'Home' },
  { id: 'sobre', label: 'Sobre' },
  { id: 'vencedores', label: 'Vencedores' },
  { id: 'recomendacoes', label: 'Recomendações' },
]

function getUser() {
  const userData = localStorage.getItem('user')
  return userData ? JSON.parse(userData) : null
}

function NavBar({ page }) {
  const user = getUser()

  return (
    <nav className="navbar">
      <h1 className="navbar-logo"><a href="#home">AMIGO</a></h1>
      <ul className="navbar-links">
        {links.filter(l => l.id !== page).map(l => (
          <li key={l.id} className='nav-link'><a href={`#${l.id}`}>{l.label}</a></li>
        ))}
        {user ? (
          <li className='nav-link'>
            <a href={user.admin ? '#admin' : '#user'}>
              {user.name}
            </a>
          </li>
        ) : (
          <li className='nav-link'><a href="#login">Login</a></li>
        )}
      </ul>
    </nav >
  )
}

export default NavBar
