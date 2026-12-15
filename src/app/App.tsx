import React, { useState } from "react";
import { LayoutDashboard, Map as MapIcon, Car, TriangleAlert, Wrench, FileChartColumn, Search, Bell, ChevronRight, Menu, X, ArrowUpRight, Download, CalendarDays, Clock3, Fuel, Gauge, MapPin, ShieldCheck, Users, Building2, Database, Radio, Plus, CheckCircle2, CircleDollarSign, PanelLeftClose, RefreshCw } from "lucide-react";
import { vehicles, type Vehicle } from "../data";
import type { Page } from "../types";
import { Splash, NotificationBell } from "../components/ui";
import { Dashboard } from "../pages/DashboardPage";
import { LiveMap } from "../pages/MapPage";
import { Fleet, Clients } from "../pages/FleetPage";
import { Alerts } from "../pages/AlertsPage";
import { MaintenanceCenter } from "../pages/MaintenancePage";
import { Reports } from "../pages/ReportsPage";
import { VehicleDetail } from "../pages/VehicleDetailPage";
import { FirebaseAccessManagement, FirebaseLogin } from "../features/auth/AuthViews";
import { useFleet } from "../hooks/useFleet";
import { useSession } from "../hooks/useSession";

export const menu: [Page, React.ElementType][] = [
  ["Dashboard", LayoutDashboard],
  ["Mapa en vivo", MapIcon],
  ["Flota", Car],
  ["Clientes", Users],
  ["Alertas", TriangleAlert],
  ["Mantenimiento", Wrench],
  ["Reportes", FileChartColumn],
  ["Accesos", Users],
];

export function App() {
  const { state: authState, user: authUser, setUser: setAuthUser, logout } = useSession();
  const { selected, setSelected, state: dataState, telemetryState, lastUpdated, refreshTelemetry } = useFleet(Boolean(authUser));
  const [page, setPage] = useState<Page>("Dashboard");
  const [open, setOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [query, setQuery] = useState("");
  const navigate = (p: Page) => {
    setPage(p);
    setOpen(false);
  };
  const detail = (v: Vehicle) => {
    setSelected(v);
    setPage("Detalle");
  };
  if (authState === "loading") return <Splash />;
  if (!authUser) return <FirebaseLogin onSuccess={setAuthUser} />;
  return (
    <div className={sidebarCollapsed ? "app sidebar-collapsed" : "app"}>
      <aside className={open ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brandmark">
            <Car aria-label="Rent" />
          </div>
          <div>
            <strong>RENT</strong>
          </div>
          <button className="close" onClick={() => setOpen(false)}>
            <X />
          </button>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed((value) => !value)}
            title={sidebarCollapsed ? "Mostrar menú" : "Ocultar menú"}
            aria-label={sidebarCollapsed ? "Mostrar menú" : "Ocultar menú"}
          >
            {sidebarCollapsed ? <ChevronRight /> : <PanelLeftClose />}
          </button>
        </div>
        <nav>
          {menu
            .filter(([n]) => n !== "Accesos" || authUser.role === "admin")
            .map(([n, I]) => (
              <button
                key={n}
                className={
                  page === n || (page === "Detalle" && n === "Flota")
                    ? "active"
                    : ""
                }
                onClick={() => navigate(n)}
              >
                <I />
                <span>{n}</span>
              </button>
            ))}
        </nav>
        <div className="sidefoot" onClick={logout} title="Cerrar sesión">
          <div className="avatar">
            {authUser.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong>{authUser.name}</strong>
            <small>
              {authUser.role === "admin" ? "Administrador" : "Consulta"}
            </small>
          </div>
          <X />
        </div>
      </aside>
      <main>
        <header>
          <button className="hamb" onClick={() => setOpen(true)}>
            <Menu />
          </button>
          <div className="global-search">
            <Search />
            <input
              placeholder="Buscar vehículo, placa o cliente..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const v = vehicles.find((x) =>
                    (x.plate + x.brand + x.driver)
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  );
                  if (v) detail(v);
                }
              }}
            />
            <kbd>⌘ K</kbd>
          </div>
          <div className="header-actions">
            <button
              className="refresh-telemetry"
              onClick={() => void refreshTelemetry()}
              disabled={telemetryState === "loading"}
              title={lastUpdated ? `Última posición: ${lastUpdated.toLocaleTimeString("es-EC")}` : "Actualizar posiciones ahora"}
            >
              <RefreshCw className={telemetryState === "loading" ? "spinning" : ""} />
              <span>{telemetryState === "loading" ? "Actualizando..." : "Actualizar posiciones"}</span>
            </button>
            <NotificationBell goAlerts={() => setPage("Alertas")} />
            <div className="avatar">
              {authUser.name.slice(0, 2).toUpperCase()}
            </div>
            <button className="logout-button" onClick={logout}>
              <X /> Cerrar sesión
            </button>
          </div>
        </header>
        <div className="content">
          {page === "Dashboard" && <Dashboard detail={detail} go={navigate} />}{" "}
          {page === "Mapa en vivo" && <LiveMap detail={detail} />}{" "}
          {page === "Flota" && <Fleet detail={detail} />}{" "}
          {page === "Clientes" && <Clients detail={detail} />}{" "}
          {page === "Alertas" && <Alerts />}{" "}
          {page === "Mantenimiento" && <MaintenanceCenter />}{" "}
          {page === "Reportes" && <Reports />}{" "}
          {page === "Accesos" && <FirebaseAccessManagement />}{" "}
          {page === "Detalle" && (
            <VehicleDetail v={selected} back={() => setPage("Flota")} />
          )}
        </div>
      </main>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
    </div>
  );
}
