import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/ui/sidebar";
import { useTheme } from "@/components/provider/theme";

export const ThemeToogle = () => {
  const { setTheme, theme } = useTheme();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  // Resolve "system" against OS preference so light mode UI matches reality
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      className={cn(
        "relative inline-flex h-9 w-[70px] shrink-0 items-center rounded-full border p-1 transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
        isDark
          ? "border-[#ff6545]/30 bg-[#140b0d]"
          : "border-slate-200 bg-slate-100",
        isCollapsed && "w-9 justify-center"
      )}
    >
      <span
        className={cn(
          "absolute inset-y-1 flex w-7 items-center justify-center rounded-full shadow-sm transition-transform",
          isDark
            ? "translate-x-[33px] bg-[#ff6545] text-white"
            : "translate-x-0 bg-white text-amber-500",
          isCollapsed && "static translate-x-0"
        )}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </span>
      {!isCollapsed && (
        <span className="flex w-full items-center justify-between px-1.5 text-[11px]">
          <Sun className={cn("h-3.5 w-3.5", isDark ? "text-white/50" : "text-amber-500")} />
          <Moon className={cn("h-3.5 w-3.5", isDark ? "text-white" : "text-slate-400")} />
        </span>
      )}
    </button>
  );
};
