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
  PenTool,
  MessageSquare,
  FileText
} from "lucide-react";

const WEBINAR_TITLE = "AI Marketing Launchpad";
const WEBINAR_DATE = "Sunday, August 16, 2026 • 6:00 PM IST";

export default function Webinar() {
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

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

  return (
    <div className="min-h-screen bg-[#050609] text-white selection:bg-[#ff6545]/30">
      <Navbar />

      <main className="relative pt-24 pb-10 overflow-hidden bg-[#050609]">
        {/* Dark Grid Background Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

        {/* Top Ambient Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] opacity-25 pointer-events-none blur-[140px]">
          <div className="absolute inset-0 bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-purple-600 rounded-full scale-[2] origin-top" />
        </div>

        {/* 1. HERO SECTION */}
        <section 
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 rounded-3xl transition-all duration-300"
        >
          {/* Spotlight background blur effect following cursor / touch */}
          <div
            className="pointer-events-none absolute inset-0 rounded-3xl transition-opacity duration-500 blur-2xl"
            style={{
              background: isHovered
                ? `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(255, 101, 69, 0.18), transparent 70%)`
                : `radial-gradient(600px circle at 50% 30%, rgba(255, 101, 69, 0.12), transparent 70%)`,
            }}
          />

          {/* Mobile Ambient Glow */}
          <div className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-full max-w-4xl h-72 bg-[#ff6545]/15 rounded-full blur-[100px] animate-pulse sm:hidden" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-center relative z-10">
            <div className="lg:col-span-7 space-y-8">
              {/* Badge */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="inline-flex items-center gap-2 rounded-full border border-[#ff6545]/40 bg-[#ff6545]/10 px-4 py-1.5 text-xs font-semibold text-[#ff8068] shadow-[0_0_25px_rgba(255,101,69,0.25)]"
              >
                <Sparkles className="h-4 w-4" />
                <span>Founding Webinar</span>
              </motion.div>

              {/* Title */}
              <motion.h1 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-4xl sm:text-5xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.05]"
              >
                Launch Your <span className="bg-gradient-to-r from-[#ff6545] via-[#ff8068] to-[#ffb199] bg-clip-text text-transparent">AI Marketing</span> Career in 90 Minutes
              </motion.h1>

              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-lg sm:text-2xl font-bold text-white/90 border-l-4 border-[#ff6545] pl-4"
              >
                Build Marketing Skills That Companies Actually Hire For
              </motion.p>

              {/* Subtitle */}
              <motion.p 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-base sm:text-lg text-white/70 max-w-2xl leading-relaxed"
              >
                Discover how AI is transforming Digital Marketing, learn to create campaigns using modern AI tools, complete a practical capstone challenge, and unlock exclusive Skylent career rewards all in one live session.
              </motion.p>

              {/* Meta Chips */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex flex-wrap items-center gap-3 pt-2 text-sm font-medium"
              >
                {[
                  { icon: Calendar, text: "16 August 2026" },
                  { icon: Clock, text: "90 Minutes Live" },
                  { icon: Award, text: "Certificate Included" },
                  { icon: Wallet, text: "₹99 Fully Redeemable" },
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
              className="lg:col-span-5 space-y-6"
            >
              {/* Agenda Card */}
              <div className="rounded-3xl border border-white/15 bg-white/[0.02] p-8 backdrop-blur-xl shadow-2xl relative overflow-hidden group hover:border-white/25 transition-all">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#ff6545]/10 rounded-full blur-3xl -mr-10 -mt-10 transition-transform duration-700 group-hover:scale-150 group-hover:bg-[#ff6545]/20"></div>
                <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <Target className="h-6 w-6 text-[#ff6545]" />
                  Masterclass Agenda
                </h3>
                <ul className="space-y-4 text-base text-white/80">
                  {[
                    "Future of AI Marketing",
                    "AI Content Creation Demo",
                    "Prompt Engineering for Marketing",
                    "Create Your First Campaign",
                    "Live Capstone Challenge",
                    "Career Roadmap"
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-[#ff6545] shrink-0" />
                      <span className="font-medium">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom CTA Card */}
              <div className="rounded-3xl border border-[#ff6545]/40 bg-gradient-to-b from-[#ff6545]/10 to-transparent p-6 backdrop-blur-xl shadow-[0_0_40px_rgba(255,101,69,0.1)] relative overflow-hidden">
                <h3 className="text-xs uppercase tracking-widest font-extrabold text-[#ff8068] mb-4 text-center">
                  Everything You Unlock
                </h3>
                <div className="grid grid-cols-2 gap-3 mb-6">
                  {[
                    "Live Webinar", "Certificate", "30-Day Recording", "₹99 Wallet Credit", "Capstone Project", "Career Rewards"
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-semibold text-white/90 bg-white/5 rounded-lg px-3 py-2 border border-white/5">
                      <div className="h-1.5 w-1.5 rounded-full bg-[#ff6545]" />
                      {item}
                    </div>
                  ))}
                </div>
                <Button
                  onClick={() => setRegisterModalOpen(true)}
                  className="w-full h-14 rounded-2xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-bold text-lg shadow-[0_12px_35px_rgba(255,101,69,0.4)] hover:shadow-[0_16px_45px_rgba(255,101,69,0.55)] transition-all gap-2 cursor-pointer hover:scale-[1.02]"
                >
                  Reserve My Seat
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. WHO SHOULD ATTEND */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-white tracking-tight mb-4">
              Who Should Attend?
            </h2>
            <div className="h-1 w-24 bg-gradient-to-r from-[#ff6545] to-transparent mx-auto rounded-full" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: GraduationCap, title: "College Students", desc: "Learn AI skills before graduation." },
              { icon: Briefcase, title: "Fresh Graduates", desc: "Build practical marketing experience." },
              { icon: TrendingUp, title: "Working Professionals", desc: "Use AI to become more productive." },
              { icon: Target, title: "Business Owners", desc: "Grow your business using AI." },
            ].map((card, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -5 }}
                className="rounded-3xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-white/[0.01] p-8 text-center hover:border-[#ff6545]/40 hover:bg-white/[0.06] transition-all group cursor-default shadow-lg"
              >
                <div className="mx-auto h-16 w-16 rounded-2xl bg-[#ff6545]/10 flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-[#ff6545]/20 transition-all border border-[#ff6545]/20 shadow-[0_0_20px_rgba(255,101,69,0.15)]">
                  <card.icon className="h-8 w-8 text-[#ff6545]" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{card.title}</h3>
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Card 1 */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8 shadow-2xl relative overflow-hidden group hover:border-white/20 hover:bg-white/[0.04] transition-all">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-150 transition-transform"></div>
                <Hammer className="h-10 w-10 text-purple-400 mb-6" />
                <h3 className="text-2xl font-bold text-white mb-3">Learn by Building</h3>
                <p className="text-white/60 text-sm leading-relaxed">Not by watching slides. Experience hands-on learning that translates directly to real-world marketing skills.</p>
              </div>

              {/* Card 2 */}
              <div className="rounded-3xl border border-[#ff6545]/30 bg-gradient-to-b from-[#1a110e]/80 to-[#050609]/90 backdrop-blur-xl p-8 shadow-[0_10px_40px_rgba(255,101,69,0.2)] relative overflow-hidden group lg:-translate-y-4 hover:border-[#ff6545]/50 transition-all">
                <div className="absolute top-0 right-0 p-4 opacity-10 text-[#ff6545] transition-transform duration-700 group-hover:scale-125">
                  <Sparkles className="h-32 w-32" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-6">AI Tools Used by Modern Teams</h3>
                <div className="flex flex-wrap gap-2">
                  {["ChatGPT", "Claude", "Canva AI", "Meta AI", "Gemini", "etc."].map((tool, idx) => (
                    <span key={idx} className="px-3 py-1.5 rounded-xl bg-[#ff6545]/10 border border-[#ff6545]/25 text-sm font-semibold text-[#ff8068] backdrop-blur-md">
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card 3 */}
              <div className="rounded-3xl border border-white/10 bg-white/[0.02] backdrop-blur-xl p-8 shadow-2xl relative overflow-hidden group hover:border-white/20 hover:bg-white/[0.04] transition-all">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 group-hover:scale-150 transition-transform"></div>
                <Wallet className="h-10 w-10 text-emerald-400 mb-6" />
                <h3 className="text-2xl font-bold text-white mb-3">Career Rewards</h3>
                <p className="text-white/60 text-sm leading-relaxed">Redeem your ₹99 immediately after attending. That's unique value designed to push you further.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. CURRICULUM TIMELINE */}
        <section className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-5xl font-bold text-white mb-4">
              Your 90-Minute Learning Journey
            </h2>
            <p className="text-lg text-white/60">A structured timeline designed for maximum impact.</p>
          </div>

          <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/15 before:to-transparent">
            {[
              { time: "00–15 mins", title: "Digital Marketing Today", desc: "Understand why AI is reshaping marketing." },
              { time: "15–35 mins", title: "AI Content Creation", desc: "Generate posts, captions and campaigns live." },
              { time: "35–55 mins", title: "Prompt Engineering", desc: "Write prompts that save hours of work." },
              { time: "55–75 mins", title: "Campaign Building", desc: "Create a real content strategy." },
              { time: "75–90 mins", title: "Capstone Challenge", desc: "Build your first AI-powered campaign." },
            ].map((item, idx) => (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                key={idx} 
                className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-[#050609] bg-[#ff6545] text-white shadow-[0_0_15px_rgba(255,101,69,0.5)] shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                  <div className="h-2.5 w-2.5 bg-white rounded-full"></div>
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-6 rounded-2xl border border-white/10 bg-white/[0.02] backdrop-blur-sm group-hover:bg-white/[0.05] group-hover:border-[#ff6545]/30 transition-all shadow-lg hover:shadow-[0_0_20px_rgba(255,101,69,0.1)]">
                  <span className="text-[#ff8068] font-bold text-sm tracking-widest uppercase mb-2 block">{item.time}</span>
                  <h4 className="text-xl font-bold text-white mb-2">{item.title}</h4>
                  <p className="text-white/60 text-sm">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
          <div className="text-center mt-12">
            <div className="inline-flex items-center justify-center px-6 py-3 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 font-medium text-lg italic shadow-[0_0_20px_rgba(168,85,247,0.15)]">
              ✨ "This feels experiential."
            </div>
          </div>
        </section>

        {/* 5. SKYLENT WALLET */}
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
                <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-tight">
                  Your ₹99 <br/>
                  <span className="bg-gradient-to-r from-[#ff6545] to-[#ffb199] bg-clip-text text-transparent">Never Goes to Waste</span>
                </h2>
                <p className="text-lg text-white/70 font-medium leading-relaxed">
                  Every attendee gets ₹99 credited back to their Skylent Wallet. Redeem it for any one reward:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                  {[
                    "1:1 Career Counselling",
                    "Resume Review",
                    "AI Prompt Toolkit",
                    "Digital Marketing eBook",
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
                <p className="text-amber-400 font-bold italic text-lg pt-2">"This is incredibly compelling."</p>
              </div>

              {/* Workflow Flowchart */}
              <div className="bg-black/60 border border-white/10 rounded-3xl p-8 lg:p-10 backdrop-blur-xl shadow-2xl">
                <h3 className="text-2xl font-bold text-white mb-8 text-center tracking-tight">Complete the Webinar. <span className="text-[#ff6545]">Earn More.</span></h3>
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

        {/* 6. CAPSTONE PROJECT */}
        <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="order-2 lg:order-1 grid grid-cols-2 gap-4">
              {[
                { label: "Content", icon: FileText },
                { label: "Captions", icon: PenTool },
                { label: "Hashtags", icon: Target },
                { label: "Content Calendar", icon: Calendar },
                { label: "Prompt Library", icon: Sparkles }
              ].map((item, idx) => (
                <div key={idx} className={`p-8 rounded-3xl bg-gradient-to-br from-white/[0.04] to-transparent border border-white/10 flex flex-col items-center justify-center text-center gap-4 hover:bg-white/[0.08] hover:border-[#ff6545]/40 transition-all shadow-lg ${idx === 4 ? 'col-span-2 bg-[#ff6545]/5 border-[#ff6545]/20' : ''}`}>
                  <item.icon className="h-10 w-10 text-[#ff6545]" />
                  <span className="font-bold text-white text-lg">{item.label}</span>
                </div>
              ))}
            </div>
            
            <div className="order-1 lg:order-2 space-y-6">
              <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
                Build Something <br/> Before You Leave
              </h2>
              <div className="p-6 rounded-2xl border-l-4 border-[#ff6545] bg-[#ff6545]/5 backdrop-blur-sm">
                <p className="text-xl text-white/90">
                  During the webinar you'll create <br/>
                  <strong className="text-[#ff6545] text-2xl mt-2 block">An AI-powered Digital Marketing Campaign</strong>
                </p>
              </div>
              <p className="text-lg text-white/70 leading-relaxed font-medium">
                This becomes your first marketing portfolio project. <span className="text-white">That's way more valuable than just "learning AI."</span>
              </p>
              <Button
                onClick={() => setRegisterModalOpen(true)}
                variant="outline"
                className="border-[#ff6545] text-[#ff8068] hover:bg-[#ff6545] hover:text-white mt-4 rounded-xl h-14 px-8 text-lg font-bold transition-all shadow-[0_0_20px_rgba(255,101,69,0.15)] cursor-pointer"
              >
                Join the Challenge
              </Button>
            </div>
          </div>
        </section>

        {/* 7. HOST SECTION */}
        <section className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-20 border-t border-white/5">
          <div className="rounded-[40px] border border-white/10 bg-gradient-to-br from-white/[0.04] to-transparent p-10 sm:p-16 flex flex-col md:flex-row items-center gap-12 shadow-2xl backdrop-blur-sm">
            <div className="shrink-0 relative">
              <div className="h-48 w-48 rounded-full border-4 border-[#ff6545]/30 p-1.5 overflow-hidden bg-black shadow-[0_0_40px_rgba(255,101,69,0.2)]">
                {/* Fallback avatar if no image */}
                <div className="h-full w-full bg-gradient-to-br from-gray-800 to-gray-900 rounded-full flex items-center justify-center">
                  <span className="text-5xl font-extrabold text-white/30">TPT</span>
                </div>
              </div>
            </div>
            <div className="text-center md:text-left space-y-5">
              <h2 className="text-sm uppercase font-extrabold tracking-widest text-[#ff8068]">Meet Your Host</h2>
              <div>
                <h3 className="text-4xl font-extrabold text-white tracking-tight">Tarini Prasad Tripathy</h3>
                <p className="text-xl text-white/60 mt-1 font-medium">Managing Director & CEO, Skylent</p>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-base text-white/80 mt-6 font-medium">
                <li className="flex items-center gap-3 justify-center md:justify-start">
                  <CheckCircle2 className="h-5 w-5 text-[#ff6545]" />
                  Founder of Skylent
                </li>
                <li className="flex items-center gap-3 justify-center md:justify-start">
                  <CheckCircle2 className="h-5 w-5 text-[#ff6545]" />
                  Industry mentor
                </li>
                <li className="flex items-center gap-3 justify-center md:justify-start">
                  <CheckCircle2 className="h-5 w-5 text-[#ff6545]" />
                  Built AI-first learning ecosystem
                </li>
                <li className="flex items-center gap-3 justify-center md:justify-start">
                  <CheckCircle2 className="h-5 w-5 text-[#ff6545]" />
                  Passionate about future-ready education
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* 8. FAQs */}
        <section className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-24 border-t border-white/5">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">Frequently Asked Questions</h2>
          </div>

          <Accordion type="single" collapsible className="w-full space-y-4">
            {[
              {
                q: "Can I watch later?",
                a: "Yes. You get 30-day access to the recording.",
              },
              {
                q: "Will I get my ₹99 back?",
                a: "Yes. The entire amount becomes Skylent Wallet Credits.",
              },
              {
                q: "Can I redeem wallet credits immediately?",
                a: "Yes. Choose one reward after attendance.",
              },
              {
                q: "Is this beginner friendly?",
                a: "Absolutely. No prior marketing experience needed.",
              },
              {
                q: "Will I build something?",
                a: "Yes. The Capstone Challenge is included where you build a digital marketing campaign.",
              },
            ].map((faq, idx) => (
              <AccordionItem
                key={idx}
                value={`item-${idx}`}
                className="rounded-3xl border border-white/10 bg-white/[0.02] px-8 py-3 data-[state=open]:bg-white/[0.05] data-[state=open]:border-[#ff6545]/30 transition-all shadow-sm hover:bg-white/[0.04]"
              >
                <AccordionTrigger className="text-lg font-bold text-white hover:text-[#ff8068] hover:no-underline">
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
            
            <h2 className="text-5xl sm:text-7xl font-extrabold text-white tracking-tight leading-[1.1]">
              Ready to Experience How <br/>
              <span className="bg-gradient-to-r from-[#ff6545] to-[#ffb199] bg-clip-text text-transparent">Learning Should Feel?</span>
            </h2>
            <p className="text-xl sm:text-2xl text-white/70 max-w-3xl mx-auto font-medium">
              Join the launch edition of Skylent's AI Marketing Launchpad.
            </p>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-8 text-xl sm:text-2xl font-black text-white/90 pb-6">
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
              onClick={() => setRegisterModalOpen(true)}
              className="h-16 px-12 rounded-2xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-bold text-xl shadow-[0_12px_40px_rgba(255,101,69,0.5)] hover:scale-105 transition-transform cursor-pointer"
            >
              Reserve Your Seat
            </Button>
          </div>
        </section>
      </main>

      {/* 2-Step Registration Modal */}
      <WebinarRegistrationModal
        open={registerModalOpen}
        onOpenChange={setRegisterModalOpen}
        webinarTitle={WEBINAR_TITLE}
        webinarDate={WEBINAR_DATE}
      />

      <Footer />
    </div>
  );
}
