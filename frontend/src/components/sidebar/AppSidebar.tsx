"use client";

import {
  Settings2,
  School,
  GraduationCap,
  Users,
  LayoutDashboard,
  Banknote,
  BriefcaseBusiness,
  LogOut,
  type LucideIcon,
  BookOpen,
  Award,
  ClipboardList,
  FileText,
  Library,
  CalendarDays,
  UserCheck,
  Layers,
  Building2,
  ScrollText,
  Shield,
  Activity,
  MessageSquare,
  Presentation,
  BadgeCheck,
  Video,
  FlaskConical,
  Wallet,
  History,
  Settings,
  Newspaper,
  Gift,
} from "lucide-react";

import { NavMain } from "@/components/sidebar/nav-main";
import { NavUser } from "@/components/sidebar/nav-user";
import { TeamSwitcher } from "@/components/sidebar/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import type { UserRole } from "@/types";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "@/hooks/AuthProvider";
import { useMemo } from "react";
import { toast } from "sonner";
import { formatPersonName } from "@/lib/greeting";
import { pathAllowedByFeatures } from "@/lib/features";

import { Button } from "@/components/ui/button";
import { ThemeToogle } from "./ThemeToogle";

export interface NavLeaf {
  title: string;
  url?: string;
  icon?: LucideIcon;
  roles?: UserRole[];
  isActive?: boolean;
  items?: NavLeaf[];
}

export interface NavSection {
  /** Uppercase section label like Physics Wallah (LEARN ONLINE, STUDY PACKS, …) */
  label: string;
  roles?: UserRole[];
  items: NavLeaf[];
}

