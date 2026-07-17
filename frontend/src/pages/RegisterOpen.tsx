import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Award, GraduationCap } from "lucide-react";

import { useAuth } from "@/hooks/AuthProvider";
import { api, saveAuthSession } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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

export default function RegisterOpen() {
  const { user, loading, setUser } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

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
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (values: FormValues) => {
    try {
      setSubmitting(true);
      const { data: auth } = await api.post("/auth/register-open", {
        name: values.name,
        email: values.email,
        password: values.password,
      });
      if (!auth?.token || !auth?.user) {
        throw new Error("Invalid registration response");
      }
      saveAuthSession(auth.token, auth.user);
      setUser(auth.user as any);
      toast.success("Account created — welcome!");
      window.location.href = "/dashboard";
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || error.message || "Registration failed"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-slate-950 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.25),_transparent_55%)]" />
        <div className="relative z-10 flex w-full flex-col justify-between p-12 xl:p-16">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight text-white">
              SkylentEducation
            </span>
          </Link>

          <div className="max-w-md">
            <p className="mb-3 text-sm font-medium text-blue-300">
              Independent learners
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-white xl:text-4xl">
              Certificate courses without a college account.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              Create a free open-learner profile, access courses you purchased, and
              earn downloadable certificates when you complete them.
            </p>
            <ul className="mt-10 space-y-3 text-sm text-slate-300">
              <li className="flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-400" />
                Only your certificate courses
              </li>
              <li className="flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-400" />
                Progress tracking & certificates
              </li>
              <li className="flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-400" />
                No academic year or class required
              </li>
            </ul>
          </div>

          <p className="text-xs text-slate-500">
            Not for college enrolled students — use institute login instead.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-center bg-white px-6 py-12 force-light">
        <div className="w-full max-w-[400px]">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Create open learner account
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-blue-600">
                Sign in
              </Link>
            </p>
          </div>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" {...form.register("name")} autoComplete="name" />
              {form.formState.errors.name && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                {...form.register("email")}
                autoComplete="email"
              />
              {form.formState.errors.email && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.email.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                {...form.register("password")}
                autoComplete="new-password"
              />
              {form.formState.errors.password && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.password.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                type="password"
                {...form.register("confirmPassword")}
                autoComplete="new-password"
              />
              {form.formState.errors.confirmPassword && (
                <p className="text-xs text-red-600">
                  {form.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating account…" : "Create account"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
