import type { Vehicle } from "../data";
import type { SessionUser } from "../types/api";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

export const apiFetch = (path: string, init?: RequestInit) => fetch(path, init);

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(path, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || "No fue posible completar la solicitud.", response.status);
  }
  return data as T;
}

export const authService = {
  session: () => apiRequest<{ user: SessionUser | null }>("/api/auth/me"),
  logout: () => apiRequest<{ ok?: boolean }>("/api/auth/logout", { method: "POST" }),
};

export const fleetService = {
  list: () => apiRequest<{ vehicles: Vehicle[] }>("/api/fleet"),
  telemetry: (refresh = false) => apiRequest<{ vehicles: Vehicle[] }>(`/api/fleet/telemetry${refresh ? "?refresh=1" : ""}`),
};
