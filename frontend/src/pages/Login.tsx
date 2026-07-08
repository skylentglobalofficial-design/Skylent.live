import UniversalUserForm from "@/components/auth/UniversalUserForm";
import { useAuth } from "@/hooks/AuthProvider";
import { Check } from "lucide-react";
import { Link, Navigate } from "react-router";

const features = [
  "Access all your courses and materials",
  "Track your progress and assignments",
  "Connect with your mentors and peers",
];

const Login = () => {
  const { user, loading } = useAuth();
  if (user && !loading) {
    return <Navigate to="/dashboard" />;
  }
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Left panel — dark blue info area */}
      <div className="hidden lg:flex flex-col bg-gradient-to-br from-slate-900 via-blue-950 to-sky-900 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" style={{ animationDelay: "1.5s" }} />
        <div className="absolute bottom-[15%] left-[5%] w-36 h-36 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl -rotate-6" />

        <div className="relative z-10 flex flex-col justify-center h-full px-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 mb-12">
            <span className="text-3xl font-bold tracking-tight text-white">
              SkylentEducation
            </span>
          </Link>

          {/* Welcome text */}
          <h2 className="font-display text-4xl font-bold text-white mb-4 leading-tight">
            Welcome back.<br />Let&apos;s keep building.
          </h2>
          <p className="text-white/60 text-base mb-10 leading-relaxed">
            Your learning journey continues. Access your courses,<br className="hidden xl:block" />
            track progress, and stay connected with your mentor.
          </p>

          {/* Features list */}
          <div className="space-y-4">
            {features.map((text) => (
              <div key={text} className="flex items-center gap-3 text-white/80">
                <div className="w-6 h-6 bg-blue-500/30 backdrop-blur-sm border border-blue-400/30 rounded-full flex items-center justify-center shrink-0">
                  <Check size={12} className="text-blue-200" strokeWidth={3} />
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — white form area */}
      <div className="flex-1 flex items-center justify-center px-6 py-16 bg-white force-light text-gray-900">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <span className="text-3xl font-bold tracking-tight text-gray-900">
              SkylentEducation
            </span>
          </Link>

          <div className="mb-6">
            <h1 className="font-display text-3xl font-bold text-gray-900">Sign in to your account</h1>
            <p className="text-gray-500 mt-2">
              Enter your credentials to access your dashboard
            </p>
          </div>

          <UniversalUserForm type="login" />

          {/* CTA */}
          <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
            <p className="text-xs text-blue-700 font-medium text-center">
              Account creation is managed by Skylent Global.
            </p>
            <Link to="/signup" className="block w-full text-center mt-2 text-sm font-semibold text-blue-600 hover:underline">
              Request access →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
