import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import type { Vehicle } from "../data";
import { statusClass } from "../utils/formatters";
import { PanelHead, Stat } from "../components/ui";

export function VehicleDetail({ v, back }: { v: Vehicle; back: () => void }) {
  const lastSignal =
    v.lastSeen && v.lastSeen !== "Sin telemetría"
      ? new Date(v.lastSeen).toLocaleString("es-EC")
      : "Sin comunicación";
  return (
    <>
      <button className="back" onClick={back}>
        ← Volver a la flota
      </button>
      <div className="vehicle-hero">
        <div className="big-car">
          <Car />
        </div>
        <div>
          <span className={"pill " + statusClass(v.status)}>
            <i />
            {v.status}
          </span>
          <h1>
            {v.brand} {v.model}
          </h1>
          <p>
            {v.plate} · {v.branch}
          </p>
          <small>Chasis: {v.chassis}</small>
        </div>
      </div>
      <div className="detail-grid">
        <section className="panel">
          <PanelHead
            title="Cliente / propietario"
            sub={v.ownerId || "Sin identificación"}
          />
          <div className="telemetry-grid">
            <Stat I={Users} label="Nombre" value={v.driver} />
            <Stat I={Building2} label="Agencia" value={v.branch} />
            <Stat I={Car} label="Color" value={v.color || "No registrado"} />
            <Stat
              I={Gauge}
              label="Odómetro actual"
              value={
                v.odometer
                  ? `${v.odometer.toLocaleString("es-EC")} km`
                  : "Sin dato en Traccar"
              }
            />
          </div>
        </section>
        <section className="panel">
          <PanelHead
            title="Telemetría Traccar"
            sub={`Última actualización: ${lastSignal}`}
          />
          <div className="telemetry-grid">
            <Stat I={Radio} label="Estado de señal" value={v.status} />
            <Stat
              I={Gauge}
              label="Velocidad actual"
              value={`${v.speed} km/h`}
            />
            <Stat I={Radio} label="IMEI" value={v.imei || "Sin equipo"} />
            <Stat
              I={Database}
              label="ID Traccar"
              value={v.idTraccar || "No registrado"}
            />
          </div>
        </section>
      </div>
    </>
  );
}
