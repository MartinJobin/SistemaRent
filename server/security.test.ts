import { describe, expect, it } from "vitest";
import { authSecret, externalTimeoutMs, validateServerEnv } from "./config.ts";

describe("configuración segura", () => {
  it("rechaza producción sin AUTH_SECRET robusto", () => {
    expect(() => validateServerEnv({ NODE_ENV: "production" })).toThrow(/AUTH_SECRET/);
    expect(() => validateServerEnv({ VERCEL: "1", AUTH_SECRET: "corta" })).toThrow(/32/);
  });

  it("acepta un secreto de producción robusto", () => {
    expect(() => validateServerEnv({ NODE_ENV: "production", AUTH_SECRET: "a".repeat(32) })).not.toThrow();
  });

  it("usa un secreto estable solo para desarrollo", () => {
    expect(authSecret({ NODE_ENV: "development" })).toMatch(/^development-only/);
  });

  it("limita el timeout externo a valores seguros", () => {
    expect(externalTimeoutMs({ EXTERNAL_API_TIMEOUT_MS: "500" })).toBe(25_000);
    expect(externalTimeoutMs({ EXTERNAL_API_TIMEOUT_MS: "15000" })).toBe(15_000);
  });
});
