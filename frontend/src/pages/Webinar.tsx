import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WebinarRegistrationModal from "@/components/webinar/WebinarRegistrationModal";
import { Button } from "@/components/ui/button";
import { usePublicWebinars, type DBWebinar } from "@/hooks/useWebinars";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  Award,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Play,
  Wallet,
  GraduationCap,
  Briefcase,
  TrendingUp,
  Target,
  Hammer,
  MessageSquare,
  Video,
  User
} from "lucide-react";

function isPastWebinar(webinar: DBWebinar) {
  const endTime =
    new Date(webinar.startsAt).getTime() + webinar.durationMinutes * 60_000;
  return webinar.status === "COMPLETED" || endTime < Date.now();
}

export default function Webinar() {
  const { data: webinars = [], isLoading } = usePublicWebinars();
  const [selectedWebinar, setSelectedWebinar] = useState<DBWebinar | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const activeWebinar =
    selectedWebinar ||
    webinars.find((webinar) => !isPastWebinar(webinar)) ||
    webinars[0] ||
    null;
  const featuredTitle = activeWebinar?.title || "Skylent Live Masterclass";
  const featuredDate = activeWebinar?.startsAt
    ? `${new Date(activeWebinar.startsAt).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })} • ${new Date(activeWebinar.startsAt).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })} IST`
    : "Schedule to be announced";
  const featuredPrice = activeWebinar?.priceInr ?? 0;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    if (!isHovered) setIsHovered(true);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const rect = e.currentTarget.getBoundingClientRect();
      setMousePos({
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      });
      if (!isHovered) setIsHovered(true);
    }
  };

  const scrollToUpcomingWebinars = () => {
    document.getElementById("upcoming-webinars")?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="min-h-screen bg-[#050609] text-white selection:bg-[#ff6545]/30">
      <Navbar />

      <main className="relative pt-16 pb-10 overflow-hidden bg-[#050609]">
        {/* Dark Grid Background Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

        {/* Top Soft Ambient Glow - subtle highlight, no heavy orange wash */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[400px] opacity-10 pointer-events-none blur-[150px]">
          <div className="absolute inset-0 bg-gradient-to-b from-[#ff6545] via-purple-900 to-transparent rounded-full origin-top" />
        </div>

        {/* 1. HERO SECTION */}
        <section 
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 pb-16 rounded-3xl transition-all duration-300"
        >
          {/* Spotlight background blur effect following cursor / touch */}
          <div
            className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-500 blur-2xl"
            style={{
              background: isHovered
                ? `radial-gradient(500px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255, 101, 69, 0.15), transparent 80%)`
                : "transparent",
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center relative z-10">
            <div className="lg:col-span-7 space-y-8 lg:mt-4">
              {/* Badge spacer keeps hero layout stable after hiding the label. */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-8"
                aria-hidden="true"
              />

              {/* Title */}
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight"
              >
                Join a <span className="bg-gradient-to-r from-[#ff6545] via-[#ff8068] to-[#ffb199] bg-clip-text text-transparent">Practical Live</span> Masterclass
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-lg sm:text-xl font-semibold text-white/90 border-l-4 border-[#ff6545] pl-4"
              >
                Learn the concept, practise the workflow, and leave with a clear next step.
              </motion.p>

              {/* Subtitle */}
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-base sm:text-lg text-white/70 max-w-2xl leading-relaxed"
              >
                Skylent webinars are short, focused sessions for students and professionals who want useful skills without sitting through generic lectures. Pick a live session, join the walkthrough, complete the activity, and keep the replay for revision.
              </motion.p>

              {/* Meta Chips */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex flex-wrap items-center gap-3 pt-2 text-sm font-medium"
              >
                {[
                  { icon: Calendar, text: activeWebinar ? featuredDate : "New sessions coming soon" },
                  { icon: Clock, text: `${activeWebinar?.durationMinutes ?? 90} Minutes Live` },
                  { icon: Award, text: "Certificate Included" },
                  {
                    icon: Wallet,
                    text: activeWebinar
                      ? activeWebinar.priceInr === 0
                        ? "Free Session"
                        : `₹${activeWebinar.priceInr} Fully Redeemable`
                      : "Redeemable Wallet Credit",
                  },
                  { icon: Play, text: "30-Day Replay" },
                ].map((chip, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white/80 backdrop-blur-sm shadow-inner hover:bg-white/10 transition-colors cursor-default">
                    <chip.icon className="h-4 w-4 text-[#ff6545]" />
                    <span>{chip.text}</span>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right Side Cards */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="lg:col-span-5 space-y-4 lg:max-w-[500px] lg:ml-auto"
            >
              {/* Agenda Card */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.02] p-6 backdrop-blur-xl shadow-2xl relative overflow-hidden group hover:border-white/25 transition-all">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#ff6545]/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform duration-700 group-hover:scale-150 group-hover:bg-[#ff6545]/20"></div>
                <h3 className="text-lg font-bold text-white mb-5 flex items-center gap-2">
                  <Target className="h-6 w-6 text-[#ff6545]" />
                  Masterclass Agenda
                </h3>
                <ul className="space-y-3 text-sm text-white/80">
                  {[
                    "Topic briefing and context",
                    "Live expert walkthrough",
                    "Practical framework or template",
                    "Guided hands-on activity",
                    "Q&A with the host",
                    "Next-step learning roadmap"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 text-[#ff6545] shrink-0" />
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom CTA Card */}
              <div className="rounded-3xl border border-[#ff6545]/40 bg-gradient-to-b from-[#ff6545]/10 to-transparent p-5 backdrop-blur-xl shadow-[0_0_40px_rgba(255,101,69,0.1)] relative overflow-hidden">
                <h3 className="text-xs uppercase tracking-widest font-extrabold text-[#ff8068] mb-3 text-center">
                  Everything You Unlock
                </h3>
                <div className="grid grid-cols-2 gap-2.5 mb-5">
                  {[
                    "Live Session",
                    "Certificate",
                    "30-Day Replay",
                    activeWebinar && activeWebinar.priceInr > 0
                      ? `₹${activeWebinar.priceInr} Wallet Credit`
                      : "Learning Support",
                    "Practice Task",
                    "Learning Resources"
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-white/90 bg-white/5 rounded-lg px-3 py-1.5 border border-white/5">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#ff6545]" />
                      {item}
                    </div>
                  ))}
                </div>
                <Button
                  onClick={scrollToUpcomingWebinars}
                  className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-bold text-base shadow-[0_12px_35px_rgba(255,101,69,0.4)] hover:shadow-[0_16px_45px_rgba(255,101,69,0.55)] transition-all gap-2 cursor-pointer hover:scale-[1.02]"
                >
                  Reserve My Seat
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* DYNAMIC UPCOMING WEBINARS SECTION */}
        <section id="upcoming-webinars" className="relative z-10 mx-auto max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8 py-16 border-t border-white/10">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff6545]/40 bg-[#ff6545]/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#ff8068]">
              <Video className="h-3.5 w-3.5" /> Live Schedule
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight mt-3 mb-4">
              All Webinars
            </h2>
            <p className="text-base text-white/60">
              Browse current Skylent sessions across career, technology, business, and practical skill tracks.
            </p>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#ff6545] border-t-transparent" />
            </div>
          ) : webinars.length === 0 ? (
            <div className="max-w-xl mx-auto rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center backdrop-blur-md">
              <h3 className="text-xl font-bold text-white mb-2">No webinars scheduled</h3>
              <p className="text-sm text-white/70">
                Published sessions created by the Skylent team will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {webinars.map((webinar) => {
                const dateStr = new Date(webinar.startsAt).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
                const timeStr = new Date(webinar.startsAt).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                });
                const isSelected = activeWebinar?.id === webinar.id;
                const isPast = isPastWebinar(webinar);

                return (
                  <motion.div
                    key={webinar.id}
                    whileHover={{ y: -4 }}
                    className={`rounded-3xl border p-6 flex flex-col justify-between transition-all duration-300 backdrop-blur-xl ${
                      isSelected
                        ? "border-[#ff6545]/60 bg-[#ff6545]/[0.06] shadow-[0_0_30px_rgba(255,101,69,0.15)]"
                        : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-semibold ${
                            isPast
                              ? "bg-green-500/15 border border-green-500/30 text-green-400"
                              : "bg-[#ff6545]/15 border border-[#ff6545]/30 text-[#ff8068]"
                          }`}
                        >
                          {webinar.status === "LIVE" ? "Live Now" : isPast ? "Completed" : "Upcoming"}
                        </span>
                        <span className="text-xs font-bold text-white/80">
                          {webinar.priceInr === 0 ? "Free" : `₹${webinar.priceInr}`}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-white mb-2 line-clamp-2">
                        {webinar.title}
                      </h3>

                      {webinar.subtitle && (
                        <p className="text-xs text-white/60 mb-4 line-clamp-2">
                          {webinar.subtitle}
                        </p>
                      )}

                      <div className="space-y-2 py-3 border-y border-white/5 text-xs text-white/70 my-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-[#ff6545]" />
                          <span>{dateStr} • {timeStr} IST</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-[#ff6545]" />
                          <span>{webinar.durationMinutes} Minutes Live Session</span>
                        </div>
                        {webinar.speakerName && (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-[#ff6545]" />
                            <span>Speaker: {webinar.speakerName}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {isPast ? (
                      <div className="mt-2 flex h-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-sm font-semibold text-white/50">
                        Session completed
                      </div>
                    ) : (
                      <Button
                        onClick={() => {
                          setSelectedWebinar(webinar);
                          setRegisterModalOpen(true);
                        }}
                        className="w-full mt-2 h-11 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all gap-1.5 cursor-pointer"
                      >
                        <span>Register for Webinar</span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    )}
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* 2. WHO SHOULD ATTEND */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-4">
              Who Should Attend?
            </h2>
            <div className="h-1 w-24 bg-gradient-to-r from-[#ff6545] to-transparent mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: GraduationCap, title: "College Students", desc: "Explore job-relevant topics beyond the syllabus." },
              { icon: Briefcase, title: "Fresh Graduates", desc: "Build proof of learning before interviews." },
              { icon: TrendingUp, title: "Working Professionals", desc: "Upgrade one focused skill without a long course." },
              { icon: Target, title: "Founders & Teams", desc: "Learn practical systems you can apply immediately." },
            ].map((card, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -5 }}
                className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-8 text-center hover:border-[#ff6545]/40 hover:bg-white/[0.06] transition-all group cursor-default shadow-lg"
              >
                <div className="mx-auto h-16 w-16 rounded-2xl bg-[#ff6545]/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-[#ff6545]/20 transition-all border border-[#ff6545]/20 shadow-[0_0_20px_rgba(255,101,69,0.15)]">
                  <card.icon className="h-8 w-8 text-[#ff6545]" />
                </div>
                <h3 className="text-lg font-bold text-white mb-3">{card.title}</h3>
                <p className="text-sm text-white/60 leading-relaxed">{card.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* 3. BENEFITS SECTION */}
        <section className="relative z-10 bg-[#050609] py-24 border-y border-white/5 overflow-hidden">
          {/* Section Blur Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-7xl h-96 bg-[#ff6545]/10 rounded-full blur-[140px] pointer-events-none -z-10" />
          
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
              {/* Card 1 */}
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8 shadow-2xl relative overflow-hidden group hover:border-white/20 hover:bg-white/[0.04] transition-all">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-150 transition-transform"></div>
                <Hammer className="h-10 w-10 text-purple-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-3">Learn by Building</h3>
                <p className="text-white/60 text-sm leading-relaxed">Each session is built around examples, guided practice, and a clear outcome instead of passive slide watching.</p>
              </div>

              {/* Card 2 */}
              <div className="h-full rounded-3xl border border-[#ff6545]/30 bg-gradient-to-b from-[#1a110e]/80 to-[#050609]/90 backdrop-blur-xl p-8 shadow-[0_10px_40px_rgba(255,101,69,0.2)] relative overflow-hidden group hover:border-[#ff6545]/50 transition-all">
                <div className="absolute top-0 right-0 p-4 opacity-10 text-[#ff6545] transition-transform duration-700 group-hover:scale-125">
                  <Sparkles className="h-32 w-32" />
                </div>
                <h3 className="text-xl font-bold text-white mb-6">Tools, Templates, and Frameworks</h3>
                <div className="flex flex-wrap gap-2">
                  {["Playbooks", "Checklists", "Templates", "Live Demos", "Workflows", "Resources"].map((tool, idx) => (
                    <span key={idx} className="px-3 py-1.5 rounded-xl bg-[#ff6545]/10 border border-[#ff6545]/25 text-sm font-semibold text-[#ff8068] backdrop-blur-md">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card 3 */}
              <div className="h-full rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8 shadow-2xl relative overflow-hidden group hover:border-white/20 hover:bg-white/[0.04] transition-all">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-150 transition-transform"></div>
                <Wallet className="h-10 w-10 text-emerald-400 mb-6" />
                <h3 className="text-xl font-bold text-white mb-3">Career Rewards</h3>
                <p className="text-white/60 text-sm leading-relaxed">Your registration fee comes back as Skylent credits, so the session also helps you continue learning after the live class.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. CURRICULUM TIMELINE (HORIZONTAL) */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold text-white mb-4">
              Your {activeWebinar?.durationMinutes ?? 90}-Minute Learning Journey
            </h2>
            <p className="text-base text-white/60">A structured timeline designed for maximum impact.</p>
          </div>

          {/* Horizontal timeline container */}
          <div className="relative">
            {/* Horizontal connecting line across desktop nodes */}
            <div className="hidden lg:block absolute top-[22px] left-[8%] right-[8%] h-0.5 bg-gradient-to-r from-[#ff6545]/20 via-[#ff6545] to-[#ff6545]/20 z-0" />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 relative z-10">
              {[
                { step: "01", time: "00-15 mins", title: "Understand the Topic", desc: "Get the core idea, use case, and why it matters." },
                { step: "02", time: "15-35 mins", title: "Watch the Workflow", desc: "See the host solve a real example step by step." },
                { step: "03", time: "35-55 mins", title: "Use the Framework", desc: "Apply a repeatable template you can reuse later." },
                { step: "04", time: "55-75 mins", title: "Build Along", desc: "Complete a guided task during the live session." },
                { step: "05", time: "75-90 mins", title: "Review and Q&A", desc: "Clarify doubts and get the next learning path." },
              ].map((item, idx) => (
                <motion.div 
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  viewport={{ once: true, margin: "-50px" }}
                  className="flex flex-col items-center text-center group"
                >
                  {/* Glowing Node Dot */}
                  <div className="flex items-center justify-center w-11 h-11 rounded-full border-4 border-[#050609] bg-[#ff6545] text-white font-bold text-xs shadow-[0_0_18px_rgba(255,101,69,0.6)] group-hover:scale-110 transition-transform mb-6 z-10 shrink-0">
                    <div className="h-3 w-3 bg-white rounded-full"></div>
                  </div>

                  {/* Step Card */}
                  <div className="w-full flex-1 p-6 rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm group-hover:bg-white/[0.05] group-hover:border-[#ff6545]/40 transition-all shadow-lg hover:shadow-[0_0_20px_rgba(255,101,69,0.15)] flex flex-col justify-between">
                    <div>
                      <span className="text-[#ff8068] font-bold text-xs tracking-widest uppercase mb-2 block">{item.time}</span>
                      <h4 className="text-base font-bold text-white mb-2 leading-tight">{item.title}</h4>
                      <p className="text-white/60 text-xs leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>


        </section>

        {/* 5. SKYLENT WALLET */}
        {activeWebinar && featuredPrice > 0 && (
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
          <div className="rounded-[40px] bg-gradient-to-br from-[#1a110e] to-black border border-[#ff6545]/20 p-8 sm:p-12 lg:p-16 overflow-hidden relative shadow-[0_20px_50px_rgba(255,101,69,0.1)]">
            {/* Background elements */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#ff6545]/10 rounded-full blur-[120px] pointer-events-none" />
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
              <div className="space-y-8">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-400">
                  <Wallet className="h-4 w-4" />
                  <span>Introducing Skylent Wallet</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white leading-tight">
                  Your ₹{featuredPrice} <br/>
                  <span className="bg-gradient-to-r from-[#ff6545] to-[#ffb199] bg-clip-text text-transparent">Never Goes to Waste</span>
                </h2>
                <p className="text-base text-white/70 font-medium leading-relaxed">
                  Every attendee gets ₹{featuredPrice} credited back to their Skylent Wallet after qualifying attendance. Redeem it toward an available reward:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                  {[
                    "1:1 Career Counselling",
                    "Resume Review",
                    "Skill Toolkit",
                    "Learning Guide",
                    "Future Workshops"
                  ].map((reward, idx) => (
                    <li key={idx} className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-xl p-4 hover:border-[#ff6545]/30 hover:bg-white/10 transition-all">
                      <div className="h-6 w-6 rounded-full bg-[#ff6545] flex items-center justify-center shrink-0 shadow-[0_0_10px_rgba(255,101,69,0.5)]">
                        <CheckCircle2 className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-sm font-bold text-white/90">{reward}</span>
                    </li>
                  ))}
                </ul>

              </div>

              {/* Workflow Flowchart */}
              <div className="bg-black/60 border border-white/10 rounded-3xl p-8 lg:p-10 backdrop-blur-xl shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-8 text-center tracking-tight">Complete the Webinar. <span className="text-[#ff6545]">Earn More.</span></h3>
                <div className="space-y-3">
                  {[
                    { step: "Attendance Verified", icon: CheckCircle2 },
                    { step: "Certificate Unlocked", icon: Award },
                    { step: "LinkedIn Reflection", icon: MessageSquare },
                    { step: "Earn 50 Bonus Credits", icon: Sparkles },
                    { step: "Redeem More Resources", icon: Wallet }
                  ].map((item, idx) => (
                    <div key={idx} className="flex flex-col items-center">
                      <div className="flex items-center justify-center w-full max-w-xs bg-white/5 border border-white/10 rounded-2xl py-4 px-6 gap-3 shadow-inner hover:bg-white/10 hover:border-[#ff6545]/30 transition-all">
                        <item.icon className="h-5 w-5 text-[#ff6545]" />
                        <span className="font-bold text-white">{item.step}</span>
                      </div>
                      {idx < 4 && (
                        <div className="h-6 w-px bg-gradient-to-b from-[#ff6545]/50 to-transparent my-1" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* 7. HOST SECTION */}
        {activeWebinar?.speakerName && (
        <section className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/5">
          <div className="rounded-[40px] border border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent p-10 sm:p-16 flex flex-col md:flex-row items-center gap-12 shadow-2xl backdrop-blur-sm">
            <div className="shrink-0 relative">
              <div className="h-48 w-48 rounded-full border-4 border-[#ff6545]/30 p-1.5 overflow-hidden bg-black shadow-[0_0_40px_rgba(255,101,69,0.2)]">
                {activeWebinar.speakerImageUrl ? (
                  <img
                    src={activeWebinar.speakerImageUrl}
                    alt={activeWebinar.speakerName}
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-gray-800 to-gray-900">
                    <span className="text-4xl font-extrabold text-white/30">
                      {activeWebinar.speakerName
                        .split(/\s+/)
                        .map((part) => part[0])
                        .join("")
                        .slice(0, 3)
                        .toUpperCase()}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="text-center md:text-left space-y-5">
              <h2 className="text-sm uppercase font-extrabold tracking-widest text-[#ff8068]">Meet Your Host</h2>
              <div>
                <h3 className="text-3xl font-extrabold text-white tracking-tight">
                  {activeWebinar.speakerName}
                </h3>
                {activeWebinar.speakerTitle && (
                  <p className="text-lg text-white/60 mt-1 font-medium">
                    {activeWebinar.speakerTitle}
                  </p>
                )}
              </div>
              {activeWebinar.speakerBio && (
                <p className="mt-6 text-base font-medium leading-relaxed text-white/75">
                  {activeWebinar.speakerBio}
                </p>
              )}
            </div>
          </div>
        </section>
        )}

        {/* 8. FAQs */}
        <section className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-24 border-t border-white/5">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Frequently Asked Questions</h2>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {[
              {
                q: "Can I watch later?",
                a: "Yes. You get 30-day access to the recording.",
              },
              {
                q: activeWebinar && featuredPrice > 0
                  ? `Will I get my ₹${featuredPrice} back?`
                  : "Does the webinar include learner benefits?",
                a: activeWebinar && featuredPrice > 0
                  ? `Yes. ₹${featuredPrice} becomes Skylent Wallet Credits after qualifying attendance.`
                  : "Yes. Each session includes the benefits listed with that webinar.",
              },
              {
                q: "Can I redeem wallet credits immediately?",
                a: "Yes. Choose one reward after attendance.",
              },
              {
                q: "Is this beginner friendly?",
                a: "Yes. Sessions are designed to give context first, then move into practice.",
              },
              {
                q: "Will I build something?",
                a: "Yes. Every session includes a practical activity or guided output.",
              },
            ].map((faq, idx) => (
              <AccordionItem
                key={idx}
                value={`item-${idx}`}
                className="rounded-3xl border border-white/10 bg-white/[0.02] px-8 py-3 data-[state=open]:bg-white/[0.05] data-[state=open]:border-[#ff6545]/30 transition-all shadow-sm hover:bg-white/[0.04]"
              >
                <AccordionTrigger className="text-base font-bold text-white hover:text-[#ff8068] hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-base text-white/70 leading-relaxed pb-4 font-medium">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* 9. FINAL CTA */}
        <section className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-32 text-center border-t border-white/5">
          <div className="space-y-10 relative">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[400px] bg-gradient-to-r from-[#ff6545]/20 to-purple-600/20 blur-[120px] rounded-full pointer-events-none -z-10" />
            
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Ready to Experience How <br/>
              <span className="bg-gradient-to-r from-[#ff6545] to-[#ffb199] bg-clip-text text-transparent">Learning Should Feel?</span>
            </h2>
            <p className="text-base sm:text-lg text-white/70 max-w-3xl mx-auto font-medium">
              Join a focused live session and turn one evening into usable progress.
            </p>
            <div className="flex flex-wrap justify-center gap-3 sm:gap-6 text-lg sm:text-xl font-black text-white/90 pb-6">
              <span>Learn.</span>
              <span className="text-[#ff6545]">•</span>
              <span>Build.</span>
              <span className="text-[#ff6545]">•</span>
              <span>Earn.</span>
              <span className="text-[#ff6545]">•</span>
              <span>Redeem.</span>
              <span className="text-[#ff6545]">•</span>
              <span>Grow.</span>
            </div>
            
            <Button
              onClick={scrollToUpcomingWebinars}
              className="h-14 px-10 rounded-2xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-bold text-lg shadow-[0_12px_40px_rgba(255,101,69,0.5)] hover:scale-105 transition-transform cursor-pointer"
            >
              Reserve Your Seat
            </Button>
          </div>
        </section>
      </main>

      {/* 2-Step Registration Modal */}
      {activeWebinar && (
        <WebinarRegistrationModal
          open={registerModalOpen}
          onOpenChange={setRegisterModalOpen}
          webinarSlug={activeWebinar.slug}
          webinarTitle={featuredTitle}
          webinarDate={featuredDate}
          priceInr={featuredPrice}
        />
      )}

      <Footer />
    </div>
  );
}
