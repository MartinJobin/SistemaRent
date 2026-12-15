import { useEffect, useState } from "react";
import { signOut } from "@firebase/auth";
import { firebaseAuth } from "../firebase";
import { authService } from "../services/api";
import type { SessionUser } from "../types/api";

export function useSession() {
  const [state, setState] = useState<"loading" | "ready">("loading");
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    Promise.all([
      authService.session(),
      new Promise((resolve) => window.setTimeout(resolve, 1400)),
    ])
      .then(([session]) => setUser(session.user))
      .finally(() => setState("ready"));
  }, []);

  const logout = () =>
    Promise.allSettled([signOut(firebaseAuth), authService.logout()]).finally(() => setUser(null));

  return { state, user, setUser, logout };
}
