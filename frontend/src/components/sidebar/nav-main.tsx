"use client";

import { ChevronRight, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type NavLeaf = {
  title: string;
  url?: string;
  icon?: LucideIcon;
  isActive?: boolean;
  items?: NavLeaf[];
};

type NavSection = {
  label: string;
  items: NavLeaf[];
};

/**
 * Sectioned nav with optional nested groups.
 * On mobile, selecting a tab navigates and closes the drawer.
 */
export function NavMain({ sections }: { sections: NavSection[] }) {
  const { isMobile, setOpenMobile, state } = useSidebar();
  const isIconCollapsed = state === "collapsed" && !isMobile;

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
            {section.items.map((item) =>
              item.items?.length ? (
                <NavGroup
                  key={item.title}
                  item={item}
                  isIconCollapsed={isIconCollapsed}
                  closeMobileNav={closeMobileNav}
                />
              ) : (
                <SidebarMenuItem key={(item.url || "") + item.title}>
                  <SidebarMenuButton
                    asChild
                    tooltip={item.title}
                    isActive={item.isActive}
                    className={navButtonClass(item.isActive)}
                  >
                    <Link to={item.url || "/dashboard"} onClick={closeMobileNav}>
                      {item.icon && (
                        <item.icon
                          className={cn(
                            "size-4 shrink-0",
                            item.isActive
                              ? "text-primary"
                              : "text-muted-foreground",
                          )}
                        />
                      )}
                      <span className="truncate">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ),
            )}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </>
  );
}

function NavGroup({
  item,
  isIconCollapsed,
  closeMobileNav,
}: {
  item: NavLeaf;
  isIconCollapsed: boolean;
  closeMobileNav: () => void;
}) {
  if (isIconCollapsed) {
    return (
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              tooltip={item.title}
              isActive={item.isActive}
              className={navButtonClass(item.isActive)}
            >
              {item.icon && (
                <item.icon
                  className={cn(
                    "size-4 shrink-0",
                    item.isActive ? "text-primary" : "text-muted-foreground",
                  )}
                />
              )}
              <span className="truncate">{item.title}</span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="start" className="min-w-44">
            {item.items?.map((child) => (
              <DropdownMenuItem key={child.title} asChild>
                <Link to={child.url || "/dashboard"} onClick={closeMobileNav}>
                  {child.icon && <child.icon className="size-4" />}
                  {child.title}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible asChild defaultOpen={item.isActive} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={item.isActive}
            className={navButtonClass(item.isActive)}
          >
            {item.icon && (
              <item.icon
                className={cn(
                  "size-4 shrink-0",
                  item.isActive ? "text-primary" : "text-muted-foreground",
                )}
              />
            )}
            <span className="truncate">{item.title}</span>
            <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {item.items?.map((child) => (
              <SidebarMenuSubItem key={child.title}>
                <SidebarMenuSubButton
                  asChild
                  isActive={child.isActive}
                  className={cn(
                    child.isActive && "bg-primary/12 text-primary font-medium",
                  )}
                >
                  <Link to={child.url || "/dashboard"} onClick={closeMobileNav}>
                    {child.icon && (
                      <child.icon
                        className={cn(
                          "size-4 shrink-0",
                          child.isActive
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      />
                    )}
                    <span>{child.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

function navButtonClass(isActive?: boolean) {
  return cn(
    "h-10 rounded-lg px-2.5 transition-colors md:h-9",
    "hover:bg-primary/8 hover:text-foreground",
    isActive &&
      "bg-primary/12 text-primary font-medium shadow-none hover:bg-primary/15 hover:text-primary",
  );
}
