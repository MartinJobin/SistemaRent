export type ServerEnv = Record<string, string | undefined>;
const isProduction = (env: ServerEnv) => env.VERCEL === "1" || env.NODE_ENV === "production";

export function validateServerEnv(env: ServerEnv) {
  if (isProduction(env) && (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32)) throw new Error("AUTH_SECRET es obligatorio en producción y debe tener al menos 32 caracteres.");
  if (env.ALLOW_SELF_REGISTRATION === "true" && !env.MASTER_EMAILS?.trim()) throw new Error("MASTER_EMAILS es obligatorio cuando ALLOW_SELF_REGISTRATION=true.");
}

export function authSecret(env: ServerEnv) {
  if (env.AUTH_SECRET) return env.AUTH_SECRET;
  if (isProduction(env)) throw new Error("AUTH_SECRET no está configurado.");
  return "development-only-secret-not-valid-for-production-2026-rent-fleet";
}

export const externalTimeoutMs = (env: ServerEnv) => {
  const value = Number(env.EXTERNAL_API_TIMEOUT_MS || 25_000);
  return Number.isFinite(value) && value >= 1_000 && value <= 60_000 ? value : 25_000;
};
