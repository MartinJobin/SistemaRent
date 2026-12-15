import React, { useEffect, useMemo, useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles } from "../data";
import { Title } from "../components/ui";
import { apiFetch } from "../services/api";

export function MaintenanceCenter() {
  const [items, setItems] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "success" | "error">("idle");
  const [expanded, setExpanded] = useState("");
  const [filters, setFilters] = useState({
    plate: "",
    client: "",
    chassis: "",
    category: "",
    criticality: "",
    status: "pending",
    mileage: "",
    alertBefore: "1000",
  });
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [form, setForm] = useState({
    type: "Cambio de aceite",
    mode: "odometer",
    dueDate: "",
    interval: "5000",
    notes: "",
  });
  const load = () =>
    apiFetch("/api/maintenance")
      .then((r) => r.json())
      .then((j) => setItems(j.items || []));
  useEffect(() => {
    load();
  }, []);
  const updateMaintenance = async (id: string, action: string, observation = "", extra = {}) => {
    const response = await apiFetch("/api/maintenance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, observation, ...extra }),
    });
    if (!response.ok) throw new Error((await response.json()).error || "No se pudo actualizar");
    await load();
  };
  const complete = async (item: any, current: number) => {
    const kmText = window.prompt("Kilometraje exacto en el que se realizó el mantenimiento:", String(current));
    if (kmText === null) return;
    const performedOdometer = Number(kmText);
    if (!Number.isFinite(performedOdometer) || performedOdometer < 0) return window.alert("Ingresa un kilometraje válido.");
    const serviceLocation = window.prompt("¿Dónde se realizó el mantenimiento? (taller, ciudad o proveedor):", "");
    if (serviceLocation === null) return;
    const observation = window.prompt("Observaciones y trabajos adicionales realizados (ej. cambio de pastillas):", "");
    if (observation === null) return;
    const frequency = Number(item.frequency || (item.dueOdometer ? Number(item.dueOdometer) - Number(item.lastMaintenanceOdometer || current) : 0));
    await updateMaintenance(item.id, "complete", observation, { performedOdometer, serviceLocation, frequency });
    setFilters((value) => ({ ...value, status: "pending" }));
  };
  const notDone = async (id: string) => {
    const observation = window.prompt("Indica por qué NO se realizó el mantenimiento:", "");
    if (!observation?.trim()) return;
    await updateMaintenance(id, "not_done", observation);
  };
  const removeMaintenance = async (id: string) => {
    const observation = window.prompt("Motivo para eliminar este mantenimiento (quedará en el histórico):", "");
    if (!observation?.trim()) return;
    await updateMaintenance(id, "delete", observation);
  };
  const reschedule = async (item: any, current: number) => {
    const intervalText = window.prompt("¿En cuántos kilómetros deseas volver a programarlo?", "5000");
    if (intervalText === null) return;
    const interval = Number(intervalText);
    if (!Number.isFinite(interval) || interval <= 0) return window.alert("Ingresa un intervalo válido mayor que cero.");
    const observation = window.prompt("Motivo u observación de la reprogramación:", "") ?? "";
    await updateMaintenance(item.id, "reschedule", observation, { dueOdometer: current + interval, dueDate: "", frequency: interval, lastMaintenanceOdometer: current });
    setFilters((value) => ({ ...value, status: "pending" }));
  };
  const editMaintenance = async (item: any) => {
    const manager = window.prompt("Gestor principal:", item.manager || "");
    if (manager === null) return;
    const lastMaintenanceDate = window.prompt("Fecha del último mantenimiento (AAAA-MM-DD):", item.lastMaintenanceDate || "");
    if (lastMaintenanceDate === null) return;
    const lastKmText = window.prompt("Kilometraje del último mantenimiento:", String(item.lastMaintenanceOdometer ?? ""));
    if (lastKmText === null) return;
    const frequencyText = window.prompt("Frecuencia de mantenimiento en kilómetros:", String(item.frequency ?? 5000));
    if (frequencyText === null) return;
    const lastMaintenanceOdometer = Number(lastKmText);
    const routineText = window.prompt("Ultima rutina realizada (kilometros de la rutina):", String(item.lastRoutine ?? item.lastMaintenanceOdometer ?? ""));
    if (routineText === null) return;
    const lastRoutine = Number(routineText);
    const frequency = Number(frequencyText);
    if (!Number.isFinite(lastMaintenanceOdometer) || lastMaintenanceOdometer < 0 || !Number.isFinite(frequency) || frequency <= 0) {
      return window.alert("Kilometraje o frecuencia no válidos.");
    }
    if (!Number.isFinite(lastRoutine) || lastRoutine < 0) return window.alert("La rutina no es valida.");
    await updateMaintenance(item.id, "edit", "Datos base editados manualmente", { manager, lastMaintenanceDate, lastMaintenanceOdometer, lastRoutine, frequency });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targets = vehicles.filter((v) => selected.includes(v.plate));
    if (!targets.length) return;
    setSaveState("saving");
    try {
      await Promise.all(
        targets.map(async (v) => {
          const response = await apiFetch("/api/maintenance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plate: v.plate,
            chassis: v.chassis,
            type: form.type,
            dueDate: form.mode !== "odometer" ? form.dueDate : "",
            dueOdometer:
              form.mode !== "date"
                ? Number(v.odometer || 0) + Number(form.interval || 0)
                : null,
            frequency: form.mode !== "date" ? Number(form.interval || 0) : null,
            lastMaintenanceOdometer: Number(v.odometer || 0),
            notes: form.notes,
          }),
          });
          if (!response.ok) throw new Error("No se pudo guardar el mantenimiento");
          return response.json();
        }),
      );
      await load();
      setSelected([]);
      setShowCreate(false);
      setFilters((current) => ({ ...current, status: "pending" }));
      setSaveState("success");
      window.setTimeout(() => setSaveState("idle"), 4000);
    } catch {
      setSaveState("error");
    }
  };
  const rows = items.map((item) => {
    const vehicle = vehicles.find((v) => v.plate === item.plate);
    const telemetryOdometer = Number(vehicle?.odometer || 0);
    const current = telemetryOdometer > 0
      ? telemetryOdometer
      : Number(item.lastMaintenanceOdometer || 0);
    const remaining = item.dueOdometer
      ? Number(item.dueOdometer) - current
      : null;
    const days = item.dueDate
      ? Math.ceil(
          (new Date(item.dueDate + "T23:59:59").getTime() - Date.now()) /
            86400000,
        )
      : null;
    const overdue =
      item.status === "Pendiente" &&
      ((remaining !== null && remaining <= 0) || (days !== null && days < 0));
    const upcoming =
      item.status === "Pendiente" &&
      !overdue &&
      ((remaining !== null && remaining <= Number(filters.alertBefore || 0)) ||
        (days !== null && days <= 30));
    const state =
      item.status === "Completado"
        ? "completed"
        : item.status === "No realizado"
          ? "not-done"
          : item.status === "Eliminado"
            ? "deleted"
        : overdue
          ? "overdue"
          : upcoming
            ? "upcoming"
            : "scheduled";
    const criticality =
      overdue ||
      (upcoming &&
        ((remaining !== null && remaining <= 250) ||
          (days !== null && days <= 7)))
        ? "high"
        : upcoming
          ? "medium"
          : "low";
    return { item, vehicle, current, remaining, days, state, criticality };
  });
  const visible = rows.filter(
    ({ item, vehicle, state, criticality, current }) => {
      const stateOk =
        filters.status === "pending"
          ? ["scheduled", "upcoming", "overdue"].includes(state)
          : !filters.status || state === filters.status;
      const km = Number(filters.mileage || 0);
      return (
        item.plate.toLowerCase().includes(filters.plate.toLowerCase()) &&
        (vehicle?.driver || "")
          .toLowerCase()
          .includes(filters.client.toLowerCase()) &&
        item.chassis.toLowerCase().includes(filters.chassis.toLowerCase()) &&
        (!filters.category || item.type === filters.category) &&
        (!filters.criticality || criticality === filters.criticality) &&
        stateOk &&
        (!filters.mileage || (current >= km && current < km + 5000))
      );
    },
  );
  const categories = [...new Set(items.map((x) => String(x.type)))];
  const choices = vehicles.filter((v) =>
    `${v.plate} ${v.brand} ${v.model} ${v.chassis}`
      .toLowerCase()
      .includes(vehicleSearch.toLowerCase()),
  );
  const clear = () =>
    setFilters({
      plate: "",
      client: "",
      chassis: "",
      category: "",
      criticality: "",
      status: "pending",
      mileage: "",
      alertBefore: "1000",
    });
  const labels: Record<string, string> = {
    overdue: "Vencido",
    upcoming: "Próximo",
    scheduled: "Programado",
    completed: "Completado",
    "not-done": "No realizado",
    deleted: "Eliminado",
  };
  const exportMaintenance = () => {
    const csv = [
      ["Placa", "Chasis", "Cliente", "Vehículo", "Gestor principal", "Último mantenimiento", "Último km", "Última rutina", "Frecuencia", "Mantenimiento", "Estado", "Odómetro actual", "Próxima rutina", "Kilómetros restantes", "Km realizado", "Lugar realizado", "Fecha objetivo", "Notas", "Trabajos/observaciones", "Creado", "Completado"],
      ...rows.map(({ item, vehicle, current, remaining, state }) => [item.plate, item.chassis, vehicle?.driver || item.client || "", vehicle ? `${vehicle.brand} ${vehicle.model}` : `${item.brand || ""} ${item.model || ""}`.trim(), item.manager || "", item.lastMaintenanceDate || "", item.lastMaintenanceOdometer ?? "", item.lastRoutine ?? "", item.frequency ?? "", item.type, labels[state], current, item.dueOdometer || "", remaining ?? "", item.performedOdometer ?? "", item.serviceLocation || "", item.dueDate || "", item.notes || "", item.closingObservation || "", item.createdAt || "", item.closedAt || ""]),
    ].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    link.download = `mantenimientos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const exportVehicleHistory = (plate: string) => {
    const vehicleRows = rows.filter(({ item }) => item.plate === plate);
    const csv = [
      ["Placa", "Fecha del mantenimiento", "Kilometraje realizado", "Rutina", "Tipo", "Estado", "Lugar", "Observaciones", "Frecuencia", "Proxima rutina"],
      ...vehicleRows.map(({ item, state }) => [item.plate, item.closedAt || item.lastMaintenanceDate || "", item.performedOdometer ?? item.lastMaintenanceOdometer ?? "", item.lastRoutine ?? "", item.type, labels[state], item.serviceLocation || "", item.closingObservation || item.notes || "", item.frequency ?? "", item.dueOdometer ?? ""]),
    ].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }));
    link.download = `historial-mantenimiento-${plate}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <div className="maintenance-center">
      <Title
        title="Mantenimiento"
        sub="Control preventivo basado en fecha y vehicle.mileage."
        action={
          <div className="maintenance-title-actions">
            <button className="secondary" onClick={exportMaintenance}>
              <Download /> Exportar CSV
            </button>
            <button className="primary" onClick={() => setShowCreate(!showCreate)}>
              <Plus /> Nuevo mantenimiento
            </button>
          </div>
        }
      />
      {saveState === "success" && (
        <div className="maintenance-feedback success">
          <CheckCircle2 /> Mantenimiento guardado. Ya aparece en el plan con su kilometraje restante.
        </div>
      )}
      {saveState === "error" && (
        <div className="maintenance-feedback error">
          <TriangleAlert /> No se pudo guardar. Revisa la conexión e inténtalo nuevamente.
        </div>
      )}
      {showCreate && (
        <form className="panel maintenance-create" onSubmit={submit}>
          <div className="vehicle-picker">
            <label>Seleccionar uno o varios vehículos</label>
            <div className="client-search">
              <Search />
              <input
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                placeholder="Placa, marca, modelo o chasis"
              />
            </div>
            <div className="vehicle-options">
              {choices.slice(0, 80).map((v) => (
                <label
                  key={v.id}
                  className={selected.includes(v.plate) ? "selected" : ""}
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(v.plate)}
                    onChange={() =>
                      setSelected((s) =>
                        s.includes(v.plate)
                          ? s.filter((x) => x !== v.plate)
                          : [...s, v.plate],
                      )
                    }
                  />
                  <span>
                    <b>{v.plate}</b>
                    <small>
                      {v.brand} {v.model} · {v.odometer.toLocaleString("es-EC")}{" "}
                      km
                    </small>
                  </span>
                </label>
              ))}
            </div>
            <small>{selected.length} vehículos seleccionados</small>
          </div>
          <div className="maintenance-fields">
            <label>
              Tipo
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option>Cambio de aceite</option>
                <option>Filtros</option>
                <option>Frenos</option>
                <option>Neumáticos</option>
                <option>Revisión general</option>
                <option>Matrícula / documentos</option>
              </select>
            </label>
            <label>
              Recordatorio por
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
              >
                <option value="odometer">Odómetro</option>
                <option value="date">Fecha</option>
                <option value="both">Fecha y odómetro</option>
              </select>
            </label>
            {form.mode !== "date" && (
              <label>
                Intervalo desde odómetro actual
                <input
                  type="number"
                  min="1"
                  value={form.interval}
                  onChange={(e) =>
                    setForm({ ...form, interval: e.target.value })
                  }
                />
              </label>
            )}
            {form.mode !== "odometer" && (
              <label>
                Fecha objetivo
                <input
                  type="date"
                  required
                  value={form.dueDate}
                  onChange={(e) =>
                    setForm({ ...form, dueDate: e.target.value })
                  }
                />
              </label>
            )}
            <label>
              Notas
              <input
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </label>
            <button className="primary" disabled={!selected.length || saveState === "saving"}>
              {saveState === "saving"
                ? "Guardando..."
                : `Guardar ${selected.length || ""} recordatorio${selected.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </form>
      )}
      <section className="maintenance-query panel">
        <div className="maintenance-query-head">
          <div>
            <h2>Mantenimientos por vehículo</h2>
            <p>
              Filtra la flota y revisa próximos, vencidos, programados o
              completados.
            </p>
          </div>
          <span>
            <Wrench /> {visible.length} resultados
          </span>
        </div>
        <div className="maintenance-filter-grid">
          <label>
            Placa
            <input
              value={filters.plate}
              onChange={(e) =>
                setFilters({ ...filters, plate: e.target.value })
              }
              placeholder="Ej. PFJ5962"
            />
          </label>
          <label>
            Cliente
            <input
              value={filters.client}
              onChange={(e) =>
                setFilters({ ...filters, client: e.target.value })
              }
            />
          </label>
          <label>
            Chasis
            <input
              value={filters.chassis}
              onChange={(e) =>
                setFilters({ ...filters, chassis: e.target.value })
              }
            />
          </label>
          <label>
            Categoría
            <select
              value={filters.category}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value })
              }
            >
              <option value="">Todas</option>
              {categories.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Criticidad
            <select
              value={filters.criticality}
              onChange={(e) =>
                setFilters({ ...filters, criticality: e.target.value })
              }
            >
              <option value="">Todas</option>
              <option value="high">Alta</option>
              <option value="medium">Media</option>
              <option value="low">Baja</option>
            </select>
          </label>
          <label>
            Estado
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
            >
              <option value="pending">Todos los pendientes</option>
              <option value="upcoming">Próximos</option>
              <option value="overdue">Vencidos</option>
              <option value="scheduled">Programados</option>
              <option value="completed">Completados</option>
              <option value="not-done">No realizados</option>
              <option value="deleted">Eliminados</option>
              <option value="">Todos</option>
            </select>
          </label>
          <label>
            Rango de kilometraje
            <select
              value={filters.mileage}
              onChange={(e) =>
                setFilters({ ...filters, mileage: e.target.value })
              }
            >
              <option value="">Todos</option>
              {[
                0, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000, 45000,
                50000, 75000, 100000,
              ].map((x) => (
                <option value={x} key={x}>
                  {x.toLocaleString("es-EC")}–
                  {(x + 4999).toLocaleString("es-EC")} km
                </option>
              ))}
            </select>
          </label>
          <label>
            Alertar antes de
            <input
              type="number"
              min="0"
              value={filters.alertBefore}
              onChange={(e) =>
                setFilters({ ...filters, alertBefore: e.target.value })
              }
            />
            <small>kilómetros</small>
          </label>
          <button
            type="button"
            className="secondary maintenance-clear"
            onClick={clear}
          >
            <X /> Limpiar
          </button>
        </div>
      </section>
      <section className="panel maintenance-results">
        <div className="maintenance-results-head">
          <div>
            <span>PLAN DE MANTENIMIENTO</span>
            <h2>
              {visible.length} vehículo{visible.length === 1 ? "" : "s"}
            </h2>
          </div>
          <div className="maintenance-legend">
            <i className="overdue" /> Vencido <i className="upcoming" /> Próximo{" "}
            <i className="scheduled" /> Programado
          </div>
        </div>
        <div className="maintenance-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Estado</th>
                <th>Placa / cliente</th>
                <th>Vehículo</th>
                <th>Odómetro</th>
                <th>Última rutina</th>
                <th>Kilometraje restante</th>
                <th>Mantenimiento</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.map(
                ({
                  item,
                  vehicle,
                  current,
                  remaining,
                  days,
                  state,
                  criticality,
                }) => (
                  <React.Fragment key={item.id}>
                    <tr>
                      <td>
                        <span className={`maintenance-state ${state}`}>
                          {labels[state]}
                        </span>
                        <small className={`criticality ${criticality}`}>
                          {remaining !== null
                            ? remaining <= 0
                              ? `${Math.abs(remaining).toLocaleString("es-EC")} km vencido`
                              : `faltan ${remaining.toLocaleString("es-EC")} km`
                            : days !== null
                              ? days < 0
                                ? `${Math.abs(days)} días vencido`
                                : `faltan ${days} días`
                              : "Sin objetivo"}
                        </small>
                      </td>
                      <td>
                        <b>{item.plate}</b>
                        <small>
                          {vehicle?.driver || item.client || "Cliente no identificado"}
                        </small>
                      </td>
                      <td>
                        <span>
                          {vehicle
                            ? `${vehicle.brand} ${vehicle.model}`
                            : `${item.brand || ""} ${item.model || ""}`.trim() || "Vehículo no encontrado"}
                        </span>
                        <small>{item.chassis}</small>
                      </td>
                      <td>
                        <b>{current.toLocaleString("es-EC")} km</b>
                        <small>vehicle.mileage actual</small>
                      </td>
                      <td>
                        <b>{item.lastRoutine != null ? `${Number(item.lastRoutine).toLocaleString("es-EC")} km` : "Sin registro"}</b>
                        <small>{item.lastMaintenanceDate ? new Date(item.lastMaintenanceDate + "T00:00:00").toLocaleDateString("es-EC") : "Sin fecha"}</small>
                      </td>
                      <td>
                        {remaining !== null ? (
                          <b className={`maintenance-remaining ${remaining <= 0 ? "overdue" : ""}`}>
                            {remaining <= 0
                              ? `${Math.abs(remaining).toLocaleString("es-EC")} km vencido`
                              : `Faltan ${remaining.toLocaleString("es-EC")} km`}
                          </b>
                        ) : (
                          <span>No aplica</span>
                        )}
                        {item.dueOdometer && (
                          <small>Meta: {Number(item.dueOdometer).toLocaleString("es-EC")} km</small>
                        )}
                      </td>
                      <td>
                        <b>{item.type}</b>
                        <small>
                          {item.dueOdometer
                            ? `Objetivo ${Number(item.dueOdometer).toLocaleString("es-EC")} km`
                            : item.dueDate
                              ? `Fecha ${new Date(item.dueDate + "T00:00:00").toLocaleDateString("es-EC")}`
                              : "Sin objetivo"}
                        </small>
                      </td>
                      <td>
                        <div className="maintenance-actions">
                          {item.status === "Pendiente" && (
                            <>
                              <button className="maintenance-done" onClick={() => complete(item, current)}>
                                <CheckCircle2 /> Completar
                              </button>
                              <button className="secondary maintenance-not-done" onClick={() => notDone(item.id)}>
                                No realizado
                              </button>
                              <button className="secondary" onClick={() => reschedule(item, current)}>
                                Reprogramar
                              </button>
                              <button className="secondary maintenance-delete" onClick={() => removeMaintenance(item.id)}>
                                Eliminar
                              </button>
                            </>
                          )}
                          {item.status !== "Pendiente" && item.status !== "Eliminado" && (
                            <button className="secondary" onClick={() => reschedule(item, current)}>
                              Reprogramar
                            </button>
                          )}
                          <button
                            className="secondary"
                            onClick={() =>
                              setExpanded(expanded === item.id ? "" : item.id)
                            }
                          >
                            {expanded === item.id ? "Cerrar" : "Detalle"}
                          </button>
                          <button className="secondary" onClick={() => editMaintenance(item)}>
                            Editar
                          </button>
                          <button className="secondary" onClick={() => exportVehicleHistory(item.plate)}>
                            <Download /> Historial
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expanded === item.id && (
                      <tr className="maintenance-detail-row">
                        <td colSpan={8}>
                          <div>
                            <span>
                              <b>Notas</b>
                              {item.notes || "Sin notas"}
                            </span>
                            <span>
                              <b>Fecha programada</b>
                              {item.dueDate
                                ? new Date(
                                    item.dueDate + "T00:00:00",
                                  ).toLocaleDateString("es-EC")
                                : "No aplica"}
                            </span>
                            <span>
                              <b>Estado de señal</b>
                              {vehicle?.status || "Sin dato"}
                            </span>
                            <span>
                              <b>Última posición</b>
                              {vehicle?.city || "Sin ubicación"}
                            </span>
                            <span>
                              <b>Observación de cierre</b>
                              {item.closingObservation || "Sin observación"}
                            </span>
                            <span>
                              <b>Realizado en</b>
                              {item.performedOdometer != null
                                ? `${Number(item.performedOdometer).toLocaleString("es-EC")} km · ${item.serviceLocation || "Lugar no indicado"}`
                                : "Aún no completado"}
                            </span>
                            <span>
                              <b>Mantenimientos completados del vehículo</b>
                              {items.filter((record) => record.plate === item.plate && record.status === "Completado").length}
                            </span>
                            <span>
                              <b>Gestor principal</b>
                              {item.manager || "Sin gestor"}
                            </span>
                            <span>
                              <b>Último mantenimiento</b>
                              {item.lastMaintenanceDate
                                ? new Date(item.lastMaintenanceDate + "T00:00:00").toLocaleDateString("es-EC")
                                : "Sin fecha"}
                            </span>
                            <span>
                              <b>Último km / frecuencia</b>
                              {item.lastMaintenanceOdometer != null
                                ? `${Number(item.lastMaintenanceOdometer).toLocaleString("es-EC")} km + ${Number(item.frequency || 0).toLocaleString("es-EC")} km`
                                : "Sin datos base"}
                            </span>
                            <span>
                              <b>Última rutina</b>
                              {item.lastRoutine != null
                                ? `${Number(item.lastRoutine).toLocaleString("es-EC")} km`
                                : "Sin rutina registrada"}
                            </span>
                            <span className="maintenance-history">
                              <b>Histórico de acciones</b>
                              {(item.history || []).length
                                ? item.history.map((event: any, index: number) => (
                                    <small key={`${event.at}-${index}`}>
                                      {new Date(event.at).toLocaleString("es-EC")} · {event.action}
                                      {event.observation ? ` · ${event.observation}` : ""}
                                    </small>
                                  ))
                                : "Registro anterior sin eventos detallados"}
                            </span>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ),
              )}
            </tbody>
          </table>
          {!visible.length && (
            <div className="maintenance-empty">
              <Wrench />
              <h3>No hay mantenimientos con estos filtros</h3>
              <p>Ajusta el estado, kilometraje o alerta anticipada.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
