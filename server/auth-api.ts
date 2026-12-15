import type { IncomingMessage, ServerResponse } from "node:http";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify, SignJWT } from "jose";
import { readJson, writeJson } from "./blob-store.ts";
import type { ServerEnv } from "./config.ts";
import { errorResponse, readJsonBody, sendJson } from "./http.ts";

export type User = { id: string; name: string; username: string; email?: string; firebaseUid?: string; role: "admin" | "viewer"; master?: boolean; salt?: string; hash?: string; createdAt: string };
const firebaseProjectId = "renttitania";
const firebaseKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"));
const readUsers = () => readJson<User[]>("app/users.json", []);
const saveUsers = (users: User[]) => writeJson("app/users.json", users);
const passwordHash = (password: string, salt: string) => scryptSync(password, salt, 64).toString("hex");
const safeUser = (u: User) => ({ id: u.id, name: u.name, username: u.username, email: u.email || u.username, role: u.role, master: Boolean(u.master), provider: u.firebaseUid ? "Firebase" : "Local", createdAt: u.createdAt });
const cookies = (req: IncomingMessage) => Object.fromEntries((req.headers.cookie || "").split(";").filter(Boolean).map((item) => { const index = item.indexOf("="); return [item.slice(0, index).trim(), decodeURIComponent(item.slice(index + 1))]; }));

export function createAuthApi(env: ServerEnv = process.env, secretValue = env.AUTH_SECRET || env.JWT_SECRET || "") {
  const secret = new TextEncoder().encode(secretValue);
  const secureCookie = env.VERCEL === "1" || env.NODE_ENV === "production";
  const current = async (req: IncomingMessage) => {
    try {
      const token = cookies(req).rent_session;
      if (!token) return null;
      const { payload } = await jwtVerify(token, secret, { issuer: "rent-fleet", audience: "rent-web" });
      return (await readUsers()).find((user) => user.id === payload.sub) || null;
    } catch { return null; }
  };
  const login = async (res: ServerResponse, user: User) => {
    const token = await new SignJWT({ role: user.role, master: Boolean(user.master) }).setProtectedHeader({ alg: "HS256" }).setSubject(user.id).setIssuer("rent-fleet").setAudience("rent-web").setIssuedAt().setExpirationTime("8h").sign(secret);
    res.setHeader("Set-Cookie", `rent_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secureCookie ? "; Secure" : ""}`);
    return sendJson(res, 200, { user: safeUser(user) });
  };

  const middleware = async (req: IncomingMessage, res: ServerResponse, next: () => void | Promise<void>) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (!url.pathname.startsWith("/api/auth/")) return next();
    try {
      if (url.pathname === "/api/auth/me" && req.method === "GET") {
        const users = await readUsers(); const user = await current(req);
        return sendJson(res, 200, { authenticated: Boolean(user), setupRequired: users.length === 0, user: user ? safeUser(user) : null });
      }
      if (url.pathname === "/api/auth/firebase" && req.method === "POST") {
        const data = await readJsonBody(req); const idToken = String(data.idToken || "");
        if (!idToken) return sendJson(res, 400, { error: "Token requerido." });
        const { payload } = await jwtVerify(idToken, firebaseKeys, { issuer: `https://securetoken.google.com/${firebaseProjectId}`, audience: firebaseProjectId });
        const uid = String(payload.sub || ""); const email = String(payload.email || "").trim().toLowerCase();
        if (!uid || !email) return sendJson(res, 401, { error: "Cuenta no válida." });
        const users = await readUsers(); let user = users.find((item) => item.firebaseUid === uid || item.username === email);
        if (!user && env.ALLOW_SELF_REGISTRATION !== "true") return sendJson(res, 403, { error: "Esta cuenta no está autorizada. Solicita acceso al administrador." });
        if (!user) {
          const masters = (env.MASTER_EMAILS || "").toLowerCase().split(",").map((item) => item.trim()).filter(Boolean);
          user = { id: randomBytes(12).toString("hex"), name: String(data.name || payload.name || email.split("@")[0]).trim(), username: email, email, firebaseUid: uid, role: "viewer", master: masters.includes(email), createdAt: new Date().toISOString() };
          users.push(user);
        } else { user.firebaseUid = uid; user.email = email; user.username = email; if (data.name) user.name = String(data.name).trim(); }
        await saveUsers(users); return login(res, user);
      }
      if (url.pathname === "/api/auth/setup" && req.method === "POST") {
        if ((await readUsers()).length) return sendJson(res, 409, { error: "El administrador inicial ya existe." });
        const data = await readJsonBody(req);
        if (!data.name || !data.username || String(data.password || "").length < 12) return sendJson(res, 400, { error: "Nombre, usuario y contraseña de al menos 12 caracteres son obligatorios." });
        const salt = randomBytes(16).toString("hex");
        const user: User = { id: randomBytes(12).toString("hex"), name: String(data.name).trim(), username: String(data.username).trim().toLowerCase(), role: "admin", master: true, salt, hash: passwordHash(String(data.password), salt), createdAt: new Date().toISOString() };
        await saveUsers([user]); return login(res, user);
      }
      if (url.pathname === "/api/auth/login" && req.method === "POST") {
        const data = await readJsonBody(req); const user = (await readUsers()).find((item) => item.username === String(data.username || "").trim().toLowerCase());
        if (!user?.salt || !user.hash) return sendJson(res, 401, { error: "Credenciales incorrectas." });
        const candidate = Buffer.from(passwordHash(String(data.password || ""), user.salt), "hex"); const stored = Buffer.from(user.hash, "hex");
        if (candidate.length !== stored.length || !timingSafeEqual(candidate, stored)) return sendJson(res, 401, { error: "Credenciales incorrectas." });
        return login(res, user);
      }
      if (url.pathname === "/api/auth/logout" && req.method === "POST") {
        res.setHeader("Set-Cookie", `rent_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureCookie ? "; Secure" : ""}`);
        return sendJson(res, 200, { ok: true });
      }
      const actor = await current(req);
      if (!actor) return sendJson(res, 401, { error: "Sesión requerida." });
      if (url.pathname === "/api/auth/users" && req.method === "GET") {
        if (actor.role !== "admin") return sendJson(res, 403, { error: "Acceso restringido." });
        const users = await readUsers(); return sendJson(res, 200, { users: users.filter((user) => actor.master || !user.master).map(safeUser) });
      }
      if (url.pathname.startsWith("/api/auth/users/") && req.method === "PATCH") {
        if (actor.role !== "admin") return sendJson(res, 403, { error: "Acceso restringido." });
        const id = decodeURIComponent(url.pathname.slice("/api/auth/users/".length)); const data = await readJsonBody(req); const users = await readUsers(); const user = users.find((item) => item.id === id);
        if (!user || (user.master && !actor.master)) return sendJson(res, 404, { error: "Usuario no encontrado." });
        user.role = data.role === "admin" ? "admin" : "viewer"; await saveUsers(users); return sendJson(res, 200, { user: safeUser(user) });
      }
      return sendJson(res, 404, { error: "Ruta no encontrada." });
    } catch (error) { return errorResponse(res, error); }
  };
  return { middleware, currentUser: current, isAuthenticated: async (req: IncomingMessage) => Boolean(await current(req)) };
}
