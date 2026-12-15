import { useEffect, useState } from "react";
import { replaceVehicles, vehicles, type Vehicle } from "../data";
import { fleetService } from "../services/api";

const TELEMETRY_REFRESH_MS = 300_000;

export function useFleet(enabled: boolean) {
  const [selected, setSelected] = useState<Vehicle>(vehicles[0]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let telemetryLoading = false;
    let initialTelemetryTimer: number | undefined;

    const applyVehicles = (next: Vehicle[]) => {
      if (cancelled || !next.length) return;
      replaceVehicles(next);
      setSelected((current) => next.find((vehicle) => vehicle.id === current?.id) || next[0]);
    };

    const loadTelemetry = async () => {
      if (cancelled || telemetryLoading || document.visibilityState !== "visible") return;
      telemetryLoading = true;
      try {
        const data = await fleetService.telemetry();
        applyVehicles(data.vehicles);
      } catch {
        // El inventario permanece visible si una fuente de telemetría no responde.
      } finally {
        telemetryLoading = false;
      }
    };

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
      if (initialTelemetryTimer) window.clearTimeout(initialTelemetryTimer);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return { selected, setSelected, state };
}
