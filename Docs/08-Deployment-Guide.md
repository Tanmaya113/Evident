# Deployment Guide — Evident v1.0

This guide outlines the production deployment architecture, configuration matrix, and containerization setup for **Evident**.

---

## 1. System Requirements & Architecture

- **Node.js**: v20+
- **Database**: PostgreSQL v15+ (Prisma ORM)
- **Container Runtime**: Docker / Kubernetes
- **Queue Layer**: In-Memory (Zero Dependency Default) or Redis (BullMQ Production Option)
- **AI Providers**: OpenAI API (`gpt-4o-mini`, `whisper-1`) with mock fallback when key is omitted.

---

## 2. Environment Variable Matrix

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `production` | Environment mode (`development`, `test`, `production`) |
| `PORT` | Yes | `4000` | HTTP port for NestJS API |
| `DATABASE_URL` | Yes | - | PostgreSQL connection string |
| `OPENAI_API_KEY` | Optional | `""` | OpenAI API key for Claim Detection, Verification & Whisper STT. When omitted, automatic MockProvider is activated. |
| `CORS_ORIGIN` | Yes | `http://localhost:3000` | Allowed CORS origins for web client |
| `STORAGE_PROVIDER` | Yes | `LOCAL` | Storage provider (`LOCAL` or `S3`) |
| `STORAGE_LOCAL_DIR` | No | `./storage-data` | Local directory for media storage |
| `REDIS_HOST` | Optional | - | Redis host for BullMQ production queue. When omitted, InMemoryQueue is activated. |
| `REDIS_PORT` | Optional | `6379` | Redis port |

---

## 3. Health & Readiness Monitoring

Evident exposes automated liveness and readiness endpoints for load balancers and container orchestrators:

- **Liveness Probe**: `GET /api/v1/health`
  - Returns `200 OK` with process uptime and status.
- **Readiness Probe**: `GET /api/v1/health/readiness`
  - Returns `200 OK` with database ping status and job queue engine status.

---

## 4. Docker Deployment

### Building API Docker Container
```bash
docker build -t evident-api:v1.0 -f apps/api/Dockerfile .
```

### Running Container with Docker Compose
```yaml
version: '3.8'
services:
  database:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: evident
      POSTGRES_USER: evident
      POSTGRES_PASSWORD: secretpassword
    ports:
      - "5432:5432"

  api:
    image: evident-api:v1.0
    environment:
      NODE_ENV: production
      PORT: 4000
      DATABASE_URL: postgresql://evident:secretpassword@database:5432/evident?schema=public
      OPENAI_API_KEY: ${OPENAI_API_KEY}
    ports:
      - "4000:4000"
    depends_on:
      - database
```
