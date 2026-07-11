"use client";

import {
  Settings2,
  School,
  GraduationCap,
  Users,
  LayoutDashboard,
  Banknote,
  BriefcaseBusiness,
  type LucideIcon,
  LogOut,
} from "lucide-react";

import { NavMain } from "@/components/sidebar/nav-main";
import { NavUser } from "@/components/sidebar/nav-user";
import { TeamSwitcher } from "@/components/sidebar/team-switcher";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import type { UserRole } from "@/types";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "@/hooks/AuthProvider";
import { useMemo } from "react";
import { toast } from "sonner";
import { clearAuthSession } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ThemeToogle } from "./ThemeToogle";

export interface NavItem {
  title: string;
  url: string; // Used for linking and active state matching
  icon?: LucideIcon;
  isActive?: boolean; // Default open state for collapsibles
  roles?: UserRole[]; // Who can see this section? (undefined = everyone)
  items?: {
    title: string;
    url: string;
    roles?: UserRole[]; // Who can see this specific link?
  }[];
}

export const sidebardata = {
  navMain: [
    {
      // Leaf link — no nested "Dashboard > Dashboard"
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboard,
      isActive: true,
      roles: ["admin", "teacher", "student", "parent"],
    },
    {
      title: "Academics",
      url: "#", // Parent item, no link
      icon: School,
      roles: ["admin", "teacher", "student", "parent"],
      items: [
        {
          title: "Academic Setup",
          url: "/academics/setup",
          roles: ["admin"],
        },
        {
          title: "Course Offerings",
          url: "/course-offerings",
          roles: ["admin"],
        },
        {
          title: "Classes",
          url: "/classes",
          roles: ["admin", "teacher"],
        },
        {
          title: "Subjects",
          url: "/subjects",
          roles: ["admin", "teacher"],
        },
        {
          title: "Timetable",
          url: "/timetable",
          // Everyone needs to see the schedule
        },
        {
          title: "Attendance",
          url: "/attendance",
          // Parents want to see if their kid was present
        },
      ],
    },
    {
      title: "Learning (LMS)",
      url: "#",
      icon: GraduationCap,
      roles: ["teacher", "student", "admin"], // Parents usually don't need deep LMS access
      items: [
        // Student: class work first, then certificates, then tasks
        {
          title: "My Subjects",
          url: "/lms/my-subjects",
          roles: ["student"],
        },
        {
          title: "My Courses",
          url: "/lms/my-courses",
          roles: ["teacher"],
        },
        {
          title: "Certificate Courses",
          url: "/lms/certificate-courses",
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "My Certificates",
          url: "/lms/my-certificates",
          roles: ["student"],
        },
        {
          title: "Assignments",
          url: "/lms/assignments",
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Exams",
          url: "/lms/exams",
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Marks",
          url: "/lms/marks",
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Feedback",
          url: "/lms/feedback",
          roles: ["student", "teacher", "admin"],
        },
        {
          title: "Study Materials",
          url: "/lms/materials",
          roles: ["student", "teacher", "admin"],
        },
      ],
    },
    {
      title: "People",
      url: "#",
      icon: Users,
      roles: ["admin", "teacher"],
      items: [
        { title: "Students", url: "/users/students" },
        {
          title: "Teachers",
          url: "/users/teachers",
          roles: ["admin"], // Only Admin can see other Admins
        },
        {
          title: "Parents",
          url: "/users/parents",
          roles: ["admin"], // Only Admin can see other Admins
        },
        {
          title: "Admins",
          url: "/users/admins",
          roles: ["admin"], // Only Admin can see other Admins
        },
      ],
    },
    {
      title: "Career",
      url: "#",
      icon: BriefcaseBusiness,
      roles: ["admin", "student"],
      items: [{ title: "Placements", url: "/placements" }],
    },
    {
      title: "Finance",
      url: "#",
      icon: Banknote,
      roles: ["admin"],
      items: [
        { title: "Fee Collection", url: "/finance/fees" },
      ],
    },
    {
      title: "System",
      url: "#",
      icon: Settings2,
      roles: ["admin"],
      items: [
        { title: "School Settings", url: "/settings/general" },
        { title: "Portal Content", url: "/settings/content" },
        { title: "Academic Years", url: "/settings/academic-years" },
        { title: "Roles & Permissions", url: "/settings/roles" },
        { title: "Activities Log", url: "/activity-logs", roles: ["admin"] },
      ],
    },
  ] as NavItem[],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, year, setUser } = useAuth();
  const location = useLocation(); // <--- Get current URL
  const pathname = location.pathname; // e.g., "/dashboard/analytics"
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const navigate = useNavigate();

  const userData = {
    name: user?.name || "User",
    email: user?.email || "",
    avatar: "",
  };

  const organizationName =
    user?.organization?.name?.trim() || "Your Institute";

  const teams = useMemo(
    () => [
      {
        name: organizationName,
        logo: School,
      },
    ],
    [organizationName],
  );

  const userRole = (user?.role || "student") as UserRole;

  const filteredNav = useMemo(() => {
    return sidebardata.navMain
      .filter((item) => !item.roles || item.roles.includes(userRole))
      .map((item) => {
        const childItems = item.items
          ?.filter(
            (subItem) => !subItem.roles || subItem.roles.includes(userRole),
          )
          .map((subItem) => ({
            ...subItem,
            isActive:
              subItem.url === pathname ||
              (subItem.url !== "/" && pathname.startsWith(subItem.url + "/")),
          }));

        const isChildActive = childItems?.some((sub) => sub.isActive) ?? false;
        const isMainActive =
          item.url !== "#" &&
          (item.url === pathname ||
            (item.url !== "/" && pathname.startsWith(item.url + "/")));

        return {
          ...item,
          isActive: isMainActive || isChildActive,
          // omit empty submenu so parent becomes a leaf link in NavMain
          items: childItems && childItems.length > 0 ? childItems : undefined,
        };
      })
      // Drop groups that only had role-filtered children and no real url
      .filter((item) => {
        if (item.url && item.url !== "#") return true;
        return (item.items?.length ?? 0) > 0;
      });
  }, [pathname, userRole]);

  const logout = async () => {
    try {
      clearAuthSession();
      setUser(null);
      navigate("/login");
      toast.success("Logged out successfully");
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Logout failed. Please try again.");
    }
  };
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={teams} yearName={year?.name || "Academic year"} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredNav} />
      </SidebarContent>
      <SidebarFooter>
        <div
          className={cn(
            "gap-2",
            isCollapsed ? "flex-row space-y-2" : "flex justify-between",
          )}
        >
          <SidebarMenuItem title="Logout">
            <Button onClick={logout} variant={"ghost"} size="icon-sm">
              <LogOut />
            </Button>
          </SidebarMenuItem>
          <ThemeToogle />
        </div>
        <NavUser user={userData} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
