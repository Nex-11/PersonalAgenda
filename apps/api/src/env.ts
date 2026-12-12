import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16, "JWT_SECRET demasiado curto"),
  PIN_PEPPER: z.string().min(16, "PIN_PEPPER demasiado curto"),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().positive().default(180),
  ADMIN_USERNAME: z.string().min(1),
  ADMIN_PASSWORD_HASH: z
    .string()
    .min(1, "Define ADMIN_PASSWORD_HASH (pnpm --filter @pa/api hash-password)"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Agenda <onboarding@resend.dev>"),
  ALERT_EMAIL_TO: z.string().optional(),
  DIGEST_CRON: z.string().default("0 21 * * *"),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    console.error("Variáveis de ambiente inválidas:", z.prettifyError(parsed.error));
    process.exit(1);
  }
  return parsed.data;
}
