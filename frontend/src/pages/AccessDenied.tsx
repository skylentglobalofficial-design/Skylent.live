import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import DynamicLogo from "@/components/DynamicLogo";

/** Fallback when a user hits a route they shouldn't — avoids React Router default 404. */
export default function AccessDenied() {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[#050609] p-6">
      <div className="absolute top-8 left-8">
        <Link to="/">
          <DynamicLogo />
        </Link>
      </div>
      <div className="relative z-10 w-full max-w-md rounded-[28px] border border-white/10 bg-white/[0.045] p-8 text-center shadow-xl backdrop-blur-xl">
        <h1 className="text-2xl font-semibold text-white">Access denied</h1>
        <p className="mt-3 text-sm text-white/55">
          You don&apos;t have permission to view this page, or the link is outdated.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button asChild className="rounded-xl bg-[#ff6545] hover:bg-[#ed5638]">
            <Link to="/dashboard">Go to dashboard</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-xl border-white/15 bg-transparent text-white hover:bg-white/10"
          >
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
