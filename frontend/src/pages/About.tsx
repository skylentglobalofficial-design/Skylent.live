import { Link } from "react-router";
import { BookOpen, Building2, ClipboardCheck, Users } from "lucide-react";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import AuroraBackdrop from "@/components/AuroraBackdrop";

const capabilities = [
  {
    icon: BookOpen,
    title: "Structured learning",
    description: "Courses are organised into modules, lessons and learning activities.",
  },
  {
    icon: ClipboardCheck,
    title: "Recorded progress",
    description: "Learners can complete lessons, submit assignments and review assessment results.",
  },
  {
    icon: Users,
    title: "Role-based workspaces",
    description: "Students, instructors and administrators use separate, permission-aware areas.",
  },
  {
    icon: Building2,
    title: "Institution support",
    description: "The platform supports organizations, campuses, programs, batches and academic terms.",
  },
];

export default function About() {
  return (
    <Layout>
      <SEO
        title="About Skylent Education"
        description="Learn about Skylent Education's learning platform for learners, instructors and institutions."
        path="/about"
      />

      <section className="relative overflow-hidden border-b border-white/10 bg-[#050609]">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto max-w-7xl px-6 py-20 text-center md:py-28">
          <p className="mb-6 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">About Skylent Education</p>
          <h1 className="mx-auto max-w-5xl text-4xl font-semibold leading-[1.03] tracking-[-0.045em] text-white md:text-6xl">
            A learning platform for students, instructors and institutions.
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-white/58 md:text-lg">
            Skylent Education brings courses, practical labs, assignments, progress and institution records into one system.
          </p>
        </div>
      </section>

      <section className="bg-[#07080c] py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-14 lg:grid-cols-[0.78fr_1.22fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">What we provide</p>
              <h2 className="mt-5 text-3xl font-semibold tracking-[-0.03em] text-white md:text-4xl">A focused experience for every role.</h2>
              <p className="mt-5 leading-7 text-white/60">
                Public visitors can review published programs. Enrolled learners receive a focused course
                workspace. Instructors manage assigned teaching activity, while administrators manage the
                records within their permitted scope.
              </p>
            </div>
            <div className="border-y border-white/10">
              {capabilities.map((item, index) => (
                <article key={item.title} className="grid gap-4 border-b border-white/10 py-6 last:border-b-0 sm:grid-cols-[52px_1fr]">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#ff6545]/25 text-[#ff8068] bg-[#ff6545]/10">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-white/40">
                      {String(index + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-white/60">{item.description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/10 bg-[#0a0b10] py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">Review the current program catalogue.</h2>
            <p className="mt-2 text-sm text-white/60">Program pages show only information stored in the platform.</p>
          </div>
          <div className="flex gap-3">
            <Button asChild className="bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl shadow-[0_8px_25px_rgba(255,101,69,0.25)]"><Link to="/programs">Browse programs</Link></Button>
            <Button asChild variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10 rounded-xl"><Link to="/contact">Contact us</Link></Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
