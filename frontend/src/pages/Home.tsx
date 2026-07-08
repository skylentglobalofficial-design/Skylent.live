import { useEffect } from "react";
import { Link } from "react-router";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import {
  ArrowRight,
  Play,
  Star,
  Users,
  Award,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  BarChart3,
  Zap,
  Shield,
  Target,
  Briefcase,
  FolderKanban,
  Clock,
  LayoutGrid,
  Code2,
  Database,
  Smartphone,
  Palette,
  Cloud,
  TrendingUp,
} from "lucide-react";

const MicrosoftLogo = () => (
  <svg height="26" viewBox="0 0 200 42" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="19" height="19" fill="#F25022" />
    <rect x="21" y="0" width="19" height="19" fill="#7FBA00" />
    <rect x="0" y="21" width="19" height="19" fill="#00A4EF" />
    <rect x="21" y="21" width="19" height="19" fill="#FFB900" />
    <text x="48" y="31" fontSize="26" fontWeight="600" fontFamily="'Segoe UI',sans-serif" fill="#737373">
      Microsoft
    </text>
  </svg>
);

const InfosysLogo = () => (
  <svg width="140" height="40" viewBox="0 0 180 50">
    <text x="5" y="35" fontFamily="Arial,sans-serif" fontSize="28" fontStyle="italic" fill="#007CC3">
      Infosys
    </text>
  </svg>
);

const TCSLogo = () => (
  <svg width="90" height="40" viewBox="0 0 120 50">
    <text x="5" y="35" fontFamily="Arial Black, sans-serif" fontSize="32" fontWeight="900" fill="#E31837">
      TCS
    </text>
  </svg>
);

const WiproLogo = () => (
  <svg height="28" viewBox="0 0 150 40" xmlns="http://www.w3.org/2000/svg">
    <circle cx="20" cy="20" r="18" fill="#341A5E" />
    <circle cx="20" cy="20" r="10" fill="#9B59B6" />
    <circle cx="20" cy="20" r="5" fill="#F4A623" />
    <text x="44" y="27" fontSize="24" fontWeight="700" fontFamily="Arial,sans-serif" fill="#341A5E">
      Wipro
    </text>
  </svg>
);

const AccentureLogo = () => (
  <svg height="28" viewBox="0 0 200 40" xmlns="http://www.w3.org/2000/svg">
    <text x="0" y="28" fontSize="24" fontWeight="700" fontFamily="Arial,sans-serif" fill="#A100FF">
      Accenture
    </text>
    <polygon points="175,2 183,2 179,10" fill="#A100FF" />
  </svg>
);

const DeloitteLogo = () => (
  <svg height="28" viewBox="0 0 170 40" xmlns="http://www.w3.org/2000/svg">
    <text x="0" y="28" fontSize="24" fontWeight="700" fontFamily="Arial,sans-serif" fill="#86BC25">
      Deloitte
    </text>
    <circle cx="157" cy="10" r="6" fill="#86BC25" />
  </svg>
);

const IBMLogo = () => (
  <svg width="90" height="40" viewBox="0 0 120 50" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <clipPath id="ibmText">
        <text x="5" y="38" fontFamily="Arial Black, sans-serif" fontSize="40" fontWeight="900">
          IBM
        </text>
      </clipPath>
    </defs>
    <g clipPath="url(#ibmText)" fill="#1261FE">
      <rect x="0" y="2" width="120" height="3" />
      <rect x="0" y="8" width="120" height="3" />
      <rect x="0" y="14" width="120" height="3" />
      <rect x="0" y="20" width="120" height="3" />
      <rect x="0" y="26" width="120" height="3" />
      <rect x="0" y="32" width="120" height="3" />
      <rect x="0" y="38" width="120" height="3" />
      <rect x="0" y="44" width="120" height="3" />
    </g>
  </svg>
);

const logos = [MicrosoftLogo, InfosysLogo, TCSLogo, WiproLogo, AccentureLogo, DeloitteLogo, IBMLogo];

interface StatItem {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  value: string;
  label: string;
}

const stats: StatItem[] = [
  { icon: Users, value: "500+", label: "Students Placed" },
  { icon: Award, value: "₹6-12 LPA", label: "Average Package" },
  { icon: Briefcase, value: "50+", label: "Hiring Partners" },
  { icon: TrendingUp, value: "95%", label: "Placement Rate" },
];

interface Program {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  duration: string;
  students: string;
  badge: string;
  badgeColor: string;
  description: string;
}

