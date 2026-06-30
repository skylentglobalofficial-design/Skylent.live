import { createContext, useState, useEffect, useContext } from "react";
import { api, clearAuthSession, getAuthToken } from "@/lib/api";
import type { academicYear, user } from "@/types";

// 1. Create Context
const AuthContext = createContext<{
  user: user | null;
  setUser: React.Dispatch<React.SetStateAction<user | null>>;
  loading: boolean;
  year: academicYear | null;
}>({
  user: null,
  setUser: () => {},
  loading: true,
  year: null,
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<user | null>(null);
  const [loading, setLoading] = useState(true); // <--- Vital for preventing "flicker"
  const [year, setYear] = useState<academicYear | null>(null);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      if (!getAuthToken()) {
        setUser(null);
        setYear(null);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [profileRes, yearsRes] = await Promise.all([
          api.get("/users/profile"),
          api.get("/academic-years").catch(() => ({ data: { years: [] } })),
        ]);

        if (!mounted) return;

        const years = yearsRes.data.years || [];
        setUser(profileRes.data.user);
        setYear(
          years.find((item: academicYear) => item.isCurrent) || years[0] || null
        );
      } catch (error) {
        console.log(error);
        clearAuthSession();
        if (!mounted) return;
        setUser(null);
        setYear(null);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    bootstrap();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, year }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