/** Flat, sectioned nav — clean structure inspired by modern edtech sidebars. */
export const sidebardata: { sections: NavSection[] } = {
  sections: [
    {
      label: "Overview",
      items: [
        {
          title: "Dashboard",
          url: "/dashboard",
          icon: LayoutDashboard,
          roles: ["super_admin", "admin", "teacher", "student", "open_student", "parent"],
        },
      ],
    },
    {
      label: "Platform Admin",
      roles: ["super_admin"],
      items: [
        {
          title: "Tenants",
          url: "/platform/colleges",
          icon: Building2,
        },
        {
          title: "Platform Billing",
          url: "/platform/billing",
          icon: Banknote,
        },
        {
          title: "Catalog",
          icon: Presentation,
          items: [
            {
              title: "Programs",
              url: "/platform/programs",
              icon: BookOpen,
            },
            {
              title: "Webinars",
              url: "/platform/webinars",
              icon: Video,
            },
          ],
        },
        {
          title: "Blogs",
          url: "/platform/blogs",
          icon: Newspaper,
        },
        {
          title: "Activity Logs",
          url: "/platform/activity-logs",
          icon: Activity,
        },
        {
          title: "Wallet review",
          url: "/platform/wallet",
          icon: Gift,
        },
      ],
    },
    {
      label: "Learning",
      roles: ["teacher", "student", "open_student", "admin"],
      items: [
        {
          title: "My Subjects",
          url: "/lms/my-subjects",
          icon: BookOpen,
          roles: ["student"],
        },
        {
          title: "My Courses",
          url: "/lms/my-courses",
          icon: Presentation,
          roles: ["teacher", "admin"],
        },
        {
          title: "My Programs",
          url: "/lms/programs",
          icon: BookOpen,
          roles: ["open_student"],
        },
        {
          title: "Virtual Labs",
          url: "/lms/virtual-labs",
          icon: FlaskConical,
          roles: ["student", "open_student"],
        },
        {
          title: "Certificate Courses",
          url: "/lms/certificate-courses",
          icon: Award,
          // College / cert LMS offerings — not public paid programs
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "My Certificates",
          url: "/lms/my-certificates",
          icon: BadgeCheck,
          // Open learners use My Programs; college students keep cert path
          roles: ["student"],
        },
        {
          title: "Webinars",
          url: "/lms/webinars",
          icon: Video,
          roles: ["open_student"],
        },
        {
          title: "Assignments",
          url: "/lms/assignments",
          icon: ClipboardList,
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Exams",
          url: "/lms/exams",
          icon: FileText,
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Marks",
          url: "/lms/marks",
          icon: GraduationCap,
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Feedback",
          url: "/lms/feedback",
          icon: MessageSquare,
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Study Materials",
          url: "/lms/materials",
          icon: Library,
          roles: ["student", "teacher", "admin"],
        },
      ],
    },
    {
      label: "Academics",
      roles: ["admin", "teacher", "student", "parent"],
      items: [
        {
          title: "Academic Setup",
          url: "/academics/setup",
          icon: Layers,
          roles: ["admin"],
        },
        {
          title: "Course Offerings",
          url: "/course-offerings",
          icon: BookOpen,
          roles: ["admin"],
        },
        {
          title: "Classes",
          url: "/classes",
          icon: Building2,
          roles: ["admin"],
        },
        {
          title: "Subjects",
          url: "/subjects",
          icon: Library,
          roles: ["admin"],
        },
        {
          title: "Timetable",
          url: "/timetable",
          icon: CalendarDays,
        },
        {
          title: "Attendance",
          url: "/attendance",
          icon: UserCheck,
        },
      ],
    },
    {
      label: "People",
      roles: ["admin"],
      items: [
        { title: "Students", url: "/users/students", icon: Users },
        {
          title: "Teachers",
          url: "/users/teachers",
          icon: GraduationCap,
        },
        {
          title: "Parents",
          url: "/users/parents",
          icon: Users,
        },
        {
          title: "Admins",
          url: "/users/admins",
          icon: Shield,
        },
      ],
    },
    {
      label: "Account",
      roles: ["open_student"],
      items: [
        {
          title: "Skylent Wallet",
          url: "/account/wallet",
          icon: Wallet,
        },
        {
          title: "Purchase History",
          url: "/account/purchases",
          icon: History,
        },
        {
          title: "Settings",
          url: "/account/settings",
          icon: Settings,
        },
      ],
    },
    {
      label: "Career",
      roles: ["admin", "student"],
      items: [
        {
          title: "Placements",
          url: "/placements",
          icon: BriefcaseBusiness,
        },
      ],
    },
    {
      label: "Finance",
      roles: ["admin"],
      items: [
        {
          title: "Fee Collection",
          url: "/finance/fees",
          icon: Banknote,
        },
      ],
    },
    {
      label: "System",
      roles: ["admin"],
      items: [
        {
          title: "School Settings",
          url: "/settings/general",
          icon: Settings2,
        },
        {
          title: "Portal Content",
          url: "/settings/content",
          icon: ScrollText,
        },
        {
          title: "Academic Years",
          url: "/settings/academic-years",
          icon: CalendarDays,
        },
        {
          title: "Roles & Permissions",
          url: "/settings/roles",
          icon: Shield,
        },
        {
          title: "Activities Log",
          url: "/activity-logs",
          icon: Activity,
          roles: ["admin"],
        },
      ],
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, year, logout: clearAuth } = useAuth();
  const location = useLocation();
  const pathname = location.pathname;
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const navigate = useNavigate();

  const isOpenStudent =
    user?.role === "open_student" || user?.role === "OPEN_STUDENT";

  const userData = {
    name: formatPersonName(user?.name) || user?.name || "User",
    email: user?.email || "",
    avatar: "",
  };

  const organizationName =
    user?.role === "super_admin" || user?.role === "SUPER_ADMIN"
      ? "Skylent Platform"
      : isOpenStudent
      ? "Skylent LMS"
      : user?.organization?.name?.trim() || "Your Institute";

  const teams = useMemo(
    () => [
      isOpenStudent
        ? {
            name: organizationName,
            // Brand mark — same asset as site favicon/logo
            logoSrc: "/favicon.png",
          }
        : {
            name: organizationName,
            logo: School,
          },
    ],
    [organizationName, isOpenStudent],
  );

  // Normalize API enums (SUPER_ADMIN) and UI roles (super_admin) for nav filters
  const userRole = String(user?.role || "student")
    .trim()
    .toLowerCase()
    .replace(/^org_admin$/, "admin")
    .replace(/^faculty$/, "teacher") as UserRole;

  const filteredSections = useMemo(() => {
    const featureKeys = user?.featureKeys;
    const restrictAdmin =
      userRole === "admin" && Array.isArray(featureKeys);

    const leafActive = (item: NavLeaf): boolean => {
      if (item.items?.length) return item.items.some(leafActive);
      return Boolean(
        item.url &&
          (item.url === pathname ||
            (item.url !== "/" && pathname.startsWith(`${item.url}/`))),
      );
    };

    const filterLeaves = (items: NavLeaf[]): NavLeaf[] =>
      items
        .filter((item) => !item.roles || item.roles.includes(userRole))
        .map((item) => {
          const children = item.items ? filterLeaves(item.items) : undefined;
          return { ...item, items: children };
        })
        .filter((item) => {
          if (item.items) return item.items.length > 0;
          if (!restrictAdmin) return true;
          if (item.url === "/dashboard") return true;
          return item.url ? pathAllowedByFeatures(featureKeys, item.url) : true;
        })
        .map((item) => ({
          ...item,
          isActive: leafActive(item),
        }));

    return sidebardata.sections
      .filter((section) => !section.roles || section.roles.includes(userRole))
      .map((section) => ({ ...section, items: filterLeaves(section.items) }))
      .filter((section) => section.items.length > 0);
  }, [pathname, userRole, user?.featureKeys]);

  const logout = async () => {
    try {
      clearAuth();
      navigate("/login", { replace: true });
      toast.success("Logged out successfully");
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Logout failed. Please try again.");
    }
  };

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader className="border-b border-sidebar-border/60">
        <div className="flex items-center gap-1 group-data-[collapsible=icon]:flex-col">
          <div className="min-w-0 flex-1">
            <TeamSwitcher
              teams={teams}
              yearName={
                userRole === "super_admin"
                  ? "Super Admin"
                  : userRole === "open_student"
                  ? "My Learning"
                  : year?.name || "Academic year"
              }
            />
          </div>
          <SidebarTrigger
            className="size-8 shrink-0 rounded-lg text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground group-data-[collapsible=icon]:mt-1"
            title="Toggle sidebar"
          />
        </div>
      </SidebarHeader>
      <SidebarContent className="gap-0 overflow-y-auto px-2 py-3">
        <NavMain sections={filteredSections} />
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border/60 gap-2">
        <div
          className={
            isCollapsed
              ? "flex flex-col items-center gap-2"
              : "flex items-center gap-2 rounded-2xl border border-sidebar-border/70 bg-sidebar-accent/30 p-1.5"
          }
        >
          <Button
            onClick={logout}
            variant="ghost"
            size={isCollapsed ? "icon" : "sm"}
            title="Logout"
            className={
              isCollapsed
                ? "size-9 rounded-xl text-sidebar-foreground/80 hover:bg-red-500/10 hover:text-red-200"
                : "h-9 flex-1 justify-start gap-2 rounded-xl px-3 font-medium text-sidebar-foreground hover:bg-red-500/10 hover:text-red-200"
            }
          >
            <LogOut className="h-4 w-4" />
            {!isCollapsed && <span>Logout</span>}
          </Button>
          <ThemeToogle />
        </div>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
