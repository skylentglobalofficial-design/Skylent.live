"use client";

import * as React from "react";

import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

export function TeamSwitcher({
  teams,
  yearName,
}: {
  teams: {
    name: string;
    /** Lucide (or similar) icon component */
    logo?: React.ElementType;
    /** Image path/URL (e.g. /logo.png) — preferred when set */
    logoSrc?: string;
  }[];
  yearName: string;
}) {
  const activeTeam = teams[0];

  if (!activeTeam) {
    return null;
  }

  const Logo = activeTeam.logo;
  const logoSrc = activeTeam.logoSrc;

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton size="lg" className="cursor-default hover:bg-transparent">
          <div
            className={cn(
              "flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg",
              logoSrc
                ? "bg-transparent"
                : "bg-sidebar-primary text-sidebar-primary-foreground"
            )}
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt=""
                className="size-full object-contain"
              />
            ) : Logo ? (
              <Logo className="size-4" />
            ) : null}
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{activeTeam.name}</span>
            <span className="truncate text-xs text-muted-foreground">{yearName}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
