# Evident

> AI-powered evidence-based claim verification platform

Evident automatically detects factual claims from live conversations, videos, podcasts, and transcripts — verifies them using AI, presents transparent evidence, and generates structured reports.

---

## Repository Structure

```text
evident/
├── apps/
│   ├── web/                  # Next.js web client (App Router)
│   └── api/                  # NestJS Core API
├── packages/
│   ├── database/             # Prisma ORM schema, migrations, client
│   ├── shared/               # Shared domain types, enums, Zod schemas, DTOs
│   ├── ui/                   # Shared React component library
│   ├── config/               # Environment validation, feature flags
│   ├── typescript-config/    # Shared TypeScript configurations
│   └── eslint-config/        # Shared ESLint configurations
├── Docs/                     # Architecture and specification documents
├── docker-compose.yml        # Local development infrastructure
├── turbo.json                # Turborepo task graph
└── pnpm-workspace.yaml       # pnpm workspace configuration
```

---

## Technology Stack

| Layer         | Technology                       |
| ------------- | -------------------------------- |
| Web Client    | Next.js 15, React 19, Tailwind 4 |
| Core API      | NestJS 11, TypeScript            |
| Database      | PostgreSQL 17, Prisma            |
| Cache / Queue | Redis 8                          |
| Validation    | Zod                              |
| Testing       | Vitest, Playwright               |
| Build         | Turborepo, pnpm                  |

---

## Prerequisites

- **Node.js** v22 LTS
- **pnpm** v10+
- **Docker** and **Docker Compose**

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/your-org/evident.git
cd evident
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env with your local values
```

### 4. Start infrastructure

```bash
docker compose up -d
```

### 5. Run database migrations

```bash
pnpm db:generate
pnpm db:migrate
```

### 6. Start development servers

```bash
pnpm dev
```

- **Web Client**: http://localhost:3000
- **Core API**: http://localhost:4000/api
- **Swagger UI**: http://localhost:4000/api/docs

---

## Available Commands

| Command            | Description                        |
| ------------------ | ---------------------------------- |
| `pnpm dev`         | Start all apps in development mode |
| `pnpm build`       | Build all packages and apps        |
| `pnpm lint`        | Run ESLint across all packages     |
| `pnpm typecheck`   | Run TypeScript type checking       |
| `pnpm test`        | Run all unit tests                 |
| `pnpm format`      | Format all files with Prettier     |
| `pnpm db:generate` | Generate Prisma client             |
| `pnpm db:migrate`  | Run Prisma migrations              |
| `pnpm db:studio`   | Open Prisma Studio                 |

---

## Documentation

All architecture, product, and engineering documents are in the [`Docs/`](./Docs/) directory.

| Document                        | Description                          |
| ------------------------------- | ------------------------------------ |
| Engineering Handbook            | Engineering principles and standards |
| Product Requirements Document   | Product goals and user stories       |
| Software Requirements Spec      | Functional and non-functional reqs   |
| System Architecture (Views 1-4) | C4 architecture documentation        |
| Domain Model                    | Business domain concepts             |
| Database Design                 | PostgreSQL schema and data strategy  |

---

## Sprint Status

| Sprint   | Status         | Description               |
| -------- | -------------- | ------------------------- |
| Sprint 1 | ✅ Complete    | Project infrastructure    |
| Sprint 2 | 🚧 In Progress | Identity Foundation       |
| Sprint 3 | 🔜 Planned     | AI Gateway & Verification |

---

## Workspace Development Notes

### ESLint Peer Dependencies & Package Isolation

The workspace enforces strict package isolation via `.npmrc` with `shamefully-hoist=false`.

Because our shared `@evident/eslint-config` defines `eslint` as a `peerDependency`, any workspace package utilizing ESLint must explicitly list `"eslint"` in its own `package.json`'s `devDependencies`. If this is omitted, running `eslint` locally in that package will fail, as the binary will not be hoisted.

---

## License

UNLICENSED — All rights reserved.
