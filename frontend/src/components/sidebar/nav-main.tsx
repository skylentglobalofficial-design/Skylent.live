"use client";

import type { LucideIcon } from "lucide-react";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

type NavLeaf = {
  title: string;
  url: string;
  icon?: LucideIcon;
  isActive?: boolean;
};

type NavSection = {
  label: string;
  items: NavLeaf[];
};

/**
 * Sectioned flat nav.
 * On mobile, selecting a tab navigates and closes the drawer.
 */
export function NavMain({ sections }: { sections: NavSection[] }) {
  const { isMobile, setOpenMobile } = useSidebar();

  const closeMobileNav = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <>
      {sections.map((section) => (
        <SidebarGroup key={section.label} className="py-1.5">
          <SidebarGroupLabel className="px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/80">
            {section.label}
          </SidebarGroupLabel>
          <SidebarMenu className="gap-0.5">
            {section.items.map((item) => (
              <SidebarMenuItem key={item.url + item.title}>
                <SidebarMenuButton
                  asChild
                  tooltip={item.title}
                  isActive={item.isActive}
                  className={cn(
                    "h-10 rounded-lg px-2.5 transition-colors md:h-9",
                    "hover:bg-primary/8 hover:text-foreground",
                    item.isActive &&
                      "bg-primary/12 text-primary font-medium shadow-none hover:bg-primary/15 hover:text-primary"
                  )}
                >
                  <Link
                    to={item.url || "/dashboard"}
                    onClick={closeMobileNav}
                  >
                    {item.icon && (
                      <item.icon
                        className={cn(
                          "size-4 shrink-0",
                          item.isActive ? "text-primary" : "text-muted-foreground"
                        )}
                      />
                    )}
                    <span className="truncate">{item.title}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}
