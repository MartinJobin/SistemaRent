import { useEffect, useRef, useState } from "react";
import { replaceVehicles, vehicles, type Vehicle } from "../data";
import { fleetService } from "../services/api";

const TELEMETRY_REFRESH_MS = 900_000;

export function useFleet(enabled: boolean) {
  const [selected, setSelected] = useState<Vehicle>(vehicles[0]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [telemetryState, setTelemetryState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const refreshRef = useRef<() => Promise<void>>(async () => undefined);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let telemetryLoading = false;
    let initialTelemetryTimer: number | undefined;

    const applyVehicles = (next: Vehicle[]) => {
      if (cancelled || !next.length) return;
      const previous = new Map(vehicles.map((vehicle) => [vehicle.id, vehicle]));
      const merged = next.map((vehicle) => {
        const last = previous.get(vehicle.id);
        if (vehicle.lat != null && vehicle.lng != null || last?.lat == null || last.lng == null) return vehicle;
        return { ...vehicle, lat: last.lat, lng: last.lng, city: last.city, address: last.address, speed: last.speed, ignition: last.ignition, lastSeen: last.lastSeen, odometer: last.odometer };
      });
      replaceVehicles(merged);
      setSelected((current) => merged.find((vehicle) => vehicle.id === current?.id) || merged[0]);
    };

    const loadTelemetry = async (force = false) => {
      if (cancelled || telemetryLoading || document.visibilityState !== "visible") return;
      telemetryLoading = true;
      setTelemetryState("loading");
      try {
        const data = await fleetService.telemetry(force);
        if (cancelled) return;
        applyVehicles(data.vehicles);
        setLastUpdated(new Date());
        setTelemetryState("ready");
      } catch {
        // El inventario permanece visible si una fuente de telemetría no responde.
        if (!cancelled) setTelemetryState("error");
      } finally {
        telemetryLoading = false;
      }
    };
    refreshRef.current = () => loadTelemetry(true);

    fleetService.list().then((data) => {
      applyVehicles(data.vehicles);
      if (!cancelled) {
        setState("ready");
        initialTelemetryTimer = window.setTimeout(loadTelemetry, 300);
      }
    }).catch(() => { if (!cancelled) setState("error"); });

    const timer = window.setInterval(loadTelemetry, TELEMETRY_REFRESH_MS);
    const onVisibility = () => { if (document.visibilityState === "visible") void loadTelemetry(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      refreshRef.current = async () => undefined;
      if (initialTelemetryTimer) window.clearTimeout(initialTelemetryTimer);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return { selected, setSelected, state, telemetryState, lastUpdated, refreshTelemetry: () => refreshRef.current() };
}
