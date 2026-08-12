# Mini ERP + CRM Operations Portal

A small ERP/CRM system for a wholesale/distribution company — customers, products/inventory,
and sales challans — built for internal teams (Admin, Sales, Warehouse, Accounts).

## Tech Stack

| Layer      | Tech |
|------------|------|
| Backend    | Node.js, TypeScript, Express.js, Prisma ORM, PostgreSQL, JWT auth |
| Frontend   | React 18, TypeScript, Vite, React Router, Axios |
| Deployment | Docker + docker-compose (local), Render/Railway/Vercel-friendly (cloud) |

## Architecture (short explanation)

- **backend/** — a REST API built with Express + TypeScript. Prisma is the ORM and owns the
  PostgreSQL schema/migrations. Routes are grouped by module (`auth`, `customers`, `products`,
  `challans`), each with its own `*.routes.ts` (validation + RBAC) and `*.controller.ts`
  (business logic). A single `errorHandler` middleware turns thrown errors (including Prisma
  errors) into consistent JSON responses with proper HTTP status codes.
- **frontend/** — a React SPA (Vite) with a small `AuthContext` holding the JWT + user in
  `localStorage`, an Axios client that attaches the token automatically, and one page per
  screen (list/detail/form) per module, all behind a `ProtectedRoute`.
- **Database** — normalized relational schema: `users`, `customers`, `follow_up_notes`,
  `products`, `stock_movements`, `sales_challans`, `challan_items`. Every stock change (initial
  stock, manual adjustment, challan confirm, challan cancel-reversal) is written to
  `stock_movements`, so there's always an audit trail. `challan_items` stores a **snapshot** of
  product name/SKU/price at the time of the challan (not just a foreign key), per the spec.
- **Business logic highlights**:
  - Challan numbers auto-generate as `CH-<year>-0001`, sequential per year.
  - Challans are created as `DRAFT`; stock is untouched until `POST /challans/:id/confirm`.
  - Confirming a challan is a single DB transaction: it re-checks stock per line item, refuses
    (400) if any item would go negative, deducts stock, and logs an `OUT` movement per item.
  - Cancelling a `CONFIRMED` challan restores stock (logs an `IN` reversal movement); cancelling
    a `DRAFT` challan just marks it cancelled.

## Roles

`ADMIN`, `SALES`, `WAREHOUSE`, `ACCOUNTS` — enforced both in the JWT payload and per-route via
an `authorize(...)` middleware. Example: only `ADMIN`/`SALES` can create/edit customers; only
`ADMIN`/`WAREHOUSE` can create products or adjust stock; only `ADMIN`/`SALES` can create/confirm
challans (Warehouse can also confirm, since they're the ones fulfilling it).

---

## 1. Running Locally with Docker (recommended, one command)

**Prerequisite:** Docker + Docker Compose installed.

```bash
git clone <your-repo-url>
cd erp-crm
docker compose up --build
```

This starts three containers:
- `db` — PostgreSQL 16 on port `5432`
- `backend` — Express API on `http://localhost:4000` (runs `prisma migrate deploy` automatically on start)
- `frontend` — built React app served by nginx on `http://localhost:5173`

**Seed test users/data** (run once, after containers are up):

```bash
docker compose exec backend npm run prisma:seed
```

Then open `http://localhost:5173` and log in (see [Test Credentials](#test-credentials) below).

---

## 2. Running Locally without Docker (manual setup)

### Backend

```bash
cd backend
cp .env.example .env
# edit .env if your local Postgres has different credentials
npm install
npx prisma migrate dev      # creates the DB schema
npm run prisma:seed         # inserts test users, sample customer/products
npm run dev                 # starts on http://localhost:4000
```

You need a local PostgreSQL running and reachable at the `DATABASE_URL` in `.env`. Easiest way:

```bash
docker run --name erp-local-db -e POSTGRES_USER=erp_user -e POSTGRES_PASSWORD=erp_password \
  -e POSTGRES_DB=erp_crm -p 5432:5432 -d postgres:16-alpine
```

### Frontend

```bash
cd frontend
cp .env.example .env
# VITE_API_BASE_URL should point to the backend, e.g. http://localhost:4000
npm install
npm run dev                 # starts on http://localhost:5173
```

---

## Environment Variables

### backend/.env
| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the API listens on | `4000` |
| `NODE_ENV` | `development` or `production` | `development` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://erp_user:erp_password@localhost:5432/erp_crm?schema=public` |
| `JWT_SECRET` | Secret used to sign JWTs — **change in production** | long random string |
| `JWT_EXPIRES_IN` | Token lifetime | `8h` |

### frontend/.env
| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL of the backend API | `http://localhost:4000` |

> Vite bakes `VITE_*` variables in at **build time**. If you change `VITE_API_BASE_URL` for a
> deployed frontend, you must rebuild (redeploy) the frontend — it can't be changed at runtime
> without extra tooling.

---

## Test Credentials

All seeded users share the password: **`Password@123`**

| Role | Email |
|---|---|
| Admin | `admin@erp.test` |
| Sales | `sales@erp.test` |
| Warehouse | `warehouse@erp.test` |
| Accounts | `accounts@erp.test` |

---

## API Overview

Base URL (local): `http://localhost:4000`

| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/login` | Returns JWT + user |
| GET | `/auth/me` | Current user (auth required) |
| GET/POST | `/customers` | List (paginated, search, filter) / Create |
| GET/PUT/DELETE | `/customers/:id` | Detail / Update / Delete |
| POST | `/customers/:id/follow-up` | Add follow-up note |
| GET/POST | `/products` | List (paginated, search, low-stock filter) / Create |
| GET/PUT | `/products/:id` | Detail (incl. movement log) / Update |
| POST | `/products/:id/stock` | Adjust stock, logs movement |
| GET/POST | `/challans` | List (paginated, status/customer filter) / Create draft |
| GET/PUT | `/challans/:id` | Detail / Update draft items |
| POST | `/challans/:id/confirm` | Confirms, reduces stock, blocks if insufficient |
| POST | `/challans/:id/cancel` | Cancels, restores stock if was confirmed |
| GET | `/health` | Health check |

Full request/response examples: import **`postman_collection.json`** (in the repo root) into
Postman. It includes a `token` collection variable — paste in the token from the login response
and every other request will use it automatically.

---

## Deploying (free-tier friendly, no AWS required)

Recommended combo: **Neon** (Postgres) + **Render** (backend) + **Vercel** (frontend).

### Database — Neon (or Supabase / Render Postgres)
1. Create a free Postgres project, copy the connection string.
2. That's your `DATABASE_URL`.

### Backend — Render (or Railway / Fly.io)
1. New Web Service → connect your GitHub repo → root directory `backend`.
2. Build command: `npm install && npm run build`
3. Start command: `npx prisma migrate deploy && npm start`
4. Add env vars: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (set this to your
   deployed frontend URL once you have it), `PORT` (Render sets this automatically, but Express
   already reads `process.env.PORT`).
5. After first deploy, run the seed once via Render's shell: `npm run prisma:seed`.

### Frontend — Vercel (or Netlify / Render Static Site)
1. New Project → import repo → root directory `frontend`.
2. Framework preset: Vite.
3. Build command: `npm run build`, output directory: `dist`.
4. Env var: `VITE_API_BASE_URL` = your deployed backend URL (e.g. `https://your-api.onrender.com`).
5. Redeploy the backend once with `CORS_ORIGIN` updated to your final Vercel URL.

### AWS (bonus, optional)
The same containers in `docker-compose.yml` can be pushed to ECR and run on an EC2 instance or
ECS, with RDS Postgres as the database — the app itself needs no code changes, only environment
variables (`DATABASE_URL`, `CORS_ORIGIN`, `VITE_API_BASE_URL`) pointed at the AWS resources.

---

## GitHub Setup

```bash
git init
git add .
git commit -m "Initial commit: ERP+CRM backend, frontend, docker, docs"
git branch -M main
git remote add origin <your-empty-github-repo-url>
git push -u origin main
```

Suggested commit history as you work on top of this base (for "proper commits"):
1. `feat: backend auth + roles`
2. `feat: customer CRM module`
3. `feat: product & inventory module`
4. `feat: sales challan module + stock logic`
5. `feat: frontend UI`
6. `chore: docker + docker-compose`
7. `docs: README + postman collection`

---

## Assumptions Made

- MySQL vs PostgreSQL: PostgreSQL was chosen (both were allowed by the spec).
- Express (not NestJS) was chosen for simplicity given the 48-hour scope.
- "GST number, optional" — stored as a plain string, no format/checksum validation.
- Roles are fixed (`ADMIN`, `SALES`, `WAREHOUSE`, `ACCOUNTS`); there's no self-service signup —
  users are provisioned via the seed script or directly in the DB, since the case study only
  asked for login, not user management.
- Sales Challan quantities are integers (no fractional/decimal units).
- Deleting a customer is a hard delete (cascades to their follow-up notes); products cannot be
  deleted (only deactivated via `isActive`) since they may be referenced by historical challans.
- Currency is displayed as ₹ (INR) in the UI; it's just a display label, no currency-conversion
  logic exists.

## Known Limitations / Not Implemented

- No automated test suite (unit/integration tests) included — out of scope for the time budget.
- No invoice PDF export, no S3 image upload, no GitHub Actions pipeline (all listed as bonus in
  the spec).
- No password-reset / user-management UI — users are seeded directly.
- Sales challan items can't be partially fulfilled (it's all-or-nothing at confirm time).
- No refresh-token rotation — JWT simply expires after `JWT_EXPIRES_IN` and the user re-logs in.
