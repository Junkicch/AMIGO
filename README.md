# AMIGO

Site de premiação do evento AMIGO.

## Sobre

O AMIGO é um evento de premiação onde usuários indicam seus favoritos em diversas categorias (filmes, séries, álbuns, podcasts, etc.) e os vencedores são definidos por votação.

## Funcionalidades

### Usuários
- Cadastro e login
- Indicar favoritos em diversas categorias
- Visualizar seus indicados
- Alterar senha

### Administradores
- Gerenciar usuários (registrar novos)
- Visualizar todos os indicados de todos os usuários
- Adicionar/editar imagens nos indicados
- Cadastrar vencedores
- Cadastrar recomendações

### Landing Page
- Slider de destaque
- Vencedores do ano
- Recomendações mensais

## Tecnologias

### Frontend
- React 19
- Vite
- GSAP (animações)
- Lenis (smooth scroll)

### Backend
- Express 5
- PostgreSQL
- JWT (autenticação)
- bcrypt (senhas)

## Estrutura

```
AMIGO/
├── frontend/          # React + Vite
│   ├── src/
│   │   ├── components/
│   │   │   ├── Admin.jsx      # Painel administrativo
│   │   │   ├── Body.jsx       # Slider + seções home
│   │   │   ├── ChangePassword.jsx
│   │   │   ├── Footer.jsx
│   │   │   ├── ForgotPassword.jsx
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NavBar.jsx
│   │   │   ├── Recomendacoes.jsx
│   │   │   ├── Register.jsx   # Apenas admins
│   │   │   ├── Sobre.jsx
│   │   │   ├── User.jsx       # Painel do usuário
│   │   │   └── Vencedores.jsx
│   │   └── App.jsx
│   └── package.json
│
├── backend/           # Express + PostgreSQL
│   ├── config/
│   │   ├── db.js          # Pool de conexão
│   │   └── schema.sql     # Schema do banco
│   ├── controllers/
│   │   └── authController.js
│   ├── middleware/
│   │   ├── auth.js        # JWT + admin
│   │   └── rateLimiter.js # Bloqueio permanente
│   ├── routes/
│   │   └── authRoutes.js
│   ├── index.js
│   └── package.json
│
└── README.md
```

## Setup

### Pré-requisitos
- Node.js 18+
- PostgreSQL 14+

### Backend

```bash
cd backend
npm install
```

Criar banco de dados:
```sql
CREATE DATABASE amigo_db;
```

Executar schema:
```bash
psql -U postgres -d amigo_db -f config/schema.sql
```

Configurar `.env`:
```
DB_USER=postgres
DB_PASSWORD=sua_senha
DB_HOST=localhost
DB_PORT=5432
DB_NAME=amigo_db
JWT_SECRET=sua_chave_secreta
PORT=3001
```

Iniciar:
```bash
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Acesse: `http://localhost:5173`

## Rotas da API

### Públicas
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/login` | Login |
| POST | `/api/request-password-reset` | Solicitar reset de senha |
| POST | `/api/reset-password` | Redefinir senha |
| GET | `/api/verify-reset-token/:token` | Validar token |
| GET | `/api/list_vencedores` | Listar vencedores |
| GET | `/api/list_recomendacoes` | Listar recomendações |

### Autenticadas
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/indicados` | Adicionar indicado |
| GET | `/api/user_list_indicados` | Meus indicados |

### Admin
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/admin/register` | Registrar usuário |
| POST | `/api/admin/recomendacoes` | Adicionar recomendação |
| POST | `/api/admin/vencedores` | Adicionar vencedor |
| GET | `/api/admin/list_indicados` | Listar indicados (admin) |
| GET | `/api/admin/all_indicados` | Todos os indicados |
| PUT | `/api/admin/indicados/:id` | Atualizar imagem do indicado |

## Segurança

- Senhas hasheadas com bcrypt
- Autenticação via JWT (24h)
- Rate limiter: 3 tentativas → bloqueio permanente
- Reset de senha via link com token (1h de validade)
- Bloqueio desbloqueado apenas ao redefinir senha

## Licença

MIT
