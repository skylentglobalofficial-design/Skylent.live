import { Link } from "react-router";
import Navbar from "@/components/home/Navbar";
import Footer from "@/components/home/Footer";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  Users,
  Briefcase,
  ShieldCheck,
  Layers,
} from "lucide-react";

const partners = [
  "Microsoft",
  "Infosys",
  "TCS",
  "Wipro",
  "Accenture",
  "Deloitte",
  "IBM",
];

const stats = [
  { value: "500+", label: "Students placed" },
  { value: "₹6–12 LPA", label: "Average package" },
  { value: "50+", label: "Hiring partners" },
  { value: "95%", label: "Placement rate" },
];

const programs = [
  {
    title: "Full Stack Development",
    duration: "6 months",
    description:
      "MERN stack, system design, and cloud deployment with portfolio projects.",
    tag: "Popular",
  },
  {
    title: "Data Science & AI",
    duration: "8 months",
    description:
      "Machine learning, analytics, and applied GenAI with industry datasets.",
    tag: "Core",
  },
  {
    title: "Cloud & DevOps",
    duration: "6 months",
    description:
      "AWS, Kubernetes, CI/CD, and infrastructure practices for modern backends.",
    tag: "In demand",
  },
  {
    title: "UI/UX Design",
    duration: "5 months",
    description:
      "Product design, Figma workflows, and portfolio-ready case studies.",
    tag: "Creative",
  },
  {
    title: "Digital Marketing",
    duration: "4 months",
    description:
      "Performance marketing, SEO, analytics, and growth campaigns.",
    tag: "Career",
  },
  {
    title: "MBA Programs",
    duration: "24 months",
    description:
      "Executive track with specializations in tech, finance, and product.",
    tag: "Degree",
  },
];

const platformFeatures = [
  {
    icon: LayoutDashboard,
    title: "Role-based dashboards",
    desc: "Admin, faculty, student, and parent views tailored to daily academic work.",
  },
  {
    icon: BookOpen,
    title: "Course content & LMS",
    desc: "Sections, study materials, videos, and structured learning paths.",
  },
  {
    icon: ClipboardList,
    title: "Exams & assignments",
    desc: "Publish assessments, collect submissions, and track evaluation status.",
  },
  {
    icon: CalendarDays,
    title: "Timetable & attendance",
    desc: "Published schedules and session-based attendance for every batch.",
  },
  {
    icon: LineChart,
    title: "Marks & results",
    desc: "Assessment components, score entry, and result declarations.",
  },
  {
    icon: Briefcase,
    title: "Fees & placements",
    desc: "Fee structures, collections, and campus placement workflows.",
  },
];

const principles = [
  {
    icon: Layers,
    title: "Built for institutes",
    desc: "Multi-tenant structure with batches, programs, semesters, and academic years.",
  },
  {
    icon: Users,
    title: "Faculty-first workflows",
    desc: "Tools for content, grading, attendance, and class operations without clutter.",
  },
  {
    icon: ShieldCheck,
    title: "Secure access control",
    desc: "JWT auth and role-gated modules keep student and admin data separated.",
  },
];

