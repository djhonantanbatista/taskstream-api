# TaskStream API

> **[Read in English](README.md)**

API colaborativa de tarefas com **stream de eventos em tempo real (SSE)**, **projetos multi-usuário**, **JWT**, cache Redis (opcional) e **audit log** automático — pensada para rodar em **free tier forever** e brilhar no portfólio.

Não é só um CRUD de todos: o diferencial é o **stream** (SSE + auditoria) com padrões de produção.

---

## Índice

- [Por que TaskStream](#por-que-taskstream)
- [Funcionalidades](#funcionalidades)
- [Stack](#stack)
- [Arquitetura](#arquitetura)
- [Como começar](#como-começar)
- [Conta demo](#conta-demo)
- [Endpoints](#endpoints)
- [Deploy free forever](#deploy-free-forever)
- [Roadmap](#roadmap)
- [Licença](#licença)

---

## Por que TaskStream

| Problema comum | Como o TaskStream responde |
|----------------|----------------------------|
| Todo API genérica | Projetos + ownership + prioridades |
| Sem tempo real | SSE (`GET /tasks/events`) |
| Sem rastreio | Audit log automático via TypeORM subscriber |
| Deploy caro | Neon + cache in-memory + Azure F1 / Docker |
| Difícil de demonstrar | Seed `demo@taskstream.dev` + Swagger |

Detalhes de produto e próximos passos: [ROADMAP.md](./ROADMAP.md).

---

## Funcionalidades

- **Auth JWT** — register/login, `GET /auth/me`, registro pode ser desligado em produção
- **Projects** — workspaces por usuário
- **Tasks** — CRUD com prioridade, filtros, busca e paginação
- **SSE** — `task_created` / `task_updated` / `task_deleted`
- **Cache** — Redis ou fallback in-memory (`CACHE_ENABLED=false`)
- **Audit logs** — escrita automática + `GET /audit-logs`
- **Health** — `/health` e `/health/live`
- **Hardening** — Helmet, CORS, rate limit, ValidationPipe
- **Swagger** — `/api`
- **Docker** multi-stage + Compose
- **CI** — GitHub Actions

---

## Stack

| Camada | Tecnologia |
|--------|------------|
| Runtime | Node.js ≥ 20 |
| Framework | NestJS 11 |
| DB | PostgreSQL 17 (Neon-ready via `DATABASE_URL`) |
| ORM | TypeORM 0.3 + migrations |
| Cache | Redis 7 **ou** memória |
| Auth | JWT (passport) |
| Docs | Swagger / OpenAPI 3 |

---

## Arquitetura

```mermaid
flowchart LR
    Client(["Cliente HTTP / SSE"])

    subgraph TaskStream
      API["NestJS API"]
      Auth["JWT Auth"]
      Proj["Projects"]
      Tasks["Tasks"]
      SSE["Events SSE"]
      Audit["Audit Subscriber"]
      Cache["Redis ou Memory"]
    end

    PG[("PostgreSQL / Neon")]

    Client --> Auth
    Client --> Proj
    Client --> Tasks
    Client --> SSE
    Auth --> PG
    Proj --> PG
    Tasks --> PG
    Tasks --> Cache
    Tasks --> SSE
    Audit --> PG
```

---

## Como começar

### Pré-requisitos

- Docker + Compose **ou** Node ≥ 20 + Postgres 17 (+ Redis opcional)

```bash
cp .env.example .env
docker compose up --build -d
```

- API: http://localhost:3000  
- Swagger: http://localhost:3000/api  
- Health: http://localhost:3000/health

### Local sem Docker (app)

```bash
npm install
# Ajuste DB_HOST=localhost (e CACHE_ENABLED=false se não tiver Redis)
npm run build
npm run migration:run
npm run start:dev
```

---

## Conta demo

Com `SEED_DEMO=true` (padrão), no boot:

| Campo | Valor |
|-------|-------|
| Email | `demo@taskstream.dev` |
| Senha | `demo1234` |

```bash
# Login
curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@taskstream.dev","password":"demo1234"}'
```

Use o `accessToken` como `Authorization: Bearer <token>`.

Em demos públicas: `ALLOW_REGISTER=false` e troque `DEMO_PASSWORD`.

---

## Endpoints

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/health` | público | readiness (DB) |
| `GET` | `/health/live` | público | liveness |
| `POST` | `/auth/register` | público* | criar usuário |
| `POST` | `/auth/login` | público | JWT |
| `GET` | `/auth/me` | JWT | perfil |
| `CRUD` | `/projects` | JWT | workspaces |
| `CRUD` | `/tasks` | JWT | tarefas (filtros/paginação no GET) |
| `GET` | `/tasks/events` | público | SSE |
| `GET` | `/audit-logs` | JWT | histórico |

\*Pode ser bloqueado com `ALLOW_REGISTER=false`.

### Exemplo rápido

```bash
TOKEN=... # do login

curl -X POST http://localhost:3000/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"name":"Meu Board","description":"Portfolio"}'

curl "http://localhost:3000/tasks?status=pending&limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

Status: `pending` | `in_progress` | `done`  
Prioridade: `low` | `medium` | `high`

---

## Deploy free forever

Receita completa: **[DEPLOY.md](./DEPLOY.md)**

Resumo: **Neon** (Postgres) + `CACHE_ENABLED=false` + **Azure App Service F1** (ou VM always-free) + landing no **Cloudflare Pages**.

Evite RDS/EC2 “free tier” de 12 meses para o demo público do portfólio.

---

## Testes

```bash
npm run test
npm run test:cov
```

---

## Roadmap

Ver [ROADMAP.md](./ROADMAP.md) — membros de projeto, canais SSE autenticados, webhooks, UI estática no Cloudflare Pages, etc.

---

## Licença

[MIT](LICENSE) — Copyright 2026 Djhonantan Parreira
