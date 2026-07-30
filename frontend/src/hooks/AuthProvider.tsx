import { createContext, useState, useEffect, useContext, useCallback } from "react";
import { api, clearAuthSession, getAuthToken, normalizeAuthUser } from "@/lib/api";
import type { academicYear, user } from "@/types";

type AuthContextValue = {
  user: user | null;
  setUser: React.Dispatch<React.SetStateAction<user | null>>;
  loading: boolean;
  year: academicYear | null;
  /** After login/register: set user + load academic year without full page reload */
  applySession: (token: string, rawUser: unknown) => Promise<user>;
  refreshSession: () => Promise<void>;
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
  logout: () => {},
});

function shouldSkipAcademicYears(role?: string | null) {
  const r = String(role || "").toLowerCase();
  return r === "open_student" || r === "super_admin";
}

async function fetchCurrentYear(): Promise<academicYear | null> {
  try {
    const yearsRes = await api.get("/academic-years");
    const years = yearsRes.data?.years || yearsRes.data || [];
    const list = Array.isArray(years) ? years : [];
    return (
      list.find((item: academicYear) => item.isCurrent) || list[0] || null
    );
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<user | null>(null);
  const [loading, setLoading] = useState(true);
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

      if (shouldSkipAcademicYears(profileUser?.role)) {
        setYear(null);
      } else {
        setYear(await fetchCurrentYear());
      }
    } catch (error) {
      console.log(error);
      clearAuthSession();
      setUser(null);
      setYear(null);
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
      setYear(await fetchCurrentYear());
    }
    setLoading(false);
    return nextUser;
  }, []);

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
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
