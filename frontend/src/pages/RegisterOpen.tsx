import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Eye, EyeOff } from "lucide-react";

import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";
import { openLearnerPostAuthPath, safeInternalRedirect } from "@/lib/learnerFlows";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DynamicLogo from "@/components/DynamicLogo";

const schema = z
  .object({
    name: z.string().min(2, "Name is required"),
    email: z.string().email("Invalid email"),
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type FormValues = z.infer<typeof schema>;

function registrationErrorMessage(error: unknown) {
  const requestError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return (
    requestError.response?.data?.message ||
    requestError.message ||
    "Registration failed"
  );
}

export default function RegisterOpen() {
  const { user, loading, applySession } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = safeInternalRedirect(searchParams.get("redirect"));
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  if (user && !loading) {
    return <Navigate to={openLearnerPostAuthPath(redirectTo)} replace />;
  }

  const onSubmit = async (values: FormValues) => {
    try {
      setSubmitting(true);
      const { data: auth } = await api.post("/auth/register-open", {
        name: values.name,
        email: values.email,
        password: values.password,
        referralCode: searchParams.get("ref") || undefined,
      });
      if (!auth?.token || !auth?.user) {
        throw new Error("Invalid registration response");
      }
      await applySession(auth.token, auth.user);
      toast.success("Account created — welcome!");
      // Program buy return URL if present; otherwise paid-only dashboard
      navigate(openLearnerPostAuthPath(redirectTo), { replace: true });
    } catch (error: unknown) {
      toast.error(registrationErrorMessage(error));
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

      <div className="relative z-10 w-full max-w-[480px]">
        <section className="animate-reveal-up rounded-[30px] border border-white/10 bg-white/[0.045] p-5 shadow-[0_34px_100px_rgba(0,0,0,0.48)] backdrop-blur-xl sm:p-7">
          <div className="mb-7 text-center">
            <h1 className="text-3xl font-semibold text-white">
              Create learner account
            </h1>
          </div>

          <div className="mb-5 flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
            <p className="text-xs leading-5 text-white/55">
              Access purchased certificate courses, progress tracking and certificates.
            </p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-white/75">Full name</Label>
              <Input
                id="name"
                {...form.register("name")}
                autoComplete="name"
                placeholder="Jane Doe"
                className="h-11 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40"
              />
              {form.formState.errors.name && (
                <p className="text-xs text-red-300">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-white/75">Email</Label>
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
                  autoComplete="new-password"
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

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-white/75">
                Confirm password
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  {...form.register("confirmPassword")}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="h-11 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white/80 transition-colors cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.confirmPassword && (
                <p className="text-xs text-red-300">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="h-11 w-full gap-2 rounded-xl bg-[#ff6545] text-white shadow-[0_14px_40px_rgba(255,101,69,0.20)] hover:bg-[#ed5638]"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Create account"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>
        </section>

        <div className="animate-reveal-up mt-5 rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3.5 text-center [animation-delay:120ms]">
          <p className="text-xs leading-relaxed text-white/50">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-[#ff8068] hover:text-white">
              Sign in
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
