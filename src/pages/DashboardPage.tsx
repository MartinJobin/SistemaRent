import { useMemo, useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles, type Vehicle } from "../data";
import type { Page } from "../types";
import { money, statusClass } from "../utils/formatters";
import { PanelHead, Title } from "../components/ui";
import { MiniMap } from "./MapPage";

export function Dashboard({
  detail,
  go,
}: {
  detail: (v: Vehicle) => void;
  go: (p: Page) => void;
}) {
  const clients = new Set(vehicles.map((v) => v.driver)).size;
  const online = vehicles.filter((v) => v.status === "En línea").length;
  const offline = vehicles.filter((v) => v.status === "Sin señal").length;
  const cards = [
    [
      "Total flota",
      String(vehicles.length),
      "Vehículos únicos por chasis",
      Car,
      "blue",
    ],
    [
      "Clientes",
      String(clients),
      "Propietarios identificados",
      Users,
      "violet",
    ],
    ["En línea", String(online), "Reportando en Traccar", Radio, "green"],
    [
      "Fuera de línea",
      String(offline),
      "Requieren seguimiento",
      TriangleAlert,
      "red",
    ],
  ];
  return (
    <>
      <Title
        title="Flota Rent"
        sub="Inventario y telemetría actualizados desde Base, Flespi y Traccar."
        action={
          <button className="primary" onClick={() => go("Reportes")}>
            <FileChartColumn /> Ver analítica
          </button>
        }
      />
      <div className="metrics">
        {cards.map(([a, b, c, I, color]: any) => (
          <div className="metric" key={a}>
            <div className={"metric-icon " + color}>
              <I />
            </div>
            <div>
              <span>{a}</span>
              <strong>{b}</strong>
              <small>{c}</small>
            </div>
          </div>
        ))}
      </div>
      <div className="grid-main">
        <section className="panel map-panel">
          <PanelHead
            title="Operación en vivo"
            sub="Últimas posiciones recibidas desde Traccar"
            action={
              <button className="link" onClick={() => go("Mapa en vivo")}>
                Abrir mapa <ArrowUpRight />
              </button>
            }
          />
          <MiniMap detail={detail} />
        </section>
        <ClientSummary go={go} />
      </div>
      <FleetInsights />
    </>
  );
}

export function ClientSummary({ go }: { go: (p: Page) => void }) {
  const counts = [
    ...vehicles
      .reduce(
        (map, v) => map.set(v.driver, (map.get(v.driver) || 0) + 1),
        new Map<string, number>(),
      )
      .entries(),
  ]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);
  return (
    <section className="panel client-summary">
      <PanelHead
        title="Flota por cliente"
        sub={`${counts.length} clientes con mayor cantidad`}
        action={
          <button className="link" onClick={() => go("Clientes")}>
            Ver todos <ChevronRight />
          </button>
        }
      />
      {counts.map(([name, total], i) => (
        <button key={name} onClick={() => go("Clientes")}>
          <span className="client-rank">{i + 1}</span>
          <div>
            <strong>{name}</strong>
            <small>
              {total} vehículo{total === 1 ? "" : "s"} asignado
              {total === 1 ? "" : "s"}
            </small>
          </div>
          <b>{total}</b>
        </button>
      ))}
    </section>
  );
}

