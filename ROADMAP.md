# TaskStream — Roadmap & Product Direction

## Positioning

TaskStream is **not** another generic todo CRUD.

It is a **collaborative task stream**: projects as workspaces, JWT-scoped ownership, real-time SSE events, automatic audit trail, and a cache layer that degrades gracefully — designed to run forever on free cloud tiers and shine on a portfolio.

**One-liner for recruiters:**  
*NestJS API that shows production patterns (auth, multi-tenant projects, SSE, cache, audit, health, rate limits) deployable at $0/month.*

---

## Forever-free constraint (non-negotiable)

| Need | Free forever choice | Avoid |
|------|---------------------|--------|
| Postgres | **Neon** free (or Supabase free) | AWS RDS (12-month trap) |
| Cache | In-memory (`CACHE_ENABLED=false`) or **Upstash** free | ElastiCache / paid Redis |
| Compute | **Azure App Service F1** or small always-free VM | Managed Nest that bills after trial |
| Edge / docs | **Cloudflare Pages** + DNS | Paid CDN |
| CI | **GitHub Actions** | Paid runners |

See [DEPLOY.md](./DEPLOY.md) for the concrete recipe.

---

## Shipped in v2

- [x] JWT auth + optional public registration gate
- [x] Projects (user-owned workspaces)
- [x] Tasks with priority, filters, search, pagination
- [x] SSE real-time events
- [x] Audit log write + read API
- [x] Redis optional / in-memory fallback
- [x] `DATABASE_URL` + SSL (Neon-ready)
- [x] Health probes, Helmet, CORS, rate limiting
- [x] Demo seed account
- [x] GitHub Actions CI

---

## Next (high value, still free)

### v2.1 — Portfolio polish
- [ ] Tiny public landing on Cloudflare Pages (link Swagger + demo credentials)
- [ ] OpenAPI export committed for Postman/Insomnia
- [ ] E2E tests against docker compose
- [ ] Structured logging (pino) without paid APM

### v2.2 — Collaboration depth
- [ ] Project members / roles (`owner`, `editor`, `viewer`)
- [ ] Task comments + activity feed (reuse audit + SSE)
- [ ] Labels / tags
- [ ] Due dates + simple “overdue” filter

### v2.3 — Stream as a product
- [ ] Per-project SSE channels (auth on stream)
- [ ] Webhook outbox for `task_*` events (HTTP callbacks)
- [ ] Idempotency keys on create
- [ ] Soft delete + restore

### Later (only if still free)
- [ ] Lightweight web UI (Cloudflare Pages + API)
- [ ] Export project as JSON/CSV
- [ ] Read replicas / CQRS — only if it teaches something new for the portfolio

---

## Explicitly out of scope (keeps $0)

- Managed auth SaaS (Auth0, Clerk) — Cognito free MAU is optional later, not required
- Elasticsearch / paid search
- Kafka / paid queues — stick to Postgres + SSE
- Multi-region active-active
- Mobile apps

---

## Portfolio narrative

1. **Problem:** most “todo APIs” stop at CRUD.
2. **Approach:** stream of changes (SSE) + durable audit + tenant isolation.
3. **Ops story:** runs on Neon + optional Upstash + Azure F1 / Docker, with cache fallback so Redis is never a hard dependency.
4. **Proof:** public Swagger, demo login, CI green, health endpoint.
