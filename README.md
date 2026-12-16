# AMIGO

Site de premiação do evento AMIGO.

## Sobre

O AMIGO é um evento de premiação onde usuários indicam seus favoritos em diversas categorias (filmes, séries, álbuns, podcasts, etc.) e os vencedores são definidos por votação.

## Funcionalidades

### Usuários
- Login (contas criadas por administradores)
- Recuperação de senha por e-mail (link com token)
- Indicar favoritos em diversas categorias
- Visualizar seus indicados (repetidos agrupados, com soma de pontos)
- Votar nos indicados abertos pelo admin, por categoria, escolhendo as posições
- Alterar senha

### Administradores
- Gerenciar usuários (registrar, listar e excluir)
- Visualizar todos os indicados de todos os usuários
- Adicionar/remover indicados
- Adicionar/editar imagens nos indicados
- Abrir/encerrar a votação de cada indicado (botão "Para votação")
- Cadastrar vencedores
- Cadastrar recomendações
- Alterar a própria senha
- Logs de auditoria da API (`/api/admin/audit-logs`)

### Landing Page
- Slider de destaque
- Vencedores do ano
- Recomendações mensais

### Votação
- O admin abre/fecha a votação indicado por indicado (botão "Para votação")
- O usuário vota por categoria: escolhe a posição de cada indicado e confirma para avançar
- Pontuação: `6 − posição` (1º = 5 pontos, 2º = 4, …)
- Indicados repetidos (mesmo nome e categoria) aparecem agrupados, com soma de pontos
- Votos são substituídos ao confirmar novamente a mesma categoria

## Tecnologias

### Frontend
- React 19
- Vite
- GSAP (animações)
- Lenis (smooth scroll)
- xss (sanitização de entradas)
- Vitest + Testing Library (testes)

### Backend
- Express 5
- PostgreSQL
- JWT (autenticação)
- bcrypt (senhas)
- xss (sanitização de entradas)
- Helmet (CSP) + express-rate-limit (limite por IP)
- Nodemailer (e-mail SMTP configurável)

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
│   │   │   ├── PasswordForm.jsx # Alterar senha (logado)
│   │   │   ├── Recomendacoes.jsx
│   │   │   ├── Register.jsx   # Apenas admins
│   │   │   ├── Sobre.jsx
│   │   │   ├── User.jsx       # Painel do usuário
│   │   │   └── Vencedores.jsx
│   │   ├── utils/         # api.js, session.js, sanitize.js, groupIndicados.js
│   │   ├── __tests__/     # Testes (Vitest)
│   │   ├── animations.js  # Animações (GSAP + Lenis)
│   │   └── App.jsx
│   ├── index.html         # CDNs com SRI
│   └── package.json
│
├── backend/           # Express + PostgreSQL
│   ├── config/
│   │   ├── db.js          # Pool de conexão
│   │   └── schema.sql     # Schema do banco
│   ├── controllers/
│   │   ├── authController.js
│   │   └── auditController.js
│   ├── middleware/
│   │   ├── auth.js        # JWT + admin
│   │   ├── rateLimiter.js # Bloqueio por conta
│   │   └── upload.js      # Multer (imagens até 5MB)
│   ├── services/
│   │   ├── auditService.js   # Registro de eventos
│   │   └── emailService.js   # Transporte SMTP
│   ├── routes/
│   │   ├── index.js       # Monta /api e /api/admin
│   │   ├── authRoutes.js
│   │   └── auditRoutes.js
│   ├── __tests__/         # Testes (Jest), inclui contract tests
│   ├── app.js             # Express app (sem listen)
│   ├── index.js           # Sobe o servidor
│   └── package.json
│
└── README.md
```

## Setup

### Pré-requisitos
- Node.js 20.19+ (ou 22.12+)
- PostgreSQL 14+

### Backend

```bash
cd backend
npm install
```

Configure no `.env`: `DATABASE_URL` (Neon). Para usar o Vercel Blob localmente,
conecte o store também ao ambiente **Development** na aba *Projects* do Blob,
rode `vercel link` e `vercel env pull` dentro de `backend/`. O código carrega
`.env.local` automaticamente e o SDK autentica via OIDC, sem token fixo.

Criar banco de dados:
```sql
CREATE DATABASE amigo_db;
```

Executar schema:
```bash
psql -U postgres -d amigo_db -f config/schema.sql
```

Configurar `.env` (copie o exemplo):
```bash
cp .env.example .env
```

Variáveis (`backend/.env.example`):
```
DB_USER=postgres
DB_PASSWORD=sua_senha
DB_HOST=localhost
DB_PORT=5432
DB_NAME=amigo_db
JWT_SECRET=sua_chave_secreta
PORT=3001
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=usuario@gmail.com
EMAIL_PASS=senha-de-aplicativo
FRONTEND_URL=http://localhost:5173
```

Iniciar:
```bash
npm run dev
```

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

`frontend/.env`:
```
# Desenvolvimento local
VITE_API_BASE_URL=http://localhost:3001
```

Acesse: `http://localhost:5173`