export function FleetInsights() {
  const [selected, setSelected] = useState<{
    title: string;
    list: Vehicle[];
  } | null>(null);
  const [cityFilter, setCityFilter] = useState("");
  const [mileageFilter, setMileageFilter] = useState("");
  const mileage = [
    ...vehicles
      .filter((v) => v.odometer > 0)
      .reduce((map, v) => {
        const start = Math.floor(v.odometer / 5000) * 5000;
        map.set(start, (map.get(start) || 0) + 1);
        return map;
      }, new Map<number, number>())
      .entries(),
  ].sort((a, b) => a[0] - b[0]);
  const cities = [
    ...vehicles
      .reduce((map, v) => {
        const city = v.city || "Sin ubicación";
        map.set(city, (map.get(city) || 0) + 1);
        return map;
      }, new Map<string, number>())
      .entries(),
  ].sort((a, b) => b[1] - a[1]);
  const maxMileage = Math.max(1, ...mileage.map((x) => x[1]));
  const maxCity = Math.max(1, ...cities.map((x) => x[1]));
  const chooseMileage = (start: number) =>
    setSelected({
      title: `Vehículos entre ${start.toLocaleString("es-EC")} y ${(start + 4999).toLocaleString("es-EC")} km`,
      list: vehicles.filter(
        (v) => v.odometer >= start && v.odometer < start + 5000,
      ),
    });
  const chooseCity = (city: string) =>
    setSelected({
      title: `Vehículos en ${city}`,
      list: vehicles.filter((v) => (v.city || "Sin ubicación") === city),
    });
  const combined = vehicles.filter(
    (v) =>
      (!cityFilter || (v.city || "Sin ubicación") === cityFilter) &&
      (!mileageFilter ||
        (v.odometer >= Number(mileageFilter) &&
          v.odometer < Number(mileageFilter) + 5000)),
  );
  const combinedActive = Boolean(cityFilter || mileageFilter);
  const result = combinedActive
    ? {
        title: `Filtro combinado${cityFilter ? ` · ${cityFilter}` : ""}${mileageFilter ? ` · ${Number(mileageFilter).toLocaleString("es-EC")}–${(Number(mileageFilter) + 4999).toLocaleString("es-EC")} km` : ""}`,
        list: combined,
      }
    : selected;
  return (
    <div className="insights-grid">
      <section className="panel insight-filter-bar">
        <div>
          <span>
            <Gauge />
          </span>
          <div>
            <b>Filtro avanzado de flota</b>
            <small>
              Combina ubicación y kilometraje para encontrar vehículos
              específicos.
            </small>
          </div>
        </div>
        <label>
          Ciudad
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
          >
            <option value="">Todas las ciudades</option>
            {cities.map(([city]) => (
              <option key={city}>{city}</option>
            ))}
          </select>
        </label>
        <label>
          Rango de kilometraje
          <select
            value={mileageFilter}
            onChange={(e) => setMileageFilter(e.target.value)}
          >
            <option value="">Todos los rangos</option>
            {mileage.map(([start]) => (
              <option key={start} value={start}>
                {start.toLocaleString("es-EC")}–
                {(start + 4999).toLocaleString("es-EC")} km
              </option>
            ))}
          </select>
        </label>
        {combinedActive && (
          <button
            className="secondary"
            onClick={() => {
              setCityFilter("");
              setMileageFilter("");
            }}
          >
            <X /> Limpiar
          </button>
        )}
      </section>
      <section className="panel insight-panel">
        <PanelHead
          title="Rangos de kilometraje"
          sub="Selecciona un rango para conocer los vehículos"
        />
        <div className="insight-bars">
          {mileage.map(([start, count]) => (
            <button key={start} onClick={() => chooseMileage(start)}>
              <span>
                {start.toLocaleString("es-EC")}–
                {(start + 4999).toLocaleString("es-EC")} km
              </span>
              <i>
                <b
                  style={{
                    width: `${Math.max(5, (count / maxMileage) * 100)}%`,
                  }}
                />
              </i>
              <strong>{count}</strong>
              <ChevronRight />
            </button>
          ))}
        </div>
      </section>
      <section className="panel insight-panel">
        <PanelHead
          title="Vehículos por ciudad"
          sub="Selecciona una ciudad para ver placas y propietarios"
        />
        <div className="location-help">
          <b>¿Qué significan?</b>
          <span>
            <strong>Otra zona:</strong> posición a más de 80 km de las ciudades
            principales.
          </span>
          <span>
            <strong>Sin ubicación:</strong> Traccar no tiene coordenadas
            recientes del equipo.
          </span>
        </div>
        <div className="insight-bars cities">
          {cities.map(([city, count]) => (
            <button key={city} onClick={() => chooseCity(city)}>
              <span>
                <MapPin /> {city}
              </span>
              <i>
                <b
                  style={{ width: `${Math.max(5, (count / maxCity) * 100)}%` }}
                />
              </i>
              <strong>{count}</strong>
              <ChevronRight />
            </button>
          ))}
        </div>
      </section>
      {result && (
        <section className="panel insight-vehicles">
          <PanelHead
            title={result.title}
            sub={`${result.list.length} vehículos encontrados`}
            action={
              !combinedActive ? (
                <button className="link" onClick={() => setSelected(null)}>
                  <X /> Cerrar
                </button>
              ) : undefined
            }
          />
          <div className="insight-vehicle-grid">
            {result.list.map((v) => (
              <div key={v.id}>
                <span className={"status-dot " + statusClass(v.status)} />
                <div>
                  <b>{v.plate}</b>
                  <strong>
                    {v.brand} {v.model}
                  </strong>
                  <small>
                    {v.driver} · {v.odometer.toLocaleString("es-EC")} km
                  </small>
                  <small>
                    {v.city || "Sin ubicación"} · {v.status}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
