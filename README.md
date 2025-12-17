# 🗳️ API de Enquetes

API REST para gerenciamento de enquetes desenvolvida com Node.js, Express, Prisma e seguindo os princípios de Clean Architecture e DDD.

## 📋 Índice

- [Requisitos](#-requisitos)
- [Instalação](#-instalação)
- [Configuração](#-configuração)
- [Executando o Projeto](#-executando-o-projeto)
- [Estrutura do Projeto](#-estrutura-do-projeto)
- [Endpoints da API](#-endpoints-da-api)
- [Testando a Notificação por Email](#-testando-a-notificação-por-email)
- [Exemplos de Uso](#-exemplos-de-uso)

## 🔧 Requisitos

- Node.js 18+
- npm

## 📥 Instalação

```bash
# Clonar o repositório (se aplicável)
cd trabweb2

# Instalar dependências
npm install

# Gerar cliente Prisma
npm run prisma:generate

# Executar migrations do banco de dados
npm run migrate
```

## ⚙️ Configuração

1. Copie o arquivo `.env.example` para `.env`:
```bash
cp .env.example .env
```

2. Configure as variáveis de ambiente:
```env
# Configurações do servidor
PORT=3000

# Configurações do JWT
JWT_SECRET=sua-chave-secreta-muito-segura-aqui
JWT_EXPIRES_IN=24h

# Configurações do SMTP para emails (opcional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha-de-app
SMTP_FROM="Sistema de Enquetes" <seu-email@gmail.com>
```

## 🚀 Executando o Projeto

```bash
# Modo desenvolvimento (com hot reload)
npm run dev

# Modo produção
npm start
```

O servidor iniciará em `http://localhost:3000`

## 📁 Estrutura do Projeto

```
src/
├── app.js                    # Ponto de entrada da aplicação
├── auth/                     # Módulo de autenticação
│   └── auth-routes.js
├── db/                       # Conexão com banco de dados
│   └── db-connection.js
├── jwt/                      # Utilitários JWT
│   ├── jwt-decode.js
│   └── jwt-encode.js
├── me/                       # Rotas do usuário autenticado
│   └── me-routes.js
├── middleware/               # Middlewares
│   └── auth-middleware.js
├── polls/                    # Módulo de enquetes (domínio principal)
│   ├── poll.js              # Entidade Poll
│   ├── vote.js              # Entidade Vote
│   ├── polls-repository.js  # Repositório de enquetes
│   ├── votes-repository.js  # Repositório de votos
│   ├── polls-service.js     # Serviços/Use Cases
│   ├── polls-controller.js  # Controller HTTP
│   └── polls-routes.js      # Rotas
├── services/                 # Serviços externos
│   └── email-service.js
└── users/                    # Módulo de usuários
    ├── user.js              # Entidade User
    ├── users-repository.js
    ├── users-services.js
    ├── users-controller.js
    ├── users-routes.js
    └── auth-controller.js
```

## 📡 Endpoints da API

### Autenticação

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/auth/register` | Registro de usuário |
| POST | `/auth/login` | Login |

### Enquetes

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/polls` | Listar enquetes (com filtros) |
| POST | `/polls` | Criar enquete |
| GET | `/polls/:pollId` | Buscar enquete por ID |
| POST | `/polls/:pollId/close` | Encerrar enquete |
| PATCH | `/polls/:pollId/extend` | Estender enquete |
| POST | `/polls/:pollId/votes` | Votar em uma opção |
| GET | `/polls/:pollId/results` | Ver resultados parciais |

### Usuário Autenticado

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/me/profile` | Perfil do usuário |
| GET | `/me/polls/created` | Enquetes criadas |
| GET | `/me/polls/voted` | Enquetes votadas |

### Parâmetros de Filtro (GET /polls)

- `category` - Filtrar por categoria
- `status` - Filtrar por status (OPEN, CLOSED)
- `minVotes` - Mínimo de votos
- `maxVotes` - Máximo de votos
- `createdFrom` - Criadas a partir de (data)
- `createdTo` - Criadas até (data)
- `page` - Página (padrão: 1)
- `limit` - Itens por página (padrão: 10)

## 📧 Testando a Notificação por Email

### Opção 1: Usando Ethereal (Desenvolvimento)

Se as variáveis SMTP não estiverem configuradas, o sistema usa automaticamente o [Ethereal](https://ethereal.email/), um serviço de email fictício para testes.

1. Inicie o servidor
2. Crie uma enquete e encerre-a
3. Observe no console as credenciais do Ethereal e o link de preview
4. Acesse o link para visualizar o email enviado

### Opção 2: Configurando Gmail

1. Ative a verificação em duas etapas na sua conta Google
2. Gere uma "Senha de app" em: https://myaccount.google.com/apppasswords
3. Configure o `.env`:
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha-de-app-gerada
```

### Opção 3: Usando Mailtrap

1. Crie uma conta em https://mailtrap.io
2. Obtenha as credenciais SMTP
3. Configure o `.env` com os dados do Mailtrap

## 📝 Exemplos de Uso

### 1. Registrar Usuário

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "João Silva",
    "email": "joao@email.com",
    "password": "senha123"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@email.com",
    "password": "senha123"
  }'
```

Resposta:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1...",
  "user": {
    "id": "uuid",
    "name": "João Silva",
    "email": "joao@email.com"
  }
}
```

### 3. Criar Enquete

```bash
curl -X POST http://localhost:3000/polls \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "title": "Qual sua linguagem favorita?",
    "description": "Enquete sobre linguagens de programação",
    "visibility": "PUBLIC",
    "endAt": "2025-12-31T23:59:59Z",
    "categories": ["programming", "tech"],
    "options": [
      { "text": "JavaScript" },
      { "text": "Python" },
      { "text": "Java" }
    ]
  }'
```

### 4. Votar

```bash
curl -X POST http://localhost:3000/polls/POLL_ID/votes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer SEU_TOKEN" \
  -d '{
    "optionId": "OPTION_UUID"
  }'
```

### 5. Ver Resultados

```bash
curl -X GET http://localhost:3000/polls/POLL_ID/results \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 6. Listar Enquetes com Filtros

```bash
curl -X GET "http://localhost:3000/polls?category=tech&status=OPEN&page=1&limit=10" \
  -H "Authorization: Bearer SEU_TOKEN"
```

### 7. Encerrar Enquete

```bash
curl -X POST http://localhost:3000/polls/POLL_ID/close \
  -H "Authorization: Bearer SEU_TOKEN"
```

## 🗃️ Comandos do Banco de Dados

```bash
# Executar migrations
npm run migrate

# Resetar banco de dados
npm run migrate:reset

# Visualizar dados (Prisma Studio)
npm run prisma:studio
```

## 🧪 Testes

```bash
npm test
```

## 📄 Licença

ISC

scripts
    "test": "jest@29.7.0"