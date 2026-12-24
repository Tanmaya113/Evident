import { z } from 'zod';

const DEV_JWT_SECRET = 'dev-only-secret-change-me-32-chars-min';

/** Values that ship in this repository and therefore must never sign real tokens. */
const PUBLIC_JWT_SECRETS = new Set([
  DEV_JWT_SECRET,
  'your-super-secret-jwt-key-minimum-32-characters-long-replace-this',
]);

const baseSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  OPENAI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().trim().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GOOGLE_AI_API_KEY: z.string().optional().default(''),
  GROQ_MODEL: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  OPENAI_MODEL: z.string().optional(),
  // Look up claims on Wikipedia so verdicts cite real, retrieved pages
  EVIDENCE_SEARCH_ENABLED: z.enum(['true', 'false']).default('true'),
  // Wikimedia asks automated clients to identify themselves with a contact
  EVIDENCE_USER_AGENT: z.string().optional(),
  // Permanently delete sessions older than each user's retention period
  RETENTION_PURGE_ENABLED: z.enum(['true', 'false']).default('false'),
  // Number of reverse proxies in front of the API (for per-IP rate limits)
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  // Public URL of the web app, used in share links (defaults to CORS_ORIGIN)
  WEB_APP_URL: z.string().optional(),
  STORAGE_PROVIDER: z.enum(['LOCAL', 'S3']).default('LOCAL'),
  STORAGE_LOCAL_DIR: z.string().default('./storage-data'),
  STORAGE_S3_BUCKET: z.string().optional(),
  STORAGE_S3_REGION: z.string().optional().default('us-east-1'),
  STORAGE_S3_ENDPOINT: z.string().optional(),
  STORAGE_S3_ACCESS_KEY: z.string().optional(),
  STORAGE_S3_SECRET_KEY: z.string().optional(),
  STORAGE_S3_FORCE_PATH_STYLE: z
    .enum(['true', 'false'])
    .optional()
    .default('false'),
  REDIS_HOST: z.string().optional(),
  REDIS_PORT: z.coerce.number().optional(),
  REDIS_URL: z.string().optional(),
  // Auth
  JWT_SECRET: z.string().default(DEV_JWT_SECRET),
  JWT_EXPIRES_IN: z.string().default('7d'),
  DEV_AUTH: z.enum(['true', 'false']).optional().default('false'),
  ALLOW_DEV_AUTH_IN_PROD: z.enum(['true', 'false']).optional().default('false'),
});

export const environmentSchema = baseSchema.superRefine((env, ctx) => {
  if (env.NODE_ENV !== 'production') return;
  if (env.JWT_SECRET.length < 32 || PUBLIC_JWT_SECRETS.has(env.JWT_SECRET)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['JWT_SECRET'],
      message:
        'JWT_SECRET must be a private random value of at least 32 characters in production',
    });
  }
});

export type Environment = z.infer<typeof environmentSchema>;

export function validateEnvironment(
  config: Record<string, unknown>,
): Environment {
  const result = environmentSchema.safeParse(config);
  if (!result.success) {
    console.error(
      'Invalid environment variables schema:',
      result.error.format(),
    );
    throw new Error(`Environment validation failure: ${result.error.message}`);
  }
  return result.data;
}
