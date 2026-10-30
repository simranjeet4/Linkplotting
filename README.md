# Softdeviser LinkPlotting

> **Autonomous AI-Powered SEO Backlink Discovery, Metric Verification & Cold Outreach Platform**

Softdeviser LinkPlotting is an enterprise SaaS platform engineered for SEO agencies, digital marketing consultants, and growth marketing teams. It combines deep multi-engine search scraping, anti-hallucination metric verification, automated AI prospect relevancy scoring, and streamlined email outreach sequences.

---

## 📑 Table of Contents

- [Architectural Overview](#architectural-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture Diagram](#system-architecture-diagram)
- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Environment Variables Guide](#environment-variables-guide)
- [Database Migrations & Seeding](#database-migrations--seeding)
- [Running the Application](#running-the-application)
- [Background Queues & Cron Jobs](#background-queues--cron-jobs)
- [API Documentation Overview](#api-documentation-overview)
- [Security & Anti-Hallucination Safeguards](#security--anti-hallucination-safeguards)
- [Docker Deployment](#docker-deployment)
- [Production Deployment Notes](#production-deployment-notes)

---

## 🚀 Key Features

1. **Autonomous Backlink Discovery Engine**
   - High-throughput multi-query generation across search categories: *Guest Posts, Resource Pages, Business Directories, Broken Links, Unlinked Mentions, Competitor Link Gaps, and Editorial Placements*.
   - SERP extraction powered by Brave Search API and Headless Scraping with intelligent robots.txt adherence.

2. **Strict Metric Anti-Hallucination Policy**
   - SEO metrics (Domain Authority, Domain Rating, Organic Traffic, Referring Domains, Spam Score) are **strictly sourced** from verified providers (DataForSEO, Ahrefs API). If a provider metric is unavailable, it remains `null` rather than being simulated or hallucinated.
   - Comprehensive evidence logs (`OpportunityEvidence`) track exact timestamped HTML snapshots and search engine results for every opportunity.

3. **AI Relevancy & Context Analysis**
   - Automated client website crawl & topic clustering.
   - LLM-driven opportunity grading (0-100 Confidence Score) with explicit breakdown across thematic relevance, domain quality, and outreach feasibility.

4. **Automated Contact Discovery & Verification**
   - Deep on-page contact extraction (editorial emails, author bios, social handles).
   - Real-time syntax and MX record validation, spam trap detection, and opt-out suppression.

5. **Personalized Cold Outreach Engine**
   - Native integration with Google Gmail OAuth 2.0 and Resend API.
   - Dynamic tokenized email templates with Markdown preview.
   - Strict human-in-the-loop review workflow (`PENDING_APPROVAL` -> `APPROVED` -> `SCHEDULED` -> `SENT`).
   - Rate-limiting safeguards protecting sender domain reputation.

6. **Continuous Backlink Health & Index Monitoring**
   - Automated BullMQ monitoring worker that crawls acquired backlink URLs on scheduled intervals.
   - Real-time detection of: Link Dropped, Nofollow/UGC Tag injected, Anchor Text modified, or 404/500 HTTP server failure.

---

## 🛠 Technology Stack

### Backend
- **Runtime**: Node.js (v20+) with TypeScript (ES2022)
- **Framework**: Express.js with `express-async-errors`
- **Database ORM**: Prisma ORM with PostgreSQL 15
- **Task & Job Queue**: BullMQ over Redis 7 (ioredis)
- **Validation**: Zod (strict schema enforcement)
- **Security**: Helmet, Express Rate Limit, AES-256-GCM encryption for third-party credentials, SSRF prevention filter
- **AI & Scraping**: OpenAI API (gpt-4o-mini), Puppeteer-Core, Cheerio, robots-parser
- **Email Providers**: Google APIs (Gmail OAuth2), Resend SDK, Nodemailer
- **Logging**: Winston with Daily File Rotation & Morgan HTTP middleware

### Frontend
- **Framework**: React 18 (Vite, TypeScript)
- **Styling**: Tailwind CSS with custom dark mode palette (`#080B12`, `#151D2C`, `#6366F1`)
- **UI Primitives**: Radix UI (Dialog, Dropdown, Tabs, Tooltip, Switch, Select, etc.)
- **Icons**: Lucide React
- **State & Caching**: TanStack React Query v5
- **Forms**: React Hook Form with `@hookform/resolvers/zod`
- **Charts & Data Viz**: Recharts
- **Animations**: Framer Motion
- **Toasts**: Sonner & React Hot Toast

---

## 📋 Prerequisites

Before running LinkPlotting locally, ensure you have installed:
- **Node.js**: v20.x or higher (`node -v`)
- **npm**: v10.x or higher (`npm -v`)
- **Docker & Docker Compose**: For PostgreSQL and Redis services (`docker compose version`)
- **Git**

---

## ⚙️ Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/softdeviser/linkplotting.git
cd linkplotting
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the root and in `backend/`:
```bash
cp .env.example .env
cp .env.example backend/.env
```

Open `.env` and verify your settings. For local development with Docker, the default values are pre-configured:
```env
PORT=3001
FRONTEND_URL=http://localhost:5173
DATABASE_URL=postgresql://linkplotting_user:linkplotting_secret_password@localhost:5432/linkplotting_db?schema=public
REDIS_URL=redis://localhost:6379
JWT_SECRET=development-super-secret-jwt-key-min-32-chars-long-here
JWT_REFRESH_SECRET=development-super-secret-jwt-refresh-key-min-32-chars-long
ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
```

### 3. Start Database & Redis via Docker
```bash
docker compose up -d
```
Verify that `linkplotting-postgres` and `linkplotting-redis` are healthy:
```bash
docker compose ps
```

### 4. Install Dependencies
Install all workspace dependencies from the root directory:
```bash
npm install
```

---

## 🗄 Database Migrations & Seeding

### 1. Run Prisma Migrations
Generate Prisma Client and apply migrations to the PostgreSQL database:
```bash
npm run db:migrate
```

### 2. Populate Demonstration Data
Seed the database with the pre-configured Demo Agency, admin users, clients, sample opportunities, and live backlinks:
```bash
npm run db:seed
```

Demo Credentials seeded automatically:
- **Admin**: `admin@linkplotting.demo` / `Demo@123456` (Full system access)
- **SEO Manager**: `manager@linkplotting.demo` / `Demo@123456` (Campaign manager)
- **Organization**: `Demo Agency` (`slug: demo-agency`)

### 3. Launch Prisma Studio (Optional GUI)
To view and edit database tables directly in your browser:
```bash
npm run db:studio
```
Prisma Studio will open on `http://localhost:5555`.

---

## 🏃 Running the Application

### Concurrent Development (Frontend + Backend)
Run both frontend and backend concurrently from the root directory:
```bash
npm run dev
```

- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:3001](http://localhost:3001)
- **Health Check**: [http://localhost:3001/health](http://localhost:3001/health)

### Running Services Separately
If you prefer running frontend and backend in separate terminal tabs:
```bash
# Tab 1: Backend API & Workers
npm run dev:backend

# Tab 2: Frontend Vite Dev Server
npm run dev:frontend
```

---

## 🔄 Background Queues & Workers

LinkPlotting uses BullMQ and Redis to handle asynchronous, long-running SEO jobs:

| Queue Name | Purpose | Concurrency |
| :--- | :--- | :--- |
| `discovery` | Executes search engine queries, extracts SERP links, runs AI grading | 5 workers |
| `monitoring` | Crawls acquired backlink pages, checks `a[href]`, `rel="nofollow"`, HTTP code | 10 workers |
| `report` | Asynchronously compiles and exports PDF / CSV analytical reports | 2 workers |
| `email` | Delivers queued outreach sequences with rate-limit delays | 3 workers |

---

## 🔒 Security & Anti-Hallucination Safeguards

1. **Server-Side Request Forgery (SSRF) Prevention**
   - The crawler validator explicitly blocks requests targeting loopback addresses (`127.0.0.1`, `::1`), private RFC1918 subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), link-local metadata addresses (`169.254.169.254`), and internal `.local` / `.internal` domains.

2. **AES-256-GCM Credential Encryption**
   - Client and agency credentials (OpenAI keys, Brave Search tokens, DataForSEO logins, Gmail OAuth refresh tokens) are encrypted at rest using AES-256-GCM with unique initialization vectors (IV) and authentication tags.

3. **Strict Zero-Hallucination Policy**
   - SEO Authority metrics (DR, DA, Traffic) are never fabricated or guessed by LLMs. They are strictly marked `null` until fetched from an authenticated metrics provider API.

4. **Human-in-the-Loop Outreach**
   - All AI-generated outreach drafts are initially marked as `DRAFT` or `PENDING_APPROVAL`. Emails cannot be dispatched without explicit authorized manager approval.

---

## 🐳 Docker Deployment

To run the entire application stack (Frontend, Backend, PostgreSQL, Redis, pgAdmin) using Docker Compose:

```bash
docker compose -f docker-compose.yml up -d
```

To stop all containers and preserve database volumes:
```bash
docker compose down
```

To clean up containers and wipe all persistent volumes:
```bash
docker compose down -v
```

---

## 📦 Production Deployment Notes

1. **Reverse Proxy & SSL**: Deploy behind Nginx, Cloudflare, or AWS ALB with TLS 1.3 encryption.
2. **Database Connection Pooling**: For high concurrency, configure PgBouncer in front of PostgreSQL.
3. **Environment Security**: Ensure `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ENCRYPTION_KEY` are randomized 32+ character secrets generated via `openssl rand -hex 32`.
4. **Redis Persistence**: Enable AOF (`appendonly yes`) in Redis to protect queued BullMQ jobs across restarts.

---

## 📄 License

Proprietary & Confidential. Copyright © 2026 Softdeviser. All Rights Reserved.
