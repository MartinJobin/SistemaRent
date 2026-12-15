import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip, useMap } from "react-leaflet";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose } from "lucide-react";
import { vehicles, type Vehicle } from "../data";
import { Title } from "../components/ui";

export const markerColor = (s: string) =>
  s === "En línea" || s === "Disponible"
    ? "#16a36a"
    : s === "Alquilado"
      ? "#6d5ce7"
      : s === "Mantenimiento"
        ? "#f59e0b"
        : "#ef4444";

function FitFleetOnce({ fleet, maxZoom }: { fleet: Array<Vehicle & { lat: number; lng: number }>; maxZoom: number }) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current || !fleet.length) return;
    fitted.current = true;
    if (fleet.length === 1) map.setView([fleet[0].lat, fleet[0].lng], maxZoom);
    else map.fitBounds(fleet.map((vehicle) => [vehicle.lat, vehicle.lng] as [number, number]), { padding: [28, 28], maxZoom });
  }, [fleet, map, maxZoom]);
  return null;
}

export function MiniMap({ detail }: { detail: (v: Vehicle) => void }) {
  const located = vehicles.filter(
    (vehicle): vehicle is Vehicle & { lat: number; lng: number } =>
      Number.isFinite(vehicle.lat) && Number.isFinite(vehicle.lng),
  );
  return (
    <MapContainer
      center={[-2.164, -79.895]}
      zoom={12}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <FitFleetOnce fleet={located} maxZoom={12} />
      <Markers detail={detail} />
    </MapContainer>
  );
}

export function Markers({ detail }: { detail: (v: Vehicle) => void }) {
  return (
    <>
      {vehicles
        .filter(
          (v): v is Vehicle & { lat: number; lng: number } =>
            v.lat !== null && v.lng !== null,
        )
        .map((v) => (
          <CircleMarker
            key={v.id}
            center={[v.lat, v.lng]}
            radius={9}
            pathOptions={{
              color: "white",
              weight: 3,
              fillColor: markerColor(v.status),
              fillOpacity: 1,
            }}
          >
            <Tooltip
              permanent
              direction="top"
              offset={[0, -10]}
              opacity={1}
              className="plate-label"
            >
              {v.plate}
            </Tooltip>
            <Popup>
              <div className="popup">
                <b>{v.plate}</b>
                <span>
                  {v.brand} {v.model}
                </span>
                <small>
                  {v.status} ·{" "}
                  {v.lastSeen && v.lastSeen !== "Sin telemetría"
                    ? new Date(v.lastSeen).toLocaleString("es-EC")
                    : "Sin señal"}
                </small>
                <button onClick={() => detail(v)}>Ver vehículo</button>
              </div>
            </Popup>
          </CircleMarker>
        ))}
    </>
  );
}

export function LiveMap({ detail }: { detail: (v: Vehicle) => void }) {
  const located = vehicles.filter(
    (v): v is Vehicle & { lat: number; lng: number } =>
      v.lat !== null && v.lng !== null,
  );
  return (
    <>
      <Title
        title="Mapa en vivo"
        sub="Ubicación, placa y estado de los vehículos conectados a Traccar"
      />
      <section className="live-map">
        <MapContainer center={[-2.164, -79.895]} zoom={12} zoomControl={true}>
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitFleetOnce fleet={located} maxZoom={14} />
          {located.map((v) => (
            <CircleMarker
              key={v.id}
              center={[v.lat, v.lng]}
              radius={10}
              pathOptions={{
                color: "white",
                weight: 3,
                fillColor: markerColor(v.status),
                fillOpacity: 1,
              }}
            >
              <Tooltip
                permanent
                direction="top"
                offset={[0, -11]}
                opacity={1}
                className="plate-label"
              >
                {v.plate}
              </Tooltip>
              <Popup>
                <div className="popup">
                  <b>{v.plate}</b>
                  <span>
                    {v.brand} {v.model}
                  </span>
                  <small>
                    {v.status} · {v.speed} km/h
                  </small>
                  <p>
                    {v.lastSeen && v.lastSeen !== "Sin telemetría"
                      ? `Última señal: ${new Date(v.lastSeen).toLocaleString("es-EC")}`
                      : "Sin telemetría"}
                  </p>
                  <button onClick={() => detail(v)}>Ver vehículo</button>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
        <div className="floating-count">
          <Radio />
          <div>
            <strong>{located.length} ubicaciones</strong>
            <span>Actualización automática cada 15 minutos</span>
          </div>
        </div>
      </section>
    </>
  );
}
