import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Menu, X, LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/AuthProvider";
import { clearAuthSession } from "@/lib/api";
import { getHomeRouteForRole } from "@/lib/roles";
import DynamicLogo from "@/components/DynamicLogo";

// Deep navy public navbar. Always visible, sticky, one consistent height.
const NAV_H = "h-16"; // 64px

const publicLinks = [
  { label: "Home", to: "/" },
  { label: "Programs", to: "/programs" },
  { label: "Webinars", to: "/webinars" },
  { label: "Workshops", to: "/workshops" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const role = (user as any)?.role ?? "guest";

  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  const roleLinks = publicLinks;
  const portalRoute = getHomeRouteForRole(role);
  const roleKey = String(role || "").toLowerCase();
  const portalLabel =
    roleKey === "admin" || roleKey === "super_admin" || roleKey === "org_admin"
      ? "Admin"
      : roleKey === "teacher" || roleKey === "faculty"
        ? "Teacher"
        : roleKey === "organization"
          ? "Organization"
          : roleKey === "open_student"
            ? "My learning"
            : "Learning portal";

  const handleLogout = () => {
    clearAuthSession();
    setUser(null);
    navigate("/");
  };

  const isActive = (to: string) => {
    if (to === "/") return location.pathname === "/";
    const [path, hash] = to.split("#");
    if (hash) return location.pathname === path && location.hash === `#${hash}`;
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 bg-[#050609] border-b border-white/10 ${NAV_H}`}
      role="banner"
    >

      <div className={`container mx-auto px-4 sm:px-6 flex items-center justify-between ${NAV_H} max-w-7xl gap-6`}>
        {/* Brand — always visible */}
        <Link to="/" className="flex items-center shrink-0" aria-label="Skylent Education home">
          <DynamicLogo />
        </Link>

        {/* Desktop nav — centered */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-1 flex-1 justify-center" aria-label="Primary">
          {roleLinks.map((l) => {
            const active = isActive(l.to);
            return (
              <NavLink
                key={l.label}
                to={l.to}
                className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? "text-white bg-white/10 shadow-[0_2px_12px_rgba(255,101,69,0.15)]"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
              >
                {l.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Right-side actions */}
        <div className="flex items-center gap-2">
          {!user ? (
            <Button
              asChild
              size="sm"
              className="hidden md:inline-flex relative items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] px-4.5 py-2 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(255,101,69,0.32)] transition-all duration-300 hover:shadow-[0_14px_40px_rgba(255,101,69,0.45)] hover:scale-[1.03] active:scale-[0.98] border border-white/20 overflow-hidden group cursor-pointer"
            >
              <Link to="/login" className="flex items-center gap-2">
                <LogIn className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                <span>Sign In</span>
              </Link>
            </Button>
          ) : (
            <div className="hidden md:flex items-center gap-2">
              <Button asChild size="sm" className="relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] px-4.5 py-2 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(255,101,69,0.32)] transition-all duration-300 hover:shadow-[0_14px_40px_rgba(255,101,69,0.45)] hover:scale-[1.03] active:scale-[0.98] border border-white/20 cursor-pointer">
                <Link to={portalRoute}>{portalLabel}</Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-white/80 hover:text-white hover:bg-white/10 gap-1.5 rounded-xl border border-white/10 transition-all duration-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </Button>
            </div>
          )}

          <button
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-white hover:bg-white/10"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden absolute inset-x-0 top-16 bg-[#050609]/95 backdrop-blur-xl border-b border-white/10 shadow-2xl transition-all duration-300 animate-in slide-in-from-top-2">
          <nav className="container mx-auto max-w-7xl px-4 py-4 flex flex-col gap-1.5" aria-label="Mobile">
            {roleLinks.map((l) => (
              <NavLink
                key={l.label}
                to={l.to}
                className={({ isActive: a }) =>
                  `px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    a
                      ? "text-white bg-white/10 shadow-[0_2px_12px_rgba(255,101,69,0.15)] border border-white/10"
                      : "text-white/80 hover:text-white hover:bg-white/5"
                  }`
                }
              >
                {l.label}
              </NavLink>
            ))}
            <div className="mt-2 pt-3 border-t border-white/10">
              {!user ? (
                <Button asChild size="lg" className="w-full bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white gap-2 rounded-xl shadow-[0_10px_30px_rgba(255,101,69,0.32)] border border-white/20">
                  <Link to="/login" className="flex items-center justify-center">
                    <LogIn className="w-4 h-4" /> <span>Sign In</span>
                  </Link>
                </Button>
              ) : (
                <div className="grid gap-2.5">
                  <Button asChild size="lg" className="w-full bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white rounded-xl shadow-[0_10px_30px_rgba(255,101,69,0.32)] border border-white/20">
                    <Link to={portalRoute}>{portalLabel}</Link>
                  </Button>
                  <Button
                    size="lg"
                    variant="ghost"
                    className="w-full text-white/80 hover:text-white hover:bg-white/10 gap-2 rounded-xl border border-white/10"
                    onClick={handleLogout}
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </Button>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
