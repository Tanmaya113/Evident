# Evident API

NestJS service behind the Evident web app. Setup is described in the [main README](../../README.md).

```bash
pnpm --filter @evident/api dev     # Start with reload
pnpm --filter @evident/api test    # Unit tests
```

- API docs: http://localhost:4000/api/docs
- Health: http://localhost:4000/api/health
- Settings and their defaults: [`src/common/config/env.validation.ts`](src/common/config/env.validation.ts)
