import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { getHomeRouteForRole } from "@/lib/roles";
import {
  isOpenLearnerRole,
  openLearnerPostAuthPath,
  safeInternalRedirect,
} from "@/lib/learnerFlows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DynamicLogo from "@/components/DynamicLogo";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

const schema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof schema>;

function authErrorMessage(error: unknown, fallback: string) {
  const requestError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return requestError.response?.data?.message || requestError.message || fallback;
}

export default function Login() {
  const { user, loading, applySession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeInternalRedirect(searchParams.get("redirect"));
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  if (user && !loading) {
    const role = (user as { role?: string }).role;
    const home = isOpenLearnerRole(role)
      ? openLearnerPostAuthPath(redirectTo)
      : redirectTo || getHomeRouteForRole(role);
    return <Navigate to={home} replace />;
  }

  const finishLogin = async (auth: { token: string; user: unknown }) => {
    if (!auth?.token || !auth?.user) {
      throw new Error("Invalid sign-in response");
    }
    // Client-side navigate + replace so the browser does not full-reload,
    // and Back does not return to /login (which would bounce to dashboard again).
    const nextUser = await applySession(auth.token, auth.user);
    toast.success("Signed in successfully!");
    const role = nextUser.role;
    const dest = isOpenLearnerRole(role)
      ? openLearnerPostAuthPath(redirectTo)
      : redirectTo || getHomeRouteForRole(role);
    navigate(dest, { replace: true });
  };

  const onSubmit = async (values: FormValues) => {
    try {
      setSubmitting(true);
      const { data: auth } = await api.post("/auth/login", {
        email: values.email,
        password: values.password,
      });
      await finishLogin(auth);
    } catch (error: unknown) {
      toast.error(authErrorMessage(error, "Sign in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = async (idToken: string) => {
    try {
      setSubmitting(true);
      const { data: auth } = await api.post("/auth/google", { idToken });
      await finishLogin(auth);
    } catch (error: unknown) {
      toast.error(authErrorMessage(error, "Google sign-in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-[#050609] p-4 sm:p-6 md:p-10 pt-16 sm:pt-6">
      <AuthBackdrop />

      <div className="mb-6 z-20 sm:absolute sm:top-8 sm:left-8 sm:mb-0">
        <BrandLink />
      </div>

      <div className="relative z-10 w-full max-w-[440px]">
        <section className="animate-reveal-up rounded-[30px] border border-white/10 bg-white/[0.045] p-6 shadow-[0_34px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-8">
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-semibold text-white">
              Sign in to Skylent
            </h1>
            <p className="mt-2 text-sm text-white/55">
              Open learners see only webinars and programs they have paid for.
            </p>
          </div>

          <div className="mb-5 space-y-3">
            <GoogleSignInButton onCredential={onGoogle} text="signin_with" />
            <div className="flex items-center gap-3 text-[11px] text-white/35">
              <span className="h-px flex-1 bg-white/10" />
              or email
              <span className="h-px flex-1 bg-white/10" />
            </div>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white/75">Email address</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                autoComplete="email"
                placeholder="name@example.com"
                className="h-11 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-red-300">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-white/75">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  {...form.register("password")}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-11 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-xs text-red-300">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="h-11 w-full gap-2 rounded-xl bg-[#ff6545] text-white shadow-[0_14px_40px_rgba(255,101,69,0.20)] hover:bg-[#ed5638]"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign in"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>
        </section>

        <div className="animate-reveal-up mt-5 rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3.5 text-center [animation-delay:120ms]">
          <p className="text-xs leading-relaxed text-white/50">
            Joining a webinar?{" "}
            <Link to="/webinars" className="font-medium text-[#ff8068] hover:text-white">
              Register on the webinar page
            </Link>
            {" · "}
            <Link to="/register-open" className="font-medium text-white/60 hover:text-white">
              Create a free account
            </Link>
          </p>
          <p className="mt-2 text-[11px] leading-relaxed text-white/35">
            By signing in you agree to our{" "}
            <Link to="/terms" className="text-white/55 hover:text-[#ff8068]">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/privacy" className="text-white/55 hover:text-[#ff8068]">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}

function BrandLink({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center ${className}`}>
      <DynamicLogo />
    </Link>
  );
}

function AuthBackdrop() {
  return (
    <>
      <div className="sk-source-aurora" aria-hidden="true">
        <span className="sk-source-aurora__orb sk-source-aurora__orb--warm" />
        <span className="sk-source-aurora__orb sk-source-aurora__orb--cool" />
        <span className="sk-source-aurora__beam" />
        <span className="sk-source-aurora__halo" />
        <span className="sk-source-aurora__grid" />
        <span className="sk-source-aurora__fade" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(255,91,61,0.13),transparent_32rem),linear-gradient(180deg,rgba(5,6,9,0.55),#050609)]" />
    </>
  );
}
