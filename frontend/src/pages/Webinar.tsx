import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WebinarRegistrationModal from "@/components/webinar/WebinarRegistrationModal";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  ArrowRight,
  Zap,
  Laptop,
  Trash2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { api, clearAuthSession } from "@/lib/api";

const WEBINAR_SLUG = "ai-cloud-architecture-masterclass-2026";
const WEBINAR_TITLE = "AI & Next-Gen Cloud Architecture Masterclass 2026";
const WEBINAR_DATE = "Saturday, August 15, 2026 • 6:00 PM IST";
const WEBINAR_PRICE = 99;

/** Prefill for local continuous testing (dev-only panel). */
const DEV_TEST_EMAIL = "satvik764@gmail.com";
const DEV_TEST_MOBILE = "8840077422";

export default function Webinar() {
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [devClearing, setDevClearing] = useState(false);

  const isDev =
    import.meta.env.DEV ||
    import.meta.env.MODE === "development" ||
    import.meta.env.VITE_ENABLE_WEBINAR_DEV_TOOLS === "true";

  const clearDevRegistration = async () => {
    if (!isDev) return;
    setDevClearing(true);
    try {
      const { data } = await api.post("/webinars/dev/reset-registration", {
        email: DEV_TEST_EMAIL,
        mobile: DEV_TEST_MOBILE,
        webinarSlug: WEBINAR_SLUG,
        deleteUser: true,
      });
      clearAuthSession();
      toast.success("Dev: registration cleared", {
        description: `Regs ${data.deletedRegistrations ?? 0} · users ${data.deletedUsers ?? 0} · OTPs ${data.deletedOtps ?? 0}. You can register again.`,
      });
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || error?.message || "Dev clear failed"
      );
    } finally {
      setDevClearing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050609] text-white selection:bg-[#ff6545]/30">
      <Navbar />

      {/* Main Container */}
      <main className="relative pt-24 pb-32 overflow-hidden">
        {/* Ambient Glow Orbs */}
        <div className="sk-source-aurora" aria-hidden="true">
          <span className="sk-source-aurora__orb sk-source-aurora__orb--warm" />
          <span className="sk-source-aurora__orb sk-source-aurora__orb--cool" />
          <span className="sk-source-aurora__grid" />
        </div>

        {/* 1. HERO BANNER */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-16 text-center lg:text-left">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#ff6545]/40 bg-[#ff6545]/10 px-4 py-1.5 text-xs font-semibold text-[#ff8068] shadow-[0_0_25px_rgba(255,101,69,0.25)]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff6545] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ff6545]"></span>
                </span>
                <span>Live Tech Masterclass</span>
              </div>

              {/* Title */}
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08]">
                AI & Next-Gen <span className="bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] bg-clip-text text-transparent">Cloud Architecture</span> Masterclass
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-lg text-white/70 max-w-2xl leading-relaxed">
                Learn how top engineering teams build resilient cloud systems, serverless backends, and enterprise Generative AI integrations.
              </p>

              {/* Event Metadata Pills */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2 text-sm text-white/80">
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2">
                  <Calendar className="h-4 w-4 text-[#ff6545]" />
                  <span>August 15, 2026</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2">
                  <Clock className="h-4 w-4 text-[#ff6545]" />
                  <span>6:00 PM IST (90 Mins)</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2">
                  <Award className="h-4 w-4 text-[#ff6545]" />
                  <span>Verified Certificate</span>
                </div>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-4">
                <Button
                  onClick={() => setRegisterModalOpen(true)}
                  className="w-full sm:w-auto h-13 px-8 rounded-2xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-bold text-base shadow-[0_12px_35px_rgba(255,101,69,0.4)] hover:shadow-[0_16px_45px_rgba(255,101,69,0.55)] border border-white/20 transition-all gap-2 cursor-pointer"
                >
                  <span>Reserve Your Spot</span>
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <a
                  href="#why-attend"
                  className="w-full sm:w-auto inline-flex h-13 items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-6 font-semibold text-white/80 hover:bg-white/10 hover:text-white transition-all"
                >
                  Explore Details
                </a>
              </div>
            </div>

            {/* Hero Card / Feature Box */}
            <div className="lg:col-span-5">
              <div className="relative rounded-3xl border border-white/15 bg-gradient-to-b from-white/[0.08] to-white/[0.02] p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="text-xs uppercase font-bold tracking-widest text-[#ff8068]">
                    Masterclass Agenda
                  </span>
                  <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-0.5 text-xs font-semibold text-emerald-400">
                    Live Demo
                  </span>
                </div>

                <ul className="space-y-3.5 text-sm text-white/80">
                  {[
                    "Architecting High-Throughput Cloud Microservices",
                    "Deploying LLMs & Retrieval Augmented Generation (RAG)",
                    "Cost Optimization & Serverless Workflows",
                    "Live Q&A Session with Chief Architects",
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#ff6545] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
                  <p className="text-xs text-white/50">Seats Remaining</p>
                  <p className="text-2xl font-bold text-white mt-0.5">Limited Spots Available</p>
                  <Button
                    onClick={() => setRegisterModalOpen(true)}
                    size="sm"
                    className="mt-3 w-full bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl font-semibold cursor-pointer"
                  >
                    Claim Your Pass
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. WHY ATTEND SECTION */}
        <section id="why-attend" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#ff8068] mb-2">
              Why Attend
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Designed for Ambitious Engineers & Tech Learners
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: "Production-Grade Insights",
                desc: "Gain real-world architecture insights from senior cloud leaders without theoretical fluff.",
              },
              {
                icon: Laptop,
                title: "Live Hands-On Demos",
                desc: "Watch step-by-step live demonstrations of AI model deployment and serverless orchestration.",
              },
              {
                icon: Award,
                title: "Recognized Certification",
                desc: "Receive a verifiable digital certificate of completion to showcase on LinkedIn & resume.",
              },
            ].map((card, idx) => (
              <div
                key={idx}
                className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 hover:border-[#ff6545]/40 hover:bg-white/[0.05] transition-all space-y-4"
              >
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ff6545]/15 text-[#ff6545] border border-[#ff6545]/30">
                  <card.icon className="h-6 w-6" />
                </div>
                <h4 className="text-xl font-bold text-white">{card.title}</h4>
                <p className="text-sm text-white/65 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. WHAT YOU'LL LEARN */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-xs uppercase font-bold tracking-widest text-[#ff8068]">
                Curriculum Breakdown
              </h2>
              <h3 className="text-3xl sm:text-4xl font-bold text-white">
                What You'll Learn in 90 Minutes
              </h3>
              <p className="text-sm text-white/70 leading-relaxed">
                A structured technical masterclass designed to take you from foundational concepts to advanced cloud and AI strategies.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { module: "Module 1", title: "Modern Cloud Fundamentals", detail: "Multi-cloud architecture & containerization." },
                { module: "Module 2", title: "Generative AI Integration", detail: "Vector DBs, RAG pipelines & prompt engines." },
                { module: "Module 3", title: "Serverless & Event-Driven", detail: "Low-latency API gateways & queue design." },
                { module: "Module 4", title: "Career & Salary Roadmap", detail: "Industry demands for AI & Cloud roles in 2026." },
              ].map((item, idx) => (
                <div key={idx} className="rounded-2xl border border-white/10 bg-black/40 p-5 space-y-2">
                  <span className="text-xs font-semibold text-[#ff8068]">{item.module}</span>
                  <h4 className="text-base font-bold text-white">{item.title}</h4>
                  <p className="text-xs text-white/60">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. SPEAKER PROFILE */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#ff8068] mb-2">
              Featured Speaker
            </h2>
            <h3 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Learn Direct from Industry Leaders
            </h3>
          </div>

          <div className="max-w-3xl mx-auto rounded-3xl border border-white/15 bg-gradient-to-r from-white/[0.06] to-white/[0.02] p-8 backdrop-blur-xl flex flex-col sm:flex-row items-center gap-8 shadow-2xl">
            <div className="relative shrink-0">
              <div className="h-32 w-32 rounded-full border-2 border-[#ff6545] p-1 bg-[#0a0c14] overflow-hidden">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400"
                  alt="Dr. Satvik Sharma"
                  className="h-full w-full object-cover rounded-full"
                />
              </div>
              <span className="absolute bottom-1 right-1 rounded-full bg-[#ff6545] px-2 py-0.5 text-[10px] font-bold text-white">
                LIVE
              </span>
            </div>

            <div className="space-y-3 text-center sm:text-left">
              <div>
                <h4 className="text-2xl font-bold text-white">Dr. Satvik Sharma</h4>
                <p className="text-sm font-medium text-[#ff8068]">
                  Chief Cloud Architect & Ex-Google Staff Engineer
                </p>
              </div>
              <p className="text-xs text-white/70 leading-relaxed">
                14+ years building high-scale distributed systems and enterprise AI solutions. Speaker at global tech summits and mentor to 50,000+ engineers worldwide.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Cloud Native</span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Generative AI</span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-white/80">Distributed Systems</span>
              </div>
            </div>
          </div>
        </section>

        {/* 5. FAQs */}
        <section className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="text-center mb-10">
            <h2 className="text-xs uppercase font-bold tracking-widest text-[#ff8068] mb-2">
              Questions & Answers
            </h2>
            <h3 className="text-3xl font-bold text-white">Frequently Asked Questions</h3>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {[
              {
                q: "Who is eligible to attend this webinar?",
                a: "The masterclass is open to all students, graduates, and working professionals looking to level up their cloud and AI skills.",
              },
              {
                q: "Will I receive a certificate of completion?",
                a: "Yes, all verified attendees will receive a digital Certificate of Participation issued by Skylent Education.",
              },
              {
                q: "What if I miss the live session?",
                a: "Registered participants will receive access to the session recording and presentation materials.",
              },
              {
                q: "Are there any prerequisites?",
                a: "Basic programming or engineering curiosity is helpful. All concepts will be explained clearly from the ground up.",
              },
            ].map((faq, idx) => (
              <AccordionItem
                key={idx}
                value={`item-${idx}`}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-1"
              >
                <AccordionTrigger className="text-base font-semibold text-white hover:text-[#ff8068]">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-white/70 leading-relaxed pb-4">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      {/* Dev-only: clear registration so funnel can be retested */}
      {isDev && (
        <div className="fixed bottom-20 right-4 z-50 max-w-xs rounded-2xl border border-amber-500/40 bg-amber-950/90 p-3 shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1">
            Dev only
          </p>
          <p className="text-[11px] text-amber-100/80 mb-2 leading-snug">
            Clear webinar registration for{" "}
            <span className="font-mono text-amber-50">{DEV_TEST_MOBILE}</span> /{" "}
            <span className="font-mono text-amber-50">{DEV_TEST_EMAIL}</span> so
            you can register again.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={devClearing}
            onClick={clearDevRegistration}
            className="w-full h-9 border-amber-500/50 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20 hover:text-white gap-2"
          >
            {devClearing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Trash2 className="h-3.5 w-3.5" />
            )}
            Clear my test registration
          </Button>
        </div>
      )}

      {/* 6. STICKY REGISTER BUTTON */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 bg-[#050609]/90 backdrop-blur-xl py-3 px-4 shadow-2xl">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
          <div className="hidden sm:block">
            <p className="text-xs font-semibold text-[#ff8068] uppercase tracking-wider">
              Limited Seats Available
            </p>
            <p className="text-sm font-bold text-white">{WEBINAR_TITLE}</p>
          </div>
          <Button
            onClick={() => setRegisterModalOpen(true)}
            className="w-full sm:w-auto h-11 px-6 rounded-xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-bold shadow-[0_8px_25px_rgba(255,101,69,0.35)] hover:shadow-[0_12px_35px_rgba(255,101,69,0.5)] border border-white/20 cursor-pointer"
          >
            Register Now
          </Button>
        </div>
      </div>

      {/* 2-Step Registration Modal */}
      <WebinarRegistrationModal
        open={registerModalOpen}
        onOpenChange={setRegisterModalOpen}
        webinarSlug={WEBINAR_SLUG}
        webinarTitle={WEBINAR_TITLE}
        webinarDate={WEBINAR_DATE}
        priceInr={WEBINAR_PRICE}
      />

      <Footer />
    </div>
  );
}
