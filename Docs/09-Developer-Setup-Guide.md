# Developer Setup Guide — Evident v1.0

Follow this guide to set up the **Evident** monorepo for local development and testing.

---

## 1. Prerequisites

- **Node.js**: v20+
- **pnpm**: v9+ (`npm install -g pnpm`)
- **PostgreSQL**: Local database server or Docker PostgreSQL instance

---

## 2. Quickstart Setup

1. **Clone Repository**:
   ```bash
   git clone https://github.com/Tanmaya113/Evident_demo.git
   cd Evident_demo
   ```

2. **Install Dependencies**:
   ```bash
   pnpm install
   ```

3. **Configure Environment Variables**:
   Copy `.env.example` to `.env`:
   ```bash
   DATABASE_URL="postgresql://evident:secretpassword@localhost:5432/evident?schema=public"
   PORT=4000
   CORS_ORIGIN="http://localhost:3000"
   # OPENAI_API_KEY="" (Leave empty for zero-config offline mock mode)
   ```

4. **Initialize Database**:
   ```bash
   pnpm --filter @evident/database build
   ```

5. **Start Development Servers**:
   ```bash
   pnpm dev
   ```
   - Web App: `http://localhost:3000`
   - API Server: `http://localhost:4000/api/v1`
   - Swagger OpenAPI Docs: `http://localhost:4000/api/docs`

---

## 3. Running Automated Tests

```bash
# Run unit & integration tests across API
pnpm --filter @evident/api test

# Run monorepo linting
pnpm lint

# Run full monorepo build verification
pnpm build
```
