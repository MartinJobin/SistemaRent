import express, { type NextFunction, type Request, type Response } from "express";
import { createAuthApi } from "./auth-api.ts";
import { createFleetApi } from "./fleet-api.ts";
import { createMaintenanceApi } from "./maintenance-api.ts";
import { authSecret, type ServerEnv, validateServerEnv } from "./config.ts";
import { rateLimit, securityHeaders } from "./security.ts";

const json = (res: Response, status: number, body: unknown) => {
  if (!res.writableEnded) res.status(status).json(body);
};

export function createApp(env: ServerEnv = process.env) {
  validateServerEnv(env);
  const app = express();
  app.set("trust proxy", 1);
  const auth = createAuthApi(env, authSecret(env));
  const fleet = createFleetApi(env as Record<string, string>, auth.currentUser);
  const maintenance = createMaintenanceApi();

  app.disable("x-powered-by");
  app.use(securityHeaders);
  app.use("/api", rateLimit({ windowMs: 60_000, limit: 180, prefix: "api" }));
  app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60_000, limit: 10, prefix: "login" }));
  app.use("/api/auth/firebase", rateLimit({ windowMs: 15 * 60_000, limit: 20, prefix: "firebase" }));
  app.use((req, res, next) => auth.middleware(req, res, next));
  app.use("/api", async (req, res, next) => {
    if (req.path.startsWith("/auth/")) return next();
    if (!(await auth.isAuthenticated(req))) {
      return json(res, 401, { error: "Sesión requerida." });
    }
    next();
  });
  app.use("/api/maintenance", async (req, res, next) => {
    if (req.method === "GET") return next();
    const user = await auth.currentUser(req);
    if (user?.role !== "admin") return json(res, 403, { error: "Se requiere rol de administrador." });
    next();
  });
  app.use("/api/analytics", async (req, res, next) => {
    const user = await auth.currentUser(req);
    if (user?.role !== "admin") return json(res, 403, { error: "Se requiere rol de administrador." });
    next();
  });
  app.use((req, res, next) => fleet(req, res, next));
  app.use((req, res, next) => maintenance(req, res, next));
  app.use("/api", (_req, res) => json(res, 404, { error: "Ruta no encontrada." }));
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("API RentCar:", error instanceof Error ? error.message : error);
    json(res, 500, { error: "Error interno del servidor." });
  });

  return app;
}
