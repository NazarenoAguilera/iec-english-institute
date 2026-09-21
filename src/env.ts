import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),
  DIRECT_URL: z.string().min(1, "DIRECT_URL es obligatoria"),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET es obligatoria"),
  SUPABASE_URL: z.string().url("SUPABASE_URL debe ser una URL valida"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY es obligatoria"),
  SUPABASE_STORAGE_BUCKET: z.string().min(1).default("class-materials"),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).default("IEC English Institute <onboarding@resend.dev>"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET debe tener al menos 16 caracteres").optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`);
  throw new Error(
    `Variables de entorno invalidas o faltantes. Revisa tu archivo .env (ver .env.example):\n${issues.join("\n")}`
  );
}

export const env = parsed.data;