const programs: Program[] = [
  { 
    icon: Code2, 
    title: "Full Stack Development", 
    duration: "6 months", 
    students: "1.2K+", 
    badge: "Most Popular", 
    badgeColor: "bg-blue-50 text-blue-600",
    description: "Master MERN stack, system design, and cloud deployment with real projects."
  },
  { 
    icon: Database, 
    title: "Data Science & AI", 
    duration: "8 months", 
    students: "980+", 
    badge: "Hot", 
    badgeColor: "bg-sky-50 text-sky-600",
    description: "Learn ML, deep learning, and GenAI with hands-on industry projects."
  },
  { 
    icon: Smartphone, 
    title: "Digital Marketing", 
    duration: "4 months", 
    students: "2.1K+", 
    badge: "Trending", 
    badgeColor: "bg-blue-50 text-blue-600",
    description: "SEO, paid ads, analytics, and growth marketing from top practitioners."
  },
  { 
    icon: GraduationCap, 
    title: "MBA Programs", 
    duration: "24 months", 
    students: "560+", 
    badge: "Premium", 
    badgeColor: "bg-sky-50 text-sky-600",
    description: "Executive MBA with specializations in Tech, Finance, and Product."
  },
  { 
    icon: Palette, 
    title: "UI/UX Design", 
    duration: "5 months", 
    students: "870+", 
    badge: "New", 
    badgeColor: "bg-blue-50 text-blue-600",
    description: "Design thinking, Figma mastery, and portfolio building for product roles."
  },
  { 
    icon: Cloud, 
    title: "Cloud & DevOps", 
    duration: "6 months", 
    students: "720+", 
    badge: "In Demand", 
    badgeColor: "bg-sky-50 text-sky-600",
    description: "AWS, Kubernetes, CI/CD, and infrastructure as code for modern backends."
  },
];

interface WhyUsItem {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  desc: string;
}

const whyUs: WhyUsItem[] = [
  { icon: Target, title: "Industry-First Curriculum", desc: "Designed with 50+ hiring partners to match exactly what companies need." },
  { icon: Users, title: "1:1 Mentorship", desc: "Get paired with a working professional from your target industry." },
  { icon: Briefcase, title: "Guaranteed Placement", desc: "We don't stop until you get placed. Our team works tirelessly for you." },
  { icon: Zap, title: "Live Projects", desc: "Work on real client projects and build a portfolio that stands out." },
  { icon: BarChart3, title: "Career Analytics", desc: "Track your learning progress and career readiness in real time." },
  { icon: Shield, title: "Industry Certifications", desc: "Get certified by recognized industry bodies and top tech companies." },
];

