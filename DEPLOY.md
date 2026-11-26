# Deploy forever-free

Goal: public demo that costs **$0/month** indefinitely. Prefer services with a real always-free tier (not “12 months then bill”).

## Recommended stack

| Layer | Service | Why |
|-------|---------|-----|
| API | **Azure App Service (F1 Free)** or Docker on any always-free VM | NestJS needs a long-lived process (SSE) |
| Postgres | **Neon** free project | Forever free, SSL, `DATABASE_URL` |
| Cache | `CACHE_ENABLED=false` (in-memory) **or** Upstash free | Redis is optional |
| Docs / landing | **Cloudflare Pages** | Forever free static hosting |
| CI | GitHub Actions | Free for public repos |

> **AWS note:** most “free tier” compute/RDS offers are **12 months**. Prefer Neon + Azure F1/Cloudflare for forever-free. Use AWS only for learning sandboxes, not the public portfolio demo.

---

## 1. Database (Neon)

1. Create a free project at [neon.tech](https://neon.tech)
2. Copy the connection string
3. Set:

```bash
DATABASE_URL=postgresql://USER:PASS@HOST/DB?sslmode=require
DB_SSL=true
```

Migrations run automatically on boot (`migrationsRun: true`).

---

## 2. Cache

**Simplest (recommended for F1):**

```bash
CACHE_ENABLED=false
```

**Optional Upstash Redis:**

```bash
CACHE_ENABLED=true
REDIS_URL=rediss://default:TOKEN@xxx.upstash.io:6379
```

Stay within Upstash free command quotas; the API falls back to memory if Redis dies.

---

## 3. Azure App Service (F1)

1. Create a Web App (Node 20) on the **Free F1** plan
2. Deploy via GitHub Actions / ZIP / Container (F1 has limits; Node zip is simplest)
3. Configure Application Settings from `.env.example`:

| Setting | Example |
|---------|---------|
| `DATABASE_URL` | Neon URL |
| `DB_SSL` | `true` |
| `CACHE_ENABLED` | `false` |
| `JWT_SECRET` | long random string |
| `ALLOW_REGISTER` | `false` |
| `SEED_DEMO` | `true` |
| `DEMO_EMAIL` | `demo@taskstream.dev` |
| `DEMO_PASSWORD` | strong demo password |
| `CORS_ORIGIN` | your Pages URL |
| `THROTTLE_LIMIT` | `30` |

4. Start command: `node dist/main.js` (after build) or use the Docker image if your plan allows.

**F1 caveats (be honest in the portfolio):** app may unload when idle; first request can be slow; SSE may drop on unload. Still fine for recruiter demos — call that out.

---

## 4. Cloudflare Pages (landing)

Publish a one-page site that links to:

- Live Swagger: `https://YOUR-API/api`
- Health: `https://YOUR-API/health`
- Demo login credentials
- GitHub repo

No backend on Pages — static HTML only keeps you on free forever.

---

## 5. Hardening checklist for a public demo

- [ ] `JWT_SECRET` not the default
- [ ] `ALLOW_REGISTER=false` (stop free-tier abuse)
- [ ] `SEED_DEMO=true` with known demo user
- [ ] `THROTTLE_LIMIT` lowered (e.g. 30/min)
- [ ] `CORS_ORIGIN` restricted to your Pages domain
- [ ] Never commit `.env`

---

## 6. Local Docker (parity)

```bash
cp .env.example .env
docker compose up --build -d
```

API: `http://localhost:3000`  
Swagger: `http://localhost:3000/api`  
Demo: `demo@taskstream.dev` / `demo1234`

---

## Alternative hosts (still $0-ish)

| Host | Notes |
|------|-------|
| Render free | Spins to zero — bad for SSE demos |
| Fly.io free allowance | Good if you still have allowance; watch billing |
| Oracle Always Free ARM VM | Excellent forever-free VM if you accept Oracle Cloud |
| Google e2-micro Always Free | Solid VM option outside AWS/Azure |

Whatever you pick: **Neon + optional in-memory cache** keeps the data plane free.
