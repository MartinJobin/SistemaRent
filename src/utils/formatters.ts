

import { vehicles } from "../data";

export const statusClass = (s: string) =>
  s.toLowerCase().replace("í", "i").replace("ñ", "n").replace(" ", "-");

export const money = (n: number) =>
  new Intl.NumberFormat("es-EC", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

export const maintenanceDue = (item: any) => {
  if (item.status !== "Pendiente") return false;
  const vehicle = vehicles.find((v) => v.plate === item.plate);
  const dueByDate = Boolean(
    item.dueDate &&
      new Date(item.dueDate + "T23:59:59").getTime() <= Date.now(),
  );
  const dueByOdometer = Boolean(
    item.dueOdometer && vehicle && vehicle.odometer >= Number(item.dueOdometer),
  );
  return dueByDate || dueByOdometer;
};

export const durationText = (ms: number) => {
  const min = Math.round(ms / 60000);
  return `${Math.floor(min / 60)} h ${min % 60} min`;
};

export const dateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString("es-EC") : "Sin viajes";