export default function Home() {
  useEffect(() => {
    // reserved for future course data fetch
  }, []);

  return (
    <div className="overflow-hidden">
      <Navbar />
      {/* ─── HERO ─── */}
      <section className="relative min-h-screen flex items-center pt-20 overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-sky-900">
        {/* Decorative blur orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" style={{ animationDelay: "1.5s" }} />
        <div className="absolute top-1/2 right-1/3 w-72 h-72 bg-cyan-400/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" style={{ animationDelay: "2.5s" }} />
        <div className="absolute bottom-1/3 left-1/3 w-64 h-64 bg-indigo-400/10 rounded-full blur-3xl animate-pulse-slow pointer-events-none" style={{ animationDelay: "1s" }} />

        {/* Floating glass cards (decorative) */}
        <div className="absolute top-[12%] right-[8%] w-48 h-48 bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl rotate-12 pointer-events-none animate-float hidden md:block" />
        <div className="absolute bottom-[15%] left-[5%] w-36 h-36 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl -rotate-6 pointer-events-none animate-float hidden md:block" style={{ animationDelay: "2s" }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid lg:grid-cols-2 gap-16 items-center">
          {/* Left */}
          <div className="animate-slide-up">
            <div className="mb-5 flex items-center gap-2">
              <span className="text-4xl font-bold tracking-tight text-white">
                SkylentEducation
              </span>
            </div>
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 text-sm text-white mb-6">
              <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
              <span>Get Placed in Top Companies</span>
            </div>
            <h1 className="font-display text-5xl lg:text-6xl xl:text-7xl font-bold text-white leading-tight mb-6">
              Build Skills.<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-400">Build Careers.</span>
            </h1>
            <p className="text-white/70 text-xl leading-relaxed mb-8 max-w-lg">
              India&apos;s fastest-growing edtech platform. Industry-ready programs with guaranteed placement support. Average package: 6-12 LPA.
            </p>
            <div className="flex flex-wrap gap-4 mb-10">
              <Link to="/courses" className="bg-gradient-to-r from-blue-500 to-sky-500 hover:from-blue-600 hover:to-sky-600 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 shadow-lg shadow-blue-500/25 inline-flex items-center gap-2 text-base">
                Explore Programs <ArrowRight size={18} />
              </Link>
              <button className="flex items-center gap-3 bg-white/5 backdrop-blur-xl border border-white/20 hover:bg-white/10 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <Play size={14} className="text-white ml-0.5" />
                </div>
                Watch Success Stories
              </button>
            </div>
            {/* Benefits */}
            <div className="flex flex-wrap gap-3 mb-8">
              {[
                { icon: Award, label: "Industry Aligned" },
                { icon: FolderKanban, label: "Project Based" },
                { icon: LayoutGrid, label: "Structured" },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white shadow-sm">
                  <Icon size={16} className="text-blue-400" />
                  <span className="font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right - CSS Illustration */}
          <div className="relative flex items-center justify-center mt-10 lg:mt-0 scale-[0.75] lg:scale-100">
            <div className="relative w-full max-w-md">
              {/* Desk surface */}
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[380px] h-[60px] bg-blue-200/30 rounded-full blur-xl" />

              {/* Person (stylized) */}
              <div className="absolute bottom-[80px] left-[60px]">
                {/* Head */}
                <div className="w-14 h-14 bg-blue-100 rounded-full border-4 border-blue-300 relative">
                  {/* Hair */}
                  <div className="absolute -top-1 left-1 w-14 h-10 bg-blue-400 rounded-t-full" />
                  {/* Face */}
                  <div className="absolute top-4 left-3 w-8 h-6 bg-blue-200/50 rounded-full" />
                </div>
                {/* Body */}
                <div className="w-16 h-20 bg-blue-400 rounded-t-2xl -mt-2 ml-[-4px]" />
              </div>

              {/* Chair */}
              <div className="absolute bottom-[60px] left-[40px]">
                <div className="w-20 h-24 bg-blue-300/60 rounded-2xl" />
                <div className="w-6 h-16 bg-blue-400 rounded-lg absolute -bottom-12 left-[50%] -translate-x-1/2" />
              </div>

              {/* PC / Laptop */}
              <div className="absolute bottom-[100px] right-[40px]">
                {/* Screen */}
                <div className="w-48 h-32 bg-blue-700 rounded-xl relative border-4 border-blue-600 shadow-2xl">
                  {/* Screen content - code lines */}
                  <div className="absolute top-3 left-3 right-3 space-y-1.5">
                    <div className="h-1.5 bg-blue-400/60 rounded w-3/4" />
                    <div className="h-1.5 bg-blue-300/40 rounded w-full" />
                    <div className="h-1.5 bg-blue-400/50 rounded w-5/6" />
                    <div className="h-1.5 bg-sky-400/60 rounded w-2/3" />
                    <div className="h-1.5 bg-blue-300/40 rounded w-4/5" />
                  </div>
                  {/* Floating course card coming out of screen */}
                  <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-white rounded-2xl shadow-xl p-3 w-44 animate-float">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Code2 size={14} className="text-blue-600" />
                      </div>
                      <span className="text-[10px] font-semibold text-gray-800 leading-tight">Master in CS(Complete Course)</span>
                    </div>
                    <div className="flex items-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star key={i} size={8} className="fill-yellow-400 text-yellow-400" />
                      ))}
                      <span className="text-[9px] text-gray-500 ml-0.5">4.9</span>
                    </div>
                    <div className="bg-gray-100 rounded-lg p-1.5">
                      <div className="text-[8px] text-gray-500 mb-1">Your Progress</div>
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 bg-gray-200 rounded-full h-1.5">
                          <div className="bg-blue-500 h-1.5 rounded-full" style={{ width: "68%" }} />
                        </div>
                        <span className="text-[8px] font-semibold text-blue-500">68%</span>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Keyboard */}
                <div className="w-36 h-4 bg-blue-600 rounded-b-lg mt-[-2px] mx-auto shadow-lg" />
              </div>

              {/* Floating placement badge */}
              <div className="absolute -bottom-4 -left-4 bg-white rounded-2xl shadow-xl p-3 flex items-center gap-2.5 animate-float border border-gray-100" style={{ animationDelay: "1s" }}>
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 size={16} className="text-green-600" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-900">Get Placed AT</p>
                  <p className="text-xs text-gray-500">Top Companies</p>
                </div>
              </div>

              {/* Floating students badge */}
              <div className="absolute -top-2 -right-8 bg-white rounded-2xl shadow-xl p-3 animate-float border border-gray-100" style={{ animationDelay: "2s" }}>
                <div className="flex items-center gap-1 mb-1">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 border-2 border-white -ml-1 first:ml-0" />
                  ))}
                  <span className="text-xs font-semibold text-gray-700 ml-1">HIGH</span>
                </div>
                <p className="text-xs text-gray-500"> Enrollenments</p>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="w-6 h-10 border-2 border-white/30 rounded-full flex items-center justify-center">
            <div className="w-1.5 h-3 bg-white/50 rounded-full animate-pulse" />
          </div>
        </div>
      </section>

      {/* ─── PARTNERS TICKER ─── */}
      <section className="bg-white border-y border-gray-100 py-6 overflow-hidden">
        <p className="text-center text-xs text-gray-400 uppercase tracking-widest mb-4 font-medium">
          Trusted by graduates working at
        </p>
        <div
          className="relative"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 5%, black 95%, transparent)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black 5%, black 95%, transparent)",
          }}
        >
          <div className="flex items-center animate-marquee whitespace-nowrap">
            {[...logos, ...logos].map((Logo, i) => (
              <div key={i} className="inline-flex items-center justify-center px-10 h-14 shrink-0">
                <Logo />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── OUR IMPACT - Plain White Background ─── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-blue-500 font-semibold text-sm uppercase tracking-wider">Our Impact</span>
            <h2 className="section-title mt-2">Proven Excellence</h2>
            <p className="section-subtitle mx-auto">Numbers that speak for themselves — student success stories backed by data.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map(({ icon: Icon, value, label }) => (
              <div
                key={label}
                className="bg-gradient-to-r from-white/80 via-sky-100/30 to-blue-100/20 border border-blue-200/50 shadow-lg shadow-blue-200/30 ring-1 ring-white/40 rounded-2xl p-6 text-center transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
              >
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Icon size={22} className="text-blue-600" />
                </div>
                <div className="font-display font-bold text-3xl md:text-4xl text-blue-600 mb-1">{value}</div>
                <div className="text-gray-600 text-sm font-medium">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PROGRAMS ─── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-blue-500 font-semibold text-sm uppercase tracking-wider">Our Programs</span>
            <h2 className="section-title mt-2">Programs Built for the <span className="text-blue-500">Real World</span></h2>
            <p className="section-subtitle mx-auto">Every program is designed in collaboration with top hiring partners to ensure 100% industry relevance.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-10">
            {programs.map((prog) => {
              const Icon = prog.icon;
              return (
                <Link to="/courses" key={prog.title} className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 cursor-pointer p-6 transition-all duration-300 group">
                  <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors">
                    <span style={{ color: "#2563eb" }}>
                      <Icon size={26} />
                    </span>
                  </div>
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 text-base leading-tight group-hover:text-blue-600 transition-colors pr-2">{prog.title}</h3>
                    <span className={`badge ${prog.badgeColor} shrink-0`}>{prog.badge}</span>
                  </div>
                  <p className="text-gray-600 text-sm mb-4 line-clamp-2">{prog.description}</p>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    <span className="flex items-center gap-1.5"><Clock size={14} />{prog.duration}</span>
                    <span className="flex items-center gap-1.5"><Users size={14} />{prog.students}</span>
                  </div>
                  <div className="flex items-center gap-1 text-blue-500 text-sm font-semibold group-hover:gap-2 transition-all">
                    Learn More <ChevronRight size={16} />
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="text-center">
            <Link to="/courses" className="btn-primary inline-flex items-center gap-2">
              View All Programs <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── WHY US - Glassy White Cards ─── */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-blue-500 font-semibold text-sm uppercase tracking-wider">Why Skylent?</span>
            <h2 className="section-title mt-2">Everything You Need to <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-400">Succeed</span></h2>
            <p className="section-subtitle mx-auto">We don&apos;t just teach — we transform careers with industry partnerships, mentorship, and guaranteed placement support.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyUs.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-gradient-to-br from-white/80 via-blue-50/30 to-sky-50/30 backdrop-blur-2xl border border-blue-200/50 rounded-2xl p-6 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-200/30 transition-all duration-300 group">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-500/20 to-sky-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:bg-gradient-to-br group-hover:from-blue-500/30 group-hover:to-sky-500/30 transition-colors">
                  <span style={{ color: "#2563eb" }}>
                    <Icon size={22} />
                  </span>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className="py-20 bg-gradient-to-b from-slate-900 via-blue-950 to-sky-900 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-sky-500/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: "1.5s" }} />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-4xl md:text-5xl font-bold text-white mb-4">
            Ready to Start Your<br /><span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-400">Career Journey?</span>
          </h2>
          <p className="text-white/70 text-xl mb-8">
            Join 500+ students who have transformed their careers. Applications are open now.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/signup" className="bg-gradient-to-r from-blue-500 to-sky-500 hover:from-blue-600 hover:to-sky-600 text-white font-semibold px-8 py-4 rounded-xl flex items-center gap-2 shadow-lg shadow-blue-500/25 transition-all text-base">
              Request Access <ArrowRight size={18} />
            </Link>
            <Link to="/support" className="bg-transparent hover:bg-white/10 border-2 border-white/30 text-white font-semibold px-8 py-4 rounded-xl transition-all text-base">
              Talk to Counsellor
            </Link>
          </div>
          <p className="text-gray-500 text-sm mt-6">Applications are reviewed by the Skylent Global team</p>
        </div>
      </section>
      <Footer />
    </div>
  );
}