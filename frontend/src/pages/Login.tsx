import UniversalUserForm from "@/components/auth/UniversalUserForm";
import { useAuth } from "@/hooks/AuthProvider";
import { BookOpen, CalendarDays, GraduationCap, LineChart } from "lucide-react";
import { Link, Navigate } from "react-router";

const highlights = [
  { icon: BookOpen, text: "Courses, materials, and assignments in one place" },
  { icon: CalendarDays, text: "Timetable, attendance, and academic calendar" },
  { icon: LineChart, text: "Exams, marks, and progress tracking" },
];

const Login = () => {
  const { user, loading } = useAuth();
  if (user && !loading) {
    return <Navigate to="/dashboard" />;
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-slate-950 lg:flex">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(37,99,235,0.25),_transparent_55%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom_right,rgba(15,23,42,0.2),transparent)]" />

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
            <p className="mb-3 text-sm font-medium text-blue-300">Campus portal</p>
            <h1 className="text-3xl font-semibold tracking-tight text-white xl:text-4xl">
              Your institute&apos;s learning system, ready when you are.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-400">
              Sign in to access courses, assessments, attendance, and academic
              records managed by your institution.
            </p>

            <ul className="mt-10 space-y-4">
              {highlights.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-blue-400">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="pt-1.5 text-sm text-slate-300">{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-slate-500">
            Accounts are provisioned by your institute administrator.
          </p>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center bg-white text-slate-900 px-6 py-12 force-light">
        <div className="w-full max-w-[400px]">
          <Link to="/" className="mb-10 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <GraduationCap className="h-4 w-4 text-white" />
            </div>
            <span className="text-base font-semibold text-slate-900">
              SkylentEducation
            </span>
          </Link>

          <div className="mb-8">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Sign in
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Use the credentials provided by your institute.
            </p>
          </div>

          <UniversalUserForm type="login" />

          <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 space-y-2">
            <p className="text-center text-xs leading-relaxed text-slate-500">
              College account? Contact your institute admin.
            </p>
            <p className="text-center text-xs leading-relaxed text-slate-500">
              Bought a certificate course only?{" "}
              <Link
                to="/register-open"
                className="font-medium text-blue-600 hover:text-blue-700"
              >
                Create an open learner account
              </Link>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
