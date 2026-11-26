# TaskStream API

> **[Leia em Português](README.pt-BR.md)**

Collaborative task API with **real-time SSE**, **multi-user projects**, **JWT auth**, optional Redis cache, and automatic **audit logging** — built to run on **forever-free** cloud tiers and look sharp in a portfolio.

Not just another todo CRUD: the product is the **stream** (live events + durable audit) with production NestJS patterns.

---

## Why TaskStream

| Common portfolio gap | TaskStream answer |
|----------------------|-------------------|
| Generic todo CRUD | Projects + ownership + priorities |
| No realtime | SSE at `GET /tasks/events` |
| No traceability | Automatic audit via TypeORM subscriber |
| Expensive to host | Neon + in-memory cache + Azure F1 / Docker |
| Hard to demo | Seeded `demo@taskstream.dev` + Swagger |

Product direction: [ROADMAP.md](./ROADMAP.md) · Forever-free deploy: [DEPLOY.md](./DEPLOY.md)

---

## Features

- JWT auth (register can be disabled for public demos)
- User-owned projects
- Tasks with priority, filters, search, pagination
- Real-time SSE events
- Redis **or** in-memory cache fallback
- Audit log write + read API
- Health probes, Helmet, CORS, throttling
- Swagger at `/api`, Docker + Compose, GitHub Actions CI

---

## Quick start

```bash
cp .env.example .env
docker compose up --build -d
```

- API: http://localhost:3000  
- Swagger: http://localhost:3000/api  
- Demo: `demo@taskstream.dev` / `demo1234`

```bash
curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"demo@taskstream.dev","password":"demo1234"}'
```

---

## Stack

NestJS 11 · TypeScript 5 · PostgreSQL 17 (Neon-ready) · TypeORM · Redis optional · JWT · Swagger · Jest · Docker

---

## Forever-free deploy (summary)

| Layer | Choice |
|-------|--------|
| Postgres | **Neon** free (`DATABASE_URL` + `DB_SSL=true`) |
| Cache | `CACHE_ENABLED=false` or Upstash free |
| API host | **Azure App Service F1** or always-free VM |
| Landing | **Cloudflare Pages** |
| CI | GitHub Actions |

Full guide: [DEPLOY.md](./DEPLOY.md)

---

## License

[MIT](LICENSE) — Copyright 2026 Djhonantan Parreira
