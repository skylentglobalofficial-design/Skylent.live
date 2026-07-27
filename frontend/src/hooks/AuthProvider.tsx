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
        const profileRes = await api.get("/users/profile");
        if (!mounted) return;

        const profileUser = profileRes.data?.user ?? profileRes.data;
        setUser(profileUser);

        // Open learners have no organization — skip academic-years (would 403)
        const role = String(profileUser?.role || "").toLowerCase();
        const skipYears =
          role === "open_student" || role === "super_admin";

        if (skipYears) {
          setYear(null);
        } else {
          const yearsRes = await api
            .get("/academic-years")
            .catch(() => ({ data: { years: [] } }));
          if (!mounted) return;
          const years = yearsRes.data?.years || yearsRes.data || [];
          const list = Array.isArray(years) ? years : [];
          setYear(
            list.find((item: academicYear) => item.isCurrent) || list[0] || null
          );
        }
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
