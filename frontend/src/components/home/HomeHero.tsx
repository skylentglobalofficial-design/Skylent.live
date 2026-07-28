import { useEffect, useRef } from "react";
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
  const sectionRef = useRef<HTMLElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: 22, y: 42 });
  const currentRef = useRef({ x: 22, y: 42 });
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const glow = glowRef.current;
    if (!section || !glow) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const setGlow = (x: number, y: number) => {
      glow.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
    };

    // Initial position: left-center of the hero (where the headline sits)
    const placeDefault = () => {
      const rect = section.getBoundingClientRect();
      const x = rect.width * 0.28;
      const y = rect.height * 0.42;
      targetRef.current = { x, y };
      currentRef.current = { x, y };
      setGlow(x, y);
    };
    placeDefault();

    if (reducedMotion) return;

    const updatePosition = (clientX: number, clientY: number) => {
      const rect = section.getBoundingClientRect();
      const rawX = clientX - rect.left;
      const rawY = clientY - rect.top;
      targetRef.current = {
        x: Math.min(Math.max(rawX, 0), rect.width),
        y: Math.min(Math.max(rawY, 0), rect.height),
      };
    };

    const onMove = (event: MouseEvent) => {
      updatePosition(event.clientX, event.clientY);
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches && event.touches[0]) {
        updatePosition(event.touches[0].clientX, event.touches[0].clientY);
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches && event.touches[0]) {
        updatePosition(event.touches[0].clientX, event.touches[0].clientY);
      }
    };

    const onLeave = () => {
      const rect = section.getBoundingClientRect();
      targetRef.current = {
        x: rect.width * 0.28,
        y: rect.height * 0.42,
      };
    };

    const tick = () => {
      const ease = 0.1;
      currentRef.current.x +=
        (targetRef.current.x - currentRef.current.x) * ease;
      currentRef.current.y +=
        (targetRef.current.y - currentRef.current.y) * ease;
      setGlow(currentRef.current.x, currentRef.current.y);
      rafRef.current = requestAnimationFrame(tick);
    };

    section.addEventListener("mousemove", onMove, { passive: true });
    section.addEventListener("mouseleave", onLeave);
    section.addEventListener("touchstart", onTouchStart, { passive: true });
    section.addEventListener("touchmove", onTouchMove, { passive: true });
    section.addEventListener("touchend", onLeave);
    window.addEventListener("resize", placeDefault);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      section.removeEventListener("mousemove", onMove);
      section.removeEventListener("mouseleave", onLeave);
      section.removeEventListener("touchstart", onTouchStart);
      section.removeEventListener("touchmove", onTouchMove);
      section.removeEventListener("touchend", onLeave);
      window.removeEventListener("resize", placeDefault);
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden border-b border-white/[0.08] bg-[#050609]"
    >
      <AuroraBackdrop />

      {/* Cursor-following orange light (left-side biased) */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-[1] h-[min(42rem,70vw)] w-[min(42rem,70vw)] will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(255,117,88,0.42) 0%, rgba(255,101,69,0.22) 28%, rgba(255,84,50,0.08) 48%, transparent 68%)",
          filter: "blur(28px)",
          opacity: 0.95,
        }}
      />
      {/* Soft secondary wash for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-[-8%] top-[18%] z-[1] h-[28rem] w-[28rem] rounded-full opacity-70"
        style={{
          background:
            "radial-gradient(circle, rgba(255,101,69,0.16) 0%, transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      <div className="relative z-10 mx-auto grid min-h-[660px] max-w-[1180px] items-center gap-10 px-5 pb-28 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:pb-32 lg:pt-22">
        <div className="text-center lg:text-left">
          <p className="sk-kicker justify-center lg:justify-start">Skylent · Skylent Education</p>
          <h1 className="mt-5 max-w-[680px] text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-white sm:text-[56px] lg:text-[64px]">
            <span className="text-[#ff7558]">Skylent Education</span>
            {" — "}
            learn the fundamentals. Build real work. Become job-ready.
          </h1>
          <p className="mx-auto mt-5 max-w-[620px] text-base leading-7 text-white/60 sm:text-lg sm:leading-8 lg:mx-0">
            <strong className="font-semibold text-white">Skylent</strong> (also known as{" "}
            <strong className="font-semibold text-white">Skylent Education</strong>) is an online
            learning application and platform for professional courses, live webinars, certificate
            programs, and institutional LMS access. Move from guided lessons to practical work,
            assessment and verified completion.
          </p>
          <p className="mx-auto mt-3 max-w-[620px] text-sm leading-6 text-white/45 sm:text-[15px] lg:mx-0">
            Use the Skylent app to sign in with Google or email, open your learning dashboard,
            register for webinars, and manage courses.{" "}
            <Link to="/privacy" className="text-[#ff8068] hover:text-white">
              Privacy Policy
            </Link>
            {" · "}
            <Link to="/terms" className="text-[#ff8068] hover:text-white">
              Terms of Service
            </Link>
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
              className="h-12 rounded-xl border-white/15 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Link to="/login">Sign in with Google</Link>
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
