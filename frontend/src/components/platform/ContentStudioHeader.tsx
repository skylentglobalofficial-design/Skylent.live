import type { ReactNode } from "react";
import { BookOpen, Newspaper, Sparkles, Video } from "lucide-react";
import { Link } from "react-router";
import { cn } from "@/lib/utils";

type ContentArea = "programs" | "webinars" | "blogs";

const areas: {
  key: ContentArea;
  label: string;
  href: string;
  icon: typeof BookOpen;
}[] = [
  {
    key: "programs",
    label: "Programs",
    href: "/platform/programs",
    icon: BookOpen,
  },
  {
    key: "webinars",
    label: "Webinars",
    href: "/platform/webinars",
    icon: Video,
  },
  {
    key: "blogs",
    label: "Blogs",
    href: "/platform/blogs",
    icon: Newspaper,
  },
];

export function ContentStudioHeader({
  active,
  title,
  description,
  actions,
}: {
  active: ContentArea;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_88%_0%,rgba(255,101,69,0.13),transparent_34%)]" />
      <div className="relative p-5 sm:px-6 sm:py-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              <Sparkles className="h-3.5 w-3.5" /> Content studio
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {title}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-6 text-muted-foreground">
              {description}
            </p>
          </div>
          {actions ? (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {actions}
            </div>
          ) : null}
        </div>

        <nav aria-label="Content management" className="mt-4 flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-background/45 p-1">
          {areas.map((area) => {
            const Icon = area.icon;
            const selected = area.key === active;
            return (
              <Link
                key={area.key}
                to={area.href}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "group inline-flex min-w-max items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all",
                  selected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                {area.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
