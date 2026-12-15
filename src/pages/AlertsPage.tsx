import { useEffect, useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles } from "../data";
import { maintenanceDue } from "../utils/formatters";
import { PanelHead, Title } from "../components/ui";
import { apiFetch } from "../services/api";

export function Alerts() {
  const [reminders, setReminders] = useState<any[]>([]);
  useEffect(() => {
    apiFetch("/api/maintenance")
      .then((r) => r.json())
      .then((j) =>
        setReminders((j.items || []).filter((x: any) => maintenanceDue(x))),
      );
  }, []);
  const offline = vehicles.filter((v) => v.status === "Sin señal");
  return (
    <>
      <Title
        title="Centro de alertas"
        sub="Vehículos sin señal y recordatorios de mantenimiento."
      />
      <div className="metrics compact">
        <div className="metric">
          <div className="metric-icon red">
            <Radio />
          </div>
          <div>
            <span>Sin señal</span>
            <strong>{offline.length}</strong>
            <small>Estado actual</small>
          </div>
        </div>
        <div className="metric">
          <div className="metric-icon orange">
            <Wrench />
          </div>
          <div>
            <span>Mantenimientos</span>
            <strong>{reminders.length}</strong>
            <small>Recordatorios pendientes</small>
          </div>
        </div>
      </div>
      <section className="panel alert-list">
        <PanelHead
          title="Alertas activas"
          sub={`${offline.length + reminders.length} eventos requieren seguimiento`}
        />
        {reminders.map((x) => (
          <div className="alert-card" key={x.id}>
            <span className="severity media">
              <Wrench />
            </span>
            <div className="alert-main">
              <div>
                <span className="level media">Mantenimiento</span>
                <h3>{x.type}</h3>
              </div>
              <p>
                <b>{x.plate}</b>
                {x.dueDate
                  ? ` · fecha ${new Date(x.dueDate + "T00:00:00").toLocaleDateString("es-EC")}`
                  : ""}
                {x.dueOdometer
                  ? ` · objetivo ${Number(x.dueOdometer).toLocaleString("es-EC")} km`
                  : ""}
              </p>
              <small>{x.notes || "Recordatorio programado"}</small>
            </div>
          </div>
        ))}
        {offline.map((v) => (
          <div className="alert-card" key={v.id}>
            <span className="severity alta">
              <Radio />
            </span>
            <div className="alert-main">
              <div>
                <span className="level alta">Sin señal</span>
                <h3>{v.plate}</h3>
              </div>
              <p>
                <b>
                  {v.brand} {v.model}
                </b>{" "}
                · {v.driver}
              </p>
              <small>
                Última comunicación:{" "}
                {v.lastSeen && v.lastSeen !== "Sin telemetría"
                  ? new Date(v.lastSeen).toLocaleString("es-EC")
                  : "Sin dato"}
              </small>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
