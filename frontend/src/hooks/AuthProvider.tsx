import { createContext, useState, useEffect, useContext, useCallback } from "react";
import {
  api,
  AUTH_USER_KEY,
  clearAuthSession,
  getAuthToken,
  normalizeAuthUser,
} from "@/lib/api";
import type { academicYear, user } from "@/types";

function readCachedUser(): user | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return normalizeAuthUser(JSON.parse(raw)) as user;
  } catch {
    return null;
  }
}

type AuthContextValue = {
  user: user | null;
  setUser: React.Dispatch<React.SetStateAction<user | null>>;
  loading: boolean;
  year: academicYear | null;
  /** After login/register: set user + load academic year without full page reload */
  applySession: (token: string, rawUser: unknown) => Promise<user>;
  refreshSession: () => Promise<void>;
  refreshYear: () => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  setUser: () => {},
  loading: true,
  year: null,
  applySession: async () => {
    throw new Error("AuthProvider not mounted");
  },
  refreshSession: async () => {},
  refreshYear: async () => {},
  logout: () => {},
});

function shouldSkipAcademicYears(role?: string | null) {
  const r = String(role || "").toLowerCase();
  return r === "open_student" || r === "super_admin";
}

function yearsFromResponse(data: unknown): academicYear[] {
  if (Array.isArray(data)) return data as academicYear[];
  if (data && typeof data === "object") {
    const payload = data as { years?: unknown; data?: unknown };
    if (Array.isArray(payload.years)) return payload.years as academicYear[];
    if (Array.isArray(payload.data)) return payload.data as academicYear[];
  }
  return [];
}

async function fetchCurrentYear(): Promise<academicYear | null> {
  try {
    const yearsRes = await api.get("/academic-years");
    const list = yearsFromResponse(yearsRes.data);
    return list.find((item) => item.isCurrent) || list[0] || null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // Hydrate immediately from localStorage so webinar payment → dashboard
  // does not flash logged-out / bounce to /login before profile loads.
  const [user, setUser] = useState<user | null>(() =>
    getAuthToken() ? readCachedUser() : null
  );
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));
  const [year, setYear] = useState<academicYear | null>(null);

  const refreshSession = useCallback(async () => {
    if (!getAuthToken()) {
      setUser(null);
      setYear(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const profileRes = await api.get("/users/profile");
      const profileUser = normalizeAuthUser(
        profileRes.data?.user ?? profileRes.data
      ) as user;
      setUser(profileUser);
      // Keep local cache in sync
      try {
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(profileUser));
      } catch {
        /* ignore quota */
      }

      if (shouldSkipAcademicYears(profileUser?.role)) {
        setYear(null);
      } else {
        setYear(await fetchCurrentYear());
      }
    } catch (error) {
      console.log(error);
      // Only wipe session on hard auth failure (no token / 401). Keep cache if
      // we still have a token — network blips should not force re-login.
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) {
        clearAuthSession();
        setUser(null);
        setYear(null);
      } else {
        const cached = readCachedUser();
        if (cached && !shouldSkipAcademicYears(cached.role)) {
          setYear(await fetchCurrentYear());
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const applySession = useCallback(async (token: string, rawUser: unknown) => {
    // Token must be stored first so subsequent API calls send Authorization
    const { saveAuthSession } = await import("@/lib/api");
    const nextUser = normalizeAuthUser(rawUser) as user;
    saveAuthSession(token, nextUser);
    setUser(nextUser);

    if (shouldSkipAcademicYears(nextUser?.role)) {
      setYear(null);
    } else {
      try {
        setYear(await fetchCurrentYear());
      } catch {
        setYear(null);
      }
    }
    setLoading(false);
    return nextUser;
  }, []);

  const refreshYear = useCallback(async () => {
    const role = user?.role ?? readCachedUser()?.role;
    if (shouldSkipAcademicYears(role)) {
      setYear(null);
      return;
    }
    setYear(await fetchCurrentYear());
  }, [user?.role]);

  const logout = useCallback(() => {
    clearAuthSession();
    setUser(null);
    setYear(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let mounted = true;

    (async () => {
      if (!getAuthToken()) {
        if (mounted) {
          setUser(null);
          setYear(null);
          setLoading(false);
        }
        return;
      }
      await refreshSession();
    })();

    return () => {
      mounted = false;
    };
  }, [refreshSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        year,
        applySession,
        refreshSession,
        refreshYear,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
