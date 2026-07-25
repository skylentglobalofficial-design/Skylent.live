import { Link } from "react-router";
import {
  ArrowRight,
  Award,
  BookOpen,
  BriefcaseBusiness,
  ClipboardCheck,
  FlaskConical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AuroraBackdrop from "@/components/AuroraBackdrop";

const learningPath = [
  {
    icon: BookOpen,
    title: "Learn",
    copy: "Follow the course in a clear sequence.",
  },
  {
    icon: FlaskConical,
    title: "Practise",
    copy: "Use assignments, assessments and course-linked labs.",
  },
  {
    icon: Award,
    title: "Complete",
    copy: "Finish the published requirements and earn a verifiable certificate.",
  },
];

export default function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#050609]">
      <AuroraBackdrop />

      <div className="relative z-10 mx-auto grid min-h-[660px] max-w-[1180px] items-center gap-10 px-5 pb-28 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:pb-32 lg:pt-22">
        <div className="text-center lg:text-left">
          <p className="sk-kicker justify-center lg:justify-start">Skylent Education</p>
          <h1 className="mt-5 max-w-[680px] text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-white sm:text-[56px] lg:text-[64px]">
            Learn the fundamentals. Build real work.{" "}
            <span className="text-[#ff7558]">Become job-ready.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[620px] text-base leading-7 text-white/60 sm:text-lg sm:leading-8 lg:mx-0">
            Move from guided lessons to practical work, assessment and verified completion.
            Your learning record stays together in Skylent OS.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Button
              asChild
              size="lg"
              className="group relative h-12 gap-2 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] px-7 text-sm font-semibold text-white shadow-[0_12px_35px_rgba(255,101,69,0.35)] transition-all duration-300 hover:shadow-[0_16px_45px_rgba(255,101,69,0.5)] hover:scale-[1.03] active:scale-[0.98] border border-white/20 overflow-hidden cursor-pointer"
            >
              <Link to="/programs" className="flex items-center gap-2">
                <span>Browse programs</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-xl border-white/15 bg-white/[0.04] px-6 text-sm font-semibold text-white transition-all duration-300 hover:bg-white/[0.09] hover:border-white/25 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <a
                href="#how-learning-works"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById("how-learning-works")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                View the learning path
              </a>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[470px]">
          <div className="hero-learning-map relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0d1017]/92 p-6 shadow-[0_34px_100px_rgba(0,0,0,0.48)] transition-all duration-300 hover:border-[#ff6545]/40">
            <div className="hero-learning-map__glow" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-start justify-between gap-4 border-b border-white/8 pb-5">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/45">
                    Skylent OS
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-white">Your learning, in one place</h2>
                </div>
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.055] text-[#ff8068]">
                  <ClipboardCheck className="h-5 w-5" />
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {learningPath.map((step, index) => (
                  <div
                    key={step.title}
                    className="group flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3.5 transition-all duration-300 hover:border-[#ff6545]/50 hover:bg-white/[0.07] hover:shadow-[0_8px_25px_rgba(255,101,69,0.15)] hover:-translate-y-0.5 cursor-pointer"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-white/75 transition-colors group-hover:bg-[#ff6545]/15 group-hover:text-[#ff8068]">
                      <step.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-white transition-colors group-hover:text-[#ff8068]">{step.title}</span>
                      <span className="mt-1 block text-xs leading-5 text-white/45">{step.copy}</span>
                    </span>
                    <span className="pt-1 text-[10px] text-white/20 group-hover:text-white/40">0{index + 1}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-[#ff7558]/30 bg-[#ff7558]/[0.06] p-4 transition-all duration-300 hover:border-[#ff6545]/70 hover:bg-[#ff7558]/[0.12] hover:shadow-[0_10px_30px_rgba(255,101,69,0.2)] hover:-translate-y-0.5 cursor-pointer">
                <div className="flex items-center gap-2 text-sm font-medium text-white">
                  <BriefcaseBusiness className="h-4 w-4 text-[#ff8068]" />
                  Career OS
                </div>
                <p className="mt-2 text-xs leading-5 text-white/46">
                  Unlocks after the required learning, assessment and certificate milestones are complete.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