function ProductPreview() {
  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_80px_-24px_rgba(15,23,42,0.35)]">
        {/* Window chrome */}
        <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          </div>
          <div className="ml-3 flex-1 rounded-md border border-slate-200 bg-white px-3 py-1 text-[11px] text-slate-400">
            portal.skylent.education / dashboard
          </div>
        </div>

        <div className="grid grid-cols-[72px_1fr] sm:grid-cols-[180px_1fr]">
          {/* Mini sidebar */}
          <div className="border-r border-slate-100 bg-slate-50/80 p-3 sm:p-4">
            <div className="mb-5 hidden items-center gap-2 sm:flex">
              <div className="h-6 w-6 rounded-md bg-blue-600" />
              <span className="text-xs font-semibold text-slate-800">Skylent</span>
            </div>
            <div className="space-y-1.5">
              {["Dashboard", "Courses", "Exams", "Attendance", "Materials"].map(
                (item, i) => (
                  <div
                    key={item}
                    className={`rounded-md px-2 py-1.5 text-[11px] sm:text-xs ${
                      i === 0
                        ? "bg-blue-50 font-medium text-blue-700"
                        : "text-slate-500"
                    }`}
                  >
                    <span className="hidden sm:inline">{item}</span>
                    <span className="sm:hidden">•</span>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Main content mock */}
          <div className="space-y-4 p-4 sm:p-5">
            <div>
              <p className="text-xs text-slate-400">Good morning</p>
              <p className="text-sm font-semibold text-slate-900 sm:text-base">
                Academic overview
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "Active courses", value: "6" },
                { label: "Due this week", value: "3" },
                { label: "Attendance", value: "94%" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 sm:p-3"
                >
                  <p className="text-[10px] text-slate-500 sm:text-xs">{card.label}</p>
                  <p className="mt-1 text-base font-semibold text-slate-900 sm:text-lg">
                    {card.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-100 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-800">Today&apos;s schedule</p>
                  <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="space-y-2">
                  {[
                    { time: "09:00", subject: "Data Structures", room: "LAB-2" },
                    { time: "11:00", subject: "Cloud Computing", room: "A-204" },
                    { time: "14:00", subject: "System Design", room: "B-101" },
                  ].map((row) => (
                    <div
                      key={row.time}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2"
                    >
                      <div>
                        <p className="text-[11px] font-medium text-slate-800">{row.subject}</p>
                        <p className="text-[10px] text-slate-400">{row.room}</p>
                      </div>
                      <span className="text-[10px] font-medium text-slate-500">{row.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-800">Pending work</p>
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="space-y-2">
                  {[
                    { title: "CN Quiz 2", meta: "Due tomorrow" },
                    { title: "ML Assignment", meta: "Due Fri" },
                    { title: "Project review", meta: "Week 8" },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="flex items-center gap-2 rounded-lg border border-slate-100 px-2.5 py-2"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                      <div>
                        <p className="text-[11px] font-medium text-slate-800">{item.title}</p>
                        <p className="text-[10px] text-slate-400">{item.meta}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Soft accent glow behind card */}
      <div className="pointer-events-none absolute -inset-4 -z-10 rounded-[28px] bg-gradient-to-br from-blue-100/60 via-transparent to-slate-100/80 blur-2xl" />
    </div>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      {/* Hero */}
      <section id="platform" className="relative overflow-hidden border-b border-slate-100 pt-16">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(239,246,255,0.9),_transparent_55%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1 text-xs font-medium text-blue-700">
              <GraduationCap className="h-3.5 w-3.5" />
              Campus learning platform
            </div>

            <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
              Academic operations,
              <span className="block text-blue-600">unified for your campus.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              SkylentEducation is an LMS and institute portal for courses,
              exams, attendance, fees, and placements — designed for admins,
              faculty, students, and parents.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
              >
                Open student portal
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex h-11 items-center rounded-lg border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Explore platform
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              {["Role-based access", "Course LMS", "Exams & marks", "Attendance"].map(
                (item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                    {item}
                  </span>
                )
              )}
            </div>
          </div>

          <ProductPreview />
        </div>
      </section>

      {/* Partners */}
      <section className="border-b border-slate-100 bg-white py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <p className="mb-6 text-center text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
            Graduates placed at leading companies
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            {partners.map((name) => (
              <span
                key={name}
                className="text-sm font-semibold tracking-tight text-slate-300 transition-colors hover:text-slate-500"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Impact */}
      <section id="impact" className="border-b border-slate-100 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-sm font-medium text-blue-600">Outcomes</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Results that matter to students and institutes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500 sm:text-base">
              Clear academic delivery with measurable career outcomes.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white px-5 py-6 text-center shadow-sm"
              >
                <p className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1.5 text-sm text-slate-500">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-b border-slate-100 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 max-w-2xl">
            <p className="text-sm font-medium text-blue-600">Platform</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Everything your campus needs in one LMS
            </h2>
            <p className="mt-3 text-base text-slate-500">
              From classroom operations to assessments and placements — without
              the noisy marketing clutter.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {platformFeatures.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Programs */}
      <section id="programs" className="border-b border-slate-100 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-xl">
              <p className="text-sm font-medium text-blue-600">Programs</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                Career-ready learning tracks
              </h2>
              <p className="mt-3 text-base text-slate-500">
                Structured programs aligned with industry roles and campus
                placement goals.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              Access via portal <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {programs.map((program) => (
              <article
                key={program.title}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    {program.title}
                  </h3>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {program.tag}
                  </span>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-slate-500">
                  {program.description}
                </p>
                <div className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {program.duration}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Principles */}
      <section className="border-b border-slate-100 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-sm font-medium text-blue-600">Why Skylent</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
              Professional by design
            </h2>
            <p className="mt-3 text-base text-slate-500">
              Focused product experience for real campus workflows — not a flashy brochure site.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-slate-950 py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Ready to open your campus portal?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base text-slate-400">
            Sign in with your institute account to access courses, assessments,
            and academic tools.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              Sign in to portal
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="mailto:support@skylent.education"
              className="inline-flex h-11 items-center rounded-lg border border-slate-700 px-6 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-900"
            >
              Talk to campus support
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
