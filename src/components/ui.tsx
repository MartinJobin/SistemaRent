import { useEffect, useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles } from "../data";
import { maintenanceDue } from "../utils/formatters";
import { apiFetch } from "../services/api";

export function Splash() {
  return (
    <div className="rent-splash">
      <div className="loader-stage">
        <i />
        <i />
        <img className="rent-loader-logo" src="/rent-brand.png" alt="Rent · Rentabilidad en movimiento" />
      </div>
      <div className="splash-loader">
        <i />
      </div>
    </div>
  );
}

export function NotificationBell({ goAlerts }: { goAlerts: () => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const load = () =>
    apiFetch("/api/maintenance")
      .then((r) => r.json())
      .then((j) => setItems(j.items || []))
      .catch(() => undefined);
  useEffect(() => {
    load();
    const timer = window.setInterval(load, 300000);
    return () => clearInterval(timer);
  }, []);
  const offline = vehicles.filter((v) => v.status === "Sin señal").length;
  const due = items.filter(maintenanceDue);
  const total = due.length + offline;
  return (
    <div className="notification-wrap">
      <button className="icon" onClick={() => setOpen(!open)}>
        <Bell />
        {total > 0 && <b />}
      </button>
      {open && (
        <div className="notification-menu">
          <div>
            <strong>Notificaciones</strong>
            <span>{total} activas</span>
          </div>
          {due.slice(0, 5).map((x) => (
            <button key={x.id} onClick={goAlerts}>
              <Wrench />
              <span>
                <b>{x.type} vencido</b>
                <small>
                  {x.plate} ·{" "}
                  {x.dueDate
                    ? `vence ${new Date(x.dueDate + "T00:00:00").toLocaleDateString("es-EC")}`
                    : `a los ${Number(x.dueOdometer).toLocaleString("es-EC")} km`}
                </small>
              </span>
            </button>
          ))}
          {offline > 0 && (
            <button onClick={goAlerts}>
              <Radio />
              <span>
                <b>Vehículos sin señal</b>
                <small>{offline} requieren revisión</small>
              </span>
            </button>
          )}
          {total === 0 && (
            <p className="notification-empty">No tienes alertas activas.</p>
          )}
          <button className="view-all" onClick={goAlerts}>
            Ver todas las alertas
          </button>
        </div>
      )}
    </div>
  );
}

export function Title({
  eyebrow,
  title,
  sub,
  action,
}: {
  eyebrow?: string;
  title: string;
  sub: string;
  action?: React.ReactNode;
}) {
  const hideSub = [
    "Flota Rent",
    "Mapa en vivo",
    "Clientes y vehículos",
    "Centro de alertas",
  ].includes(title);
  return (
    <div className="title">
      <div>
        {eyebrow && <span>{eyebrow}</span>}
        <h1>{title}</h1>
        {!hideSub && sub && <p>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PanelHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        <p>{sub}</p>
      </div>
      {action}
    </div>
  );
}

export function Stat({
  I,
  label,
  value,
}: {
  I: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div>
      <span>
        <I />
        {label}
      </span>
      <b>{value}</b>
    </div>
  );
}
