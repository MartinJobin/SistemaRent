import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "../services/api";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import type { AnalyticsRow } from "../types";
import { dateTime, durationText, statusClass } from "../utils/formatters";
import { PanelHead, Title } from "../components/ui";
import { exportExcel } from "./FleetPage";

export function Reports() {
  const [from, setFrom] = useState("2026-11-05");
  const [to, setTo] = useState("2026-11-05");
  const [owner, setOwner] = useState("");
  const [plate, setPlate] = useState("");
  const [chassis, setChassis] = useState("");
  const [rows, setRows] = useState<AnalyticsRow[]>([]);
  const [owners, setOwners] = useState<string[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const run = () => {
    setLoading(true);
    setError("");
    const end = new Date(`${to}T00:00:00`);
    end.setDate(end.getDate() + 1);
    apiFetch(
      `/api/analytics?from=${encodeURIComponent(new Date(`${from}T00:00:00`).toISOString())}&to=${encodeURIComponent(end.toISOString())}&owner=${encodeURIComponent(owner)}`,
    )
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "No se pudo generar");
        return j;
      })
      .then((j) => {
        setRows(j.rows);
        setOwners(j.owners);
        setSummary(j.summary);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(run, []);
  const filteredRows = rows.filter(
    (r) =>
      r.plate.toLowerCase().includes(plate.toLowerCase()) &&
      r.chassis.toLowerCase().includes(chassis.toLowerCase()),
  );
  const exportReport = () =>
    exportExcel(
      `rent-reportes-${from}-${to}`,
      [
        "Placa",
        "Chasis",
        "Marca",
        "Modelo",
        "Cliente",
        "Agencia",
        "Estado",
        "Viajes",
        "Primer viaje",
        "Último viaje",
        "Distancia km",
        "Tiempo de recorrido",
        "Odómetro inicial km",
        "Odómetro final km",
        "Velocidad máxima km/h",
      ],
      filteredRows.map((r) => [
        r.plate,
        r.chassis,
        r.brand,
        r.model,
        r.owner,
        r.agency,
        r.status,
        r.tripCount,
        dateTime(r.firstTrip),
        dateTime(r.lastTrip),
        r.distanceKm,
        durationText(r.durationMs),
        r.startOdometerKm ?? "",
        r.endOdometerKm ?? "",
        r.maxSpeedKmh,
      ]),
    );
  return (
    <>
      <Title
        title="Analítica y posventa"
        sub="Viajes, kilometraje, odómetros y conectividad por vehículo y cliente."
        action={
          <button
            className="primary"
            onClick={exportReport}
            disabled={!filteredRows.length}
          >
            <Download /> Descargar Excel
          </button>
        }
      />
      <div className="report-filter">
        <div>
          <label>Desde</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div>
          <label>Hasta</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div>
          <label>Cliente</label>
          <select value={owner} onChange={(e) => setOwner(e.target.value)}>
            <option value="">Todos los clientes</option>
            {owners.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <div>
          <label>Placa</label>
          <input
            placeholder="Filtrar placa"
            value={plate}
            onChange={(e) => setPlate(e.target.value)}
          />
        </div>
        <div>
          <label>Chasis</label>
          <input
            placeholder="Filtrar chasis"
            value={chassis}
            onChange={(e) => setChassis(e.target.value)}
          />
        </div>
        <button className="primary" onClick={run} disabled={loading}>
          {loading ? "Consultando..." : "Generar reporte"}
        </button>
      </div>
      {error && (
        <div className="notice">
          <TriangleAlert />
          <div>
            <b>No se pudo generar el reporte</b>
            <p>{error}</p>
          </div>
        </div>
      )}
      {summary && (
        <div className="metrics compact">
          <div className="metric">
            <div className="metric-icon blue">
              <Car />
            </div>
            <div>
              <span>Vehículos</span>
              <strong>{filteredRows.length}</strong>
              <small>Resultado filtrado</small>
            </div>
          </div>
          <div className="metric">
            <div className="metric-icon violet">
              <MapPin />
            </div>
            <div>
              <span>Viajes</span>
              <strong>
                {filteredRows.reduce((s, r) => s + r.tripCount, 0)}
              </strong>
              <small>En el período</small>
            </div>
          </div>
          <div className="metric">
            <div className="metric-icon green">
              <Gauge />
            </div>
            <div>
              <span>Distancia</span>
              <strong>
                {filteredRows
                  .reduce((s, r) => s + r.distanceKm, 0)
                  .toLocaleString("es-EC")}{" "}
                km
              </strong>
              <small>Recorrido total</small>
            </div>
          </div>
          <div className="metric">
            <div className="metric-icon red">
              <Radio />
            </div>
            <div>
              <span>Fuera de línea</span>
              <strong>
                {filteredRows.filter((r) => r.status === "Sin señal").length}
              </strong>
              <small>Estado actual</small>
            </div>
          </div>
        </div>
      )}
      <section className="panel table-wrap">
        <PanelHead
          title="Detalle por vehículo"
          sub="El tiempo corresponde a lo que demoró en recorrer la distancia indicada"
        />
        <table>
          <thead>
            <tr>
              <th>Placa</th>
              <th>Vehículo</th>
              <th>Cliente</th>
              <th>Chasis</th>
              <th>Estado</th>
              <th>Viajes</th>
              <th>Primer viaje</th>
              <th>Último viaje</th>
              <th>Distancia</th>
              <th>Tiempo de recorrido</th>
              <th>Odómetro inicial</th>
              <th>Odómetro final</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((r) => (
              <tr key={r.chassis}>
                <td>
                  <b>{r.plate}</b>
                </td>
                <td>
                  {r.brand} {r.model}
                </td>
                <td>{r.owner}</td>
                <td>{r.chassis}</td>
                <td>
                  <span className={"pill " + statusClass(r.status)}>
                    <i />
                    {r.status}
                  </span>
                </td>
                <td>{r.tripCount}</td>
                <td>{dateTime(r.firstTrip)}</td>
                <td>{dateTime(r.lastTrip)}</td>
                <td>{r.distanceKm.toLocaleString("es-EC")} km</td>
                <td>{durationText(r.durationMs)}</td>
                <td>{r.startOdometerKm?.toLocaleString("es-EC") ?? "—"}</td>
                <td>{r.endOdometerKm?.toLocaleString("es-EC") ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
