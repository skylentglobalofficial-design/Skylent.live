import { cn } from "@/lib/utils";

type AuroraBackdropProps = {
  className?: string;
  compact?: boolean;
  showGrid?: boolean;
};

/**
 * A restrained, CSS-only motion system for Skylent's public experience.
 * It adds depth without shipping a heavy video, canvas runtime or fake AI art.
 */
export default function AuroraBackdrop({
  className,
  compact = false,
  showGrid = true,
}: AuroraBackdropProps) {
  return (
    <div
      className={cn("sk-aurora pointer-events-none absolute inset-0 overflow-hidden", className)}
      aria-hidden="true"
    >
      <div className="sk-aurora__orb sk-aurora__orb--warm" />
      <div className="sk-aurora__orb sk-aurora__orb--cool" />
      <div className="sk-aurora__beam" />
      {!compact && <div className="sk-aurora__halo" />}
      {showGrid && <div className="sk-aurora__grid" />}
      <div className="sk-aurora__fade" />
    </div>
  );
}
