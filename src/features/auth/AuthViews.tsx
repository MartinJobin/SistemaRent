import { useEffect, useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from "@firebase/auth";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { firebaseAuth } from "../../firebase";
import { PanelHead, Title } from "../../components/ui";
import { apiFetch } from "../../services/api";

export const firebaseError = (code: string) =>
  ({
    "auth/email-already-in-use": "Este correo ya esta registrado.",
    "auth/invalid-email": "Ingresa un correo electronico valido.",
    "auth/invalid-credential": "Correo o contrasena incorrectos.",
    "auth/weak-password": "La contrasena debe tener al menos 6 caracteres.",
    "auth/operation-not-allowed":
      "Activa Correo/Contrasena en Firebase Authentication.",
    "auth/too-many-requests":
      "Demasiados intentos. Intenta nuevamente mas tarde.",
  })[code];

export function FirebaseLogin({ onSuccess }: { onSuccess: (user: any) => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(
          firebaseAuth,
          email.trim(),
          password,
        );
        if (name.trim())
          await updateProfile(credential.user, { displayName: name.trim() });
        await signOut(firebaseAuth);
        setMode("login");
        setPassword("");
        setNotice(
          "Cuenta creada correctamente. Ahora inicia sesion con tu correo y contrasena.",
        );
        return;
      }
      const credential = await signInWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      );
      const idToken = await credential.user.getIdToken();
      const response = await apiFetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken, name: credential.user.displayName }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "No se pudo iniciar la sesion.");
      onSuccess(result.user);
    } catch (reason: any) {
      setError(
        reason?.code
          ? firebaseError(reason.code) || reason.message
          : reason.message,
      );
    } finally {
      setBusy(false);
    }
  };
  const change = (next: "login" | "register") => {
    setMode(next);
    setError("");
    setNotice("");
  };
  return (
    <div className="auth-screen">
      <div className="auth-brand">
        <img src="/rent-brand.png" alt="Rent" />
      </div>
      <form className="auth-card" onSubmit={submit}>
        <span>PLATAFORMA DE FLOTA</span>
        <h1>{mode === "login" ? "Bienvenido a Rent" : "Crea tu cuenta"}</h1>
        <p>
          {mode === "login"
            ? "Accede al centro de control de tu flota."
            : "Crea tu acceso a la plataforma de flota."}
        </p>
        <div className="auth-switch" role="tablist">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => change("login")}
          >
            Ingresar
          </button>
        </div>
        {mode === "register" && (
          <label>
            Nombre completo
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              autoComplete="name"
            />
          </label>
        )}
        <label>
          Correo electronico
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus={mode === "login"}
            autoComplete="email"
            placeholder="nombre@empresa.com"
          />
        </label>
        <label>
          Contrasena
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete={
              mode === "register" ? "new-password" : "current-password"
            }
          />
        </label>
        {notice && <div className="auth-success">{notice}</div>}
        {error && <div className="auth-error">{error}</div>}
        <button className="primary" disabled={busy}>
          {busy
            ? "Conectando..."
            : mode === "login"
              ? "Ingresar"
              : "Crear cuenta"}
        </button>
      </form>
    </div>
  );
}

export function FirebaseAccessManagement() {
  const [users, setUsers] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState("");
  const load = () =>
    apiFetch("/api/auth/users")
      .then((r) => r.json())
      .then((j) => setUsers(j.users || []));
  useEffect(() => {
    load();
  }, []);
  const changeRole = async (user: any, role: string) => {
    setSaving(user.id);
    setMessage("");
    try {
      const response = await apiFetch(
        `/api/auth/users/${encodeURIComponent(user.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ role }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setUsers((current) =>
        current.map((item) => (item.id === user.id ? result.user : item)),
      );
      setMessage(`Rol de ${user.name} actualizado.`);
    } catch (reason: any) {
      setMessage(reason.message);
    } finally {
      setSaving("");
    }
  };
  return (
    <>
      <Title
        title="Administracion de accesos"
        sub="Cuentas autenticadas con Firebase."
      />
      <div className="access-grid firebase-access">
        <section className="panel firebase-info">
          <ShieldCheck />
          <div>
            <h2>Control de roles</h2>
            <p>
              Los usuarios se registran con Firebase y entran inicialmente como{" "}
              <b>Solo consulta</b>. Un administrador puede habilitarlos como
              administradores desde esta tabla.
            </p>
            <small>
              El sistema siempre conserva al menos un administrador activo.
            </small>
            {message && <div className="role-message">{message}</div>}
          </div>
        </section>
        <section className="panel table-wrap">
          <PanelHead
            title="Usuarios habilitados"
            sub={`${users.length} accesos registrados`}
          />
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Proveedor</th>
                <th>Rol y permisos</th>
                <th>Creado</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <b>{u.name}</b>
                  </td>
                  <td>{u.email || u.username}</td>
                  <td>{u.provider || "Local"}</td>
                  <td>
                    <select
                      className="role-select"
                      value={u.role}
                      disabled={saving === u.id}
                      onChange={(e) => changeRole(u, e.target.value)}
                    >
                      <option value="viewer">Solo consulta</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString("es-EC")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
