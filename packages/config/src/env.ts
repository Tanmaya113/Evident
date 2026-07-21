import { z } from 'zod';

/**
 * Schema for environment variables shared across all services.
 * Each service extends this with service-specific variables.
 */
const baseEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

/**
 * Schema for the Core API environment variables.
 */
const apiEnvSchema = baseEnvSchema.extend({
  PORT: z.string().default('4000'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().url(),
});

/**
 * Schema for the Web Client environment variables.
 */
const webEnvSchema = baseEnvSchema.extend({
  NEXT_PUBLIC_API_URL: z.string().url(),
});

export type BaseEnv = z.infer<typeof baseEnvSchema>;
export type ApiEnv = z.infer<typeof apiEnvSchema>;
export type WebEnv = z.infer<typeof webEnvSchema>;

/**
 * Validates environment variables at startup.
 * Throws a descriptive error if any required variable is missing.
 *
 * @param schema - The Zod schema to validate against
 * @param env - The environment object to validate (defaults to process.env)
 * @returns The validated, typed environment object
 */
export function validateEnv<T extends z.ZodTypeAny>(
  schema: T,
  env: Record<string, string | undefined> = process.env,
): z.infer<T> {
  const result = schema.safeParse(env);

  if (!result.success) {
    const formatted = result.error.flatten().fieldErrors;
    throw new Error(
      `[Config] Invalid environment variables:\n${JSON.stringify(formatted, null, 2)}`,
    );
  }

  return result.data as z.infer<T>;
}

export { apiEnvSchema, baseEnvSchema, webEnvSchema };
