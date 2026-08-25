import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { resolveCourseImage } from "@/lib/course-images";
import { cn } from "@/lib/utils";
import { BookOpen, PlayCircle, type LucideIcon } from "lucide-react";

type CourseCardProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  imageUrl?: string | null;
  subjectName?: string | null;
  subjectCode?: string | null;
  badge?: string;
  badgeVariant?: "default" | "secondary" | "outline" | "destructive";
  progressPct?: number;
  showProgress?: boolean;
  ctaLabel?: string;
  ctaTo?: string;
  ctaIcon?: LucideIcon;
  onClick?: () => void;
  footer?: React.ReactNode;
  className?: string;
};

/**
 * PW-style course card: large cover image on top, title + meta + action below.
 */
export function CourseCard({
  title,
  subtitle,
  meta,
  imageUrl,
  subjectName,
  subjectCode,
  badge,
  badgeVariant = "secondary",
  progressPct,
  showProgress,
  ctaLabel,
  ctaTo,
  ctaIcon: CtaIcon = PlayCircle,
  onClick,
  footer,
  className,
}: CourseCardProps) {
  const cover = resolveCourseImage({
    imageUrl,
    title,
    subjectName,
    subjectCode,
  });

  const body = (
    <>
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <img
          src={cover}
          alt=""
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const el = e.currentTarget;
            el.onerror = null;
            el.src = resolveCourseImage({ title: "learning" });
          }}
        />
        {badge && (
          <div className="absolute left-3 top-3">
            <Badge variant={badgeVariant} className="shadow-sm backdrop-blur-sm">
              {badge}
            </Badge>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="space-y-1">
          <h3 className="line-clamp-2 text-base font-semibold leading-snug tracking-tight text-foreground">
            {title}
          </h3>
          {subtitle && (
            <p className="line-clamp-1 text-sm text-muted-foreground">{subtitle}</p>
          )}
          {meta && (
            <p className="line-clamp-1 text-xs text-muted-foreground">{meta}</p>
          )}
        </div>

        {showProgress && progressPct != null && (
          <div className="mt-1 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">{Math.round(progressPct)}%</span>
            </div>
            <Progress value={Math.min(100, progressPct)} className="h-1.5" />
          </div>
        )}

        {(ctaLabel || footer) && (
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
            {ctaLabel && ctaTo && (
              <Button asChild size="sm" className="flex-1" onClick={(e) => e.stopPropagation()}>
                <Link to={ctaTo}>
                  <CtaIcon className="mr-1.5 h-4 w-4" />
                  {ctaLabel}
                </Link>
              </Button>
            )}
            {ctaLabel && !ctaTo && (
              <span className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">
                <CtaIcon className="mr-1.5 h-4 w-4" />
                {ctaLabel}
              </span>
            )}
            {footer}
          </div>
        )}
      </div>
    </>
  );

  const shellClass = cn(
    "group flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card text-left shadow-sm transition",
    "hover:border-primary/25 hover:shadow-md",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    className,
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={shellClass}>
        {body}
      </button>
    );
  }

  if (ctaTo && !ctaLabel) {
    return (
      <Link to={ctaTo} className={shellClass}>
        {body}
      </Link>
    );
  }

  return <div className={shellClass}>{body}</div>;
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
      <div className="aspect-[16/9] animate-pulse bg-muted" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

/** Tiny fallback icon block when image is intentionally omitted. */
export function CourseIconFallback({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 to-primary/5",
        className,
      )}
    >
      <BookOpen className="h-10 w-10 text-primary/50" />
    </div>
  );
}
