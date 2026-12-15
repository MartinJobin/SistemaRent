

export type Page =
  | "Dashboard"
  | "Mapa en vivo"
  | "Flota"
  | "Clientes"
  | "Alertas"
  | "Mantenimiento"
  | "Reportes"
  | "Accesos"
  | "Detalle";

export type AnalyticsRow = {
  chassis: string;
  plate: string;
  brand: string;
  model: string;
  owner: string;
  agency: string;
  status: string;
  lastSeen: string;
  tripCount: number;
  firstTrip: string | null;
  lastTrip: string | null;
  distanceKm: number;
  durationMs: number;
  startOdometerKm: number | null;
  endOdometerKm: number | null;
  maxSpeedKmh: number;
};
