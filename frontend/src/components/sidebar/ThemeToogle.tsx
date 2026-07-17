import { Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";
import { SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useTheme } from "@/components/provider/theme";

export const ThemeToogle = () => {
  const { setTheme, theme } = useTheme();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const isDark = theme !== "light";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <SidebarMenuItem title={isDark ? "Switch to light theme" : "Switch to dark theme"}>
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        onClick={toggleTheme}
        className={cn(
          "relative inline-flex h-8 w-[68px] shrink-0 items-center rounded-full border p-1 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
          isDark
            ? "border-blue-400/30 bg-[#07142a]"
            : "border-slate-200 bg-slate-100",
          isCollapsed && "w-12"
        )}
      >
        <span
          className={cn(
            "absolute inset-y-1 flex w-6 items-center justify-center rounded-full shadow-sm transition-transform",
            isDark
              ? "translate-x-[34px] bg-blue-500 text-white"
              : "translate-x-0 bg-white text-amber-500",
            isCollapsed && isDark && "translate-x-4"
          )}
        >
          {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </span>
        {!isCollapsed && (
          <span className="flex w-full items-center justify-between px-1.5 text-[11px]">
            <Sun className={cn("h-3.5 w-3.5", isDark ? "text-blue-200/50" : "text-amber-500")} />
            <Moon className={cn("h-3.5 w-3.5", isDark ? "text-blue-100" : "text-slate-400")} />
          </span>
        )}
      </button>
    </SidebarMenuItem>
  );
};