### Deploy na Vercel

Configure as env vars nos respectivos projetos da Vercel:

- Backend: `DATABASE_URL`, `JWT_SECRET`,
  `FRONTEND_URL=https://amigo-lvlb.vercel.app`, `SEED_ADMIN_EMAIL`,
  `SEED_ADMIN_PASSWORD`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`.
- Frontend: `VITE_API_BASE_URL=https://amigo-sable-beta.vercel.app`.

O Vercel Blob não exige `BLOB_READ_WRITE_TOKEN` quando roda na Vercel: conecte o
store ao projeto no ambiente **Production** e a plataforma injeta
`BLOB_STORE_ID` e `VERCEL_OIDC_TOKEN`. O SDK `@vercel/blob` usa OIDC por padrão.

Após alterar env vars do frontend na Vercel, é necessário **fazer um novo deploy**
porque `VITE_*` é embutido no bundle durante o build. O backend também precisa
reiniciar/redeployar para pegar o novo `FRONTEND_URL` (CORS).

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
| GET | `/api/me` | Dados do usuário logado (do banco) |
| POST | `/api/indicados` | Adicionar indicado |
| GET | `/api/user_list_indicados` | Meus indicados |
| GET | `/api/voting` | Indicados abertos para votação + meus votos |
| POST | `/api/voting` | Registrar votos de uma categoria |
| PUT | `/api/update` | Alterar nome/email/senha (com senha atual) |

### Admin
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/admin/register` | Registrar usuário |
| POST | `/api/admin/recomendacoes` | Adicionar recomendação |
| POST | `/api/admin/vencedores` | Adicionar vencedor |
| GET | `/api/admin/all_indicados` | Todos os indicados |
| PUT | `/api/admin/indicados/:id` | Atualizar indicado/imagem |
| PUT | `/api/admin/indicados/:id/voting` | Abrir/encerrar votação do indicado |
| DELETE | `/api/admin/indicados/:id` | Remover indicado (cascade) |
| GET | `/api/admin/list_users` | Listar usuários comuns |
| DELETE | `/api/admin/deleteUsers` | Excluir usuário (cascade) |
| GET | `/api/admin/audit-logs` | Últimos 100 logs de auditoria |

### Outras
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/status` | Health check |

## Testes

```bash
# Backend (Jest) — 67 testes
cd backend && npm test

# Validar conexão com o Postgres configurado
cd backend && npm run check:db

# Frontend (Vitest) — 135 testes
cd frontend && npm test        # ou: npx vitest run (execução única)

# Lint (0 problemas) e build
cd frontend && npm run lint && npm run build
```

> Ambiente deste sandbox: a porta `5432` do Neon está bloqueada para saída. `npm run check:db` com `DATABASE_URL` apontando ao Neon funciona somente em um host com acesso à internet (como o deploy). Os testes Jest usam o Postgres local via `NODE_ENV=test`.

## Segurança

- Senhas hasheadas com bcrypt
- Autenticação via JWT (24h)
- Rate limiter por conta: 3 tentativas de login falhas → conta bloqueada até redefinir a senha
- Rate limit por IP: 300 requisições/15min em `/api` (express-rate-limit)
- Reset de senha via link com token (1h de validade), sem vazamento de existência de e-mail
- Verificação de sessão no backend (`/api/me`) — localStorage forjado é expulso
- Helmet com CSP e CORP; imagens servidas pelo Vercel Blob (outra origem)
- CDNs do frontend com Subresource Integrity (SRI)
- Upload limitado a jpeg/jpg/png/gif/webp, máximo 4 MB, armazenado no Vercel Blob
- Logs de auditoria de login, registro, reset, atualização, exclusões e votação (`INDICADO_VOTING`, `VOTE_SUBMITTED`)

## Licença

MIT
