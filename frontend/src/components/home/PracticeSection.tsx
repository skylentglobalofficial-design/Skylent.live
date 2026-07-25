import { useState } from "react";
import { BookOpen, CheckCircle2, ClipboardList, FileCheck2 } from "lucide-react";

const activities = [
  { icon: BookOpen, label: "Lesson content" },
  { icon: ClipboardList, label: "Assignments" },
  { icon: FileCheck2, label: "Assessments" },
];

export default function PracticeSection() {
  const [activeTab, setActiveTab] = useState(0);

  return (
    <section className="bg-[#050609] py-20 text-white md:py-24 border-b border-white/[0.08]">
      <div className="container mx-auto max-w-7xl px-6">
        <div className="grid items-center gap-14 lg:grid-cols-[0.82fr_1.18fr]">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Learning workspace</p>
            <h2 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Course content without the clutter.
            </h2>
            <p className="mt-5 leading-7 text-white/60">
              Students see the current lesson, the curriculum and the next required action.
              Quizzes, resources and assignments appear only when they exist.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-white/80">
              {[
                "Resume from the enrolled course.",
                "Track completion with stable lesson records.",
                "View feedback and certificates from the same account.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="overflow-hidden rounded-[22px] border border-white/10 bg-[#0c0d12] shadow-[0_28px_80px_rgba(0,0,0,0.5)] transition-all duration-300 hover:border-[#ff6545]/40 hover:shadow-[0_20px_60px_rgba(255,101,69,0.18)]">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <span className="text-sm font-semibold text-white">Learning workspace</span>
              <span className="text-[10px] uppercase tracking-[0.16em] text-white/40 font-mono">Course activity</span>
            </div>
            <div className="grid sm:grid-cols-[180px_1fr]">
              <div className="border-b border-white/10 bg-black/30 p-4 sm:border-b-0 sm:border-r">
                {activities.map((item, index) => (
                  <button
                    key={item.label}
                    onClick={() => setActiveTab(index)}
                    className={`mb-2 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium transition-all duration-200 cursor-pointer ${
                      activeTab === index
                        ? "bg-[#ff6545]/15 text-[#ff8068] border border-[#ff6545]/30 shadow-sm"
                        : "text-white/50 hover:bg-white/[0.06] hover:text-white border border-transparent"
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" /> {item.label}
                  </button>
                ))}
              </div>
              <div className="p-5 sm:p-6">
                {/* Simple Code/Lesson Illustration without Video Icon */}
                <div className="aspect-video rounded-xl border border-white/10 bg-[#08090d] p-4 flex flex-col justify-between overflow-hidden shadow-inner">
                  <div className="flex items-center gap-1.5 border-b border-white/10 pb-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
                    <span className="ml-3 text-[11px] text-white/35 font-mono">lesson_01_overview.tsx</span>
                  </div>
                  <div className="space-y-2 py-3 font-mono text-[11px] text-white/60">
                    <div className="flex gap-3">
                      <span className="text-white/20 select-none">1</span>
                      <span className="text-[#ff8068]">import</span> <span className="text-white/80">&#123; SkylentOS &#125;</span> <span className="text-[#ff8068]">from</span> <span className="text-green-400">"@skylent/core"</span>;
                    </div>
                    <div className="flex gap-3">
                      <span className="text-white/20 select-none">2</span>
                      <span className="text-[#ff8068]">export default function</span> <span className="text-amber-300">CourseModule</span>() &#123;
                    </div>
                    <div className="flex gap-3">
                      <span className="text-white/20 select-none">3</span>
                      <span className="pl-4 text-white/40">// Real-time progress & course activity</span>
                    </div>
                    <div className="flex gap-3">
                      <span className="text-white/20 select-none">4</span>
                      <span className="pl-4 text-[#ff8068]">return</span> &lt;<span className="text-cyan-300">SkylentOS.Workspace</span> <span className="text-purple-300">status</span>=<span className="text-green-400">"active"</span> /&gt;;
                    </div>
                    <div className="flex gap-3">
                      <span className="text-white/20 select-none">5</span>
                      &#125;
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-white/30 border-t border-white/5 pt-2 font-mono">
                    <span>UTF-8</span>
                    <span>TypeScript React</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-colors hover:border-[#ff6545]/30">
                  <div>
                    <p className="text-xs font-semibold text-white">Lesson activity</p>
                    <p className="mt-1 text-[11px] text-white/50">Progress is saved automatically to your account</p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-[#ff8068]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
