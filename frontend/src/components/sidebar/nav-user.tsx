import { formatPersonName } from "@/lib/greeting";

export function NavUser({
  user,
}: {
  user: {
    name: string;
    email: string;
    avatar: string;
  };
}) {
  const name = formatPersonName(user.name) || user.name || "User";

  return (
    <div
      className="rounded-2xl border border-sidebar-border/60 bg-sidebar-accent/25 px-3 py-2.5 group-data-[collapsible=icon]:hidden"
      title="Profile"
    >
      <div className="grid text-left text-sm leading-tight">
        <span className="truncate font-semibold text-sidebar-foreground">
          {name}
        </span>
        <span className="truncate text-xs text-sidebar-foreground/70">
          {user.email}
        </span>
      </div>
    </div>
  );
}
