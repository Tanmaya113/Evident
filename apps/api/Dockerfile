# ─── Stage 1: Base ────────────────────────────────────────────────────────────
FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.0.0 --activate
WORKDIR /app

# ─── Stage 2: Dependencies ────────────────────────────────────────────────────
FROM base AS deps
# Copy workspace manifests first for layer caching
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml* .npmrc* ./
COPY apps/api/package.json ./apps/api/
COPY packages/config/package.json ./packages/config/
COPY packages/shared/package.json ./packages/shared/
COPY packages/database/package.json ./packages/database/
COPY packages/typescript-config/package.json ./packages/typescript-config/
COPY packages/eslint-config/package.json ./packages/eslint-config/

RUN pnpm install --frozen-lockfile

# ─── Stage 3: Build ───────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build shared packages first (dependency order)
RUN pnpm --filter @evident/config build
RUN pnpm --filter @evident/shared build

# Generate Prisma client
RUN pnpm --filter @evident/database db:generate
RUN pnpm --filter @evident/database build

# Build the API
RUN pnpm --filter @evident/api build

# Prune to production dependencies only (keeps workspace package outputs)
RUN pnpm --filter @evident/api... --prod deploy /pruned

# ─── Stage 4: Runner ──────────────────────────────────────────────────────────
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nestjs

# Deployed prod-only workspace: api dist + workspace package dist + node_modules
COPY --from=builder --chown=nestjs:nodejs /pruned/node_modules ./node_modules
COPY --from=builder --chown=nestjs:nodejs /pruned/apps/api/dist ./apps/api/dist
COPY --from=builder --chown=nestjs:nodejs /pruned/packages/database/dist ./packages/database/dist
COPY --from=builder --chown=nestjs:nodejs /pruned/packages/shared/dist ./packages/shared/dist
COPY --from=builder --chown=nestjs:nodejs /pruned/packages/config/dist ./packages/config/dist

# Prisma client + schema (query engine binary resolves from generated client)
COPY --from=builder --chown=nestjs:nodejs /app/packages/database/prisma ./packages/database/prisma
COPY --from=builder --chown=nestjs:nodejs /app/packages/database/package.json ./packages/database/package.json
COPY --from=builder --chown=nestjs:nodejs /app/packages/database/src ./packages/database/src

USER nestjs

EXPOSE 4000
ENV PORT=4000

# Liveness probe against the health endpoint (no auth required)
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

WORKDIR /app/apps/api
CMD ["node", "dist/main.js"]
