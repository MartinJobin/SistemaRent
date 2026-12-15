import { useMemo, useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles, type Vehicle } from "../data";
import { statusClass } from "../utils/formatters";
import { PanelHead, Title } from "../components/ui";

export const exportExcel = (
  filename: string,
  headers: string[],
  rows: (string | number | null)[][],
) => {
  const esc = (v: any) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;");
  const html = `<html><head><meta charset="UTF-8"></head><body><table border="1"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", html], { type: "application/vnd.ms-excel" }),
  );
  a.download = `${filename}.xls`;
  a.click();
  URL.revokeObjectURL(a.href);
};

export const vehicleExcelRows = (list: Vehicle[]) =>
  list.map((v) => [
    v.plate,
    v.chassis || "",
    v.brand,
    v.model,
    v.color || "",
    v.driver,
    v.ownerId || "",
    v.branch,
    v.status,
    v.odometer || "",
    v.lastSeen && v.lastSeen !== "Sin telemetría"
      ? new Date(v.lastSeen).toLocaleString("es-EC")
      : "Sin dato",
    v.imei || "",
  ]);

export function Fleet({ detail }: { detail: (v: Vehicle) => void }) {
  const [q, setQ] = useState("");
  const list = useMemo(
    () =>
      vehicles.filter((v) =>
        (v.plate + v.brand + v.model + v.driver + v.id + (v.ownerId || ""))
          .toLowerCase()
          .includes(q.toLowerCase()),
      ),
    [q],
  );
  const download = () =>
    exportExcel(
      "flota-rent",
      [
        "Placa",
        "Chasis",
        "Marca",
        "Modelo",
        "Color",
        "Cliente",
        "Identificación",
        "Agencia",
        "Estado",
        "Odómetro km",
        "Última señal",
        "IMEI",
      ],
      vehicleExcelRows(list),
    );
  return (
    <>
      <Title
        title="Flota"
        sub={`${vehicles.length} vehículos enlazados con inventario y telemetría.`}
        action={
          <button className="primary" onClick={download}>
            <Download /> Descargar Excel
          </button>
        }
      />
      <div className="table-tools">
        <div className="searchbox">
          <Search />
          <input
            placeholder="Buscar por placa, chasis, marca o cliente"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>
      <section className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Vehículo</th>
              <th>Estado</th>
              <th>Cliente / propietario</th>
              <th>Agencia</th>
              <th>Odómetro</th>
              <th>Última señal</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((v) => (
              <tr key={v.id} onClick={() => detail(v)}>
                <td>
                  <div className="vehicle-cell">
                    <div>
                      <Car />
                    </div>
                    <span>
                      <b>{v.plate}</b>
                      <small>
                        {v.brand} {v.model} · {v.chassis}
                      </small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className={"pill " + statusClass(v.status)}>
                    <i />
                    {v.status}
                  </span>
                </td>
                <td>
                  <b>{v.driver}</b>
                  <br />
                  <small>{v.ownerId || "Sin identificación"}</small>
                </td>
                <td>{v.branch}</td>
                <td>
                  {v.odometer
                    ? v.odometer.toLocaleString("es-EC") + " km"
                    : "Sin dato"}
                </td>
                <td>
                  {v.lastSeen && v.lastSeen !== "Sin telemetría"
                    ? new Date(v.lastSeen).toLocaleString("es-EC")
                    : "Sin telemetría"}
                </td>
                <td>
                  <ChevronRight />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

export function Clients({ detail }: { detail: (v: Vehicle) => void }) {
  const grouped = useMemo(
    () =>
      [
        ...vehicles
          .reduce((map, v) => {
            const list = map.get(v.driver) || [];
            list.push(v);
            map.set(v.driver, list);
            return map;
          }, new Map<string, Vehicle[]>())
          .entries(),
      ].sort((a, b) => b[1].length - a[1].length),
    [],
  );
  const [selected, setSelected] = useState(grouped[0]?.[0] || "");
  const [q, setQ] = useState("");
  const clients = grouped.filter(([name]) =>
    name.toLowerCase().includes(q.toLowerCase()),
  );
  const active = grouped.find(([name]) => name === selected) || clients[0];
  const list = active?.[1] || [];
  const download = () =>
    exportExcel(
      `cliente-${(active?.[0] || "rent").replaceAll(" ", "-")}`,
      [
        "Placa",
        "Chasis",
        "Marca",
        "Modelo",
        "Color",
        "Cliente",
        "Identificación",
        "Agencia",
        "Estado",
        "Odómetro km",
        "Última señal",
        "IMEI",
      ],
      vehicleExcelRows(list),
    );
  return (
    <>
      <Title
        title="Clientes y vehículos"
        sub="Consulta cuántos vehículos pertenecen a cada cliente y su estado actual."
        action={
          <button
            className="primary"
            onClick={download}
            disabled={!list.length}
          >
            <Download /> Descargar cliente en Excel
          </button>
        }
      />
      <div className="clients-layout">
        <section className="panel clients-list">
          <div className="client-search">
            <Search />
            <input
              placeholder="Buscar cliente"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {clients.map(([name, cars]) => (
            <button
              className={active?.[0] === name ? "active" : ""}
              key={name}
              onClick={() => setSelected(name)}
            >
              <div>
                <strong>{name}</strong>
                <small>
                  {cars.filter((v) => v.status === "En línea").length} en línea
                  · {cars.filter((v) => v.status === "Sin señal").length} sin
                  señal
                </small>
              </div>
              <b>{cars.length}</b>
            </button>
          ))}
        </section>
        <section className="panel table-wrap client-vehicles">
          <PanelHead
            title={active?.[0] || "Cliente"}
            sub={`${list.length} vehículo${list.length === 1 ? "" : "s"} asignado${list.length === 1 ? "" : "s"}`}
          />
          <table>
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Estado</th>
                <th>Chasis</th>
                <th>Agencia</th>
                <th>Odómetro</th>
                <th>Última señal</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((v) => (
                <tr key={v.id} onClick={() => detail(v)}>
                  <td>
                    <div className="vehicle-cell">
                      <div>
                        <Car />
                      </div>
                      <span>
                        <b>{v.plate}</b>
                        <small>
                          {v.brand} {v.model} · {v.color}
                        </small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={"pill " + statusClass(v.status)}>
                      <i />
                      {v.status}
                    </span>
                  </td>
                  <td>{v.chassis}</td>
                  <td>{v.branch}</td>
                  <td>
                    {v.odometer
                      ? v.odometer.toLocaleString("es-EC") + " km"
                      : "Sin dato"}
                  </td>
                  <td>
                    {v.lastSeen && v.lastSeen !== "Sin telemetría"
                      ? new Date(v.lastSeen).toLocaleString("es-EC")
                      : "Sin dato"}
                  </td>
                  <td>
                    <ChevronRight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
