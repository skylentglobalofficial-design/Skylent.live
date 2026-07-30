import { useState } from "react";
import { BookOpen, CheckCircle2, ClipboardList, FileCheck2 } from "lucide-react";

const activities = [
  {
    icon: BookOpen,
    label: "Lesson content",
    file: "lesson_01_overview.tsx",
    language: "TypeScript React",
    statusTitle: "Lesson activity",
    statusCopy: "Progress is saved automatically to your account",
    lines: [
      [
        { text: "import", tone: "accent" },
        { text: " { SkylentOS } ", tone: "default" },
        { text: "from", tone: "accent" },
        { text: ' "@skylent/core";', tone: "success" },
      ],
      [
        { text: "export default function", tone: "accent" },
        { text: " CourseModule", tone: "warning" },
        { text: "() {" },
      ],
      [{ text: "  // Real-time progress and course activity", tone: "muted" }],
      [
        { text: "  return", tone: "accent" },
        { text: " <" },
        { text: "SkylentOS.Workspace", tone: "info" },
        { text: " status", tone: "purple" },
        { text: "=" },
        { text: '"active"', tone: "success" },
        { text: " />;" },
      ],
      [{ text: "}" }],
    ],
  },
  {
    icon: ClipboardList,
    label: "Assignments",
    file: "assignment_queue.json",
    language: "Course Tasks",
    statusTitle: "Assignment activity",
    statusCopy: "Submissions, due dates, and faculty feedback stay linked",
    lines: [
      [{ text: "{" }],
      [
        { text: '  "pending"', tone: "accent" },
        { text: ": " },
        { text: '"Practical worksheet"', tone: "success" },
        { text: "," },
      ],
      [
        { text: '  "due"', tone: "accent" },
        { text: ": " },
        { text: '"Friday, 6 PM"', tone: "warning" },
        { text: "," },
      ],
      [
        { text: '  "feedback"', tone: "accent" },
        { text: ": " },
        { text: '"Faculty review enabled"', tone: "info" },
      ],
      [{ text: "}" }],
    ],
  },
  {
    icon: FileCheck2,
    label: "Assessments",
    file: "assessment_result.yaml",
    language: "Quiz Engine",
    statusTitle: "Assessment activity",
    statusCopy: "Scores and completion status update the learner record",
    lines: [
      [
        { text: "assessment", tone: "accent" },
        { text: ": module_check" },
      ],
      [
        { text: "questions", tone: "accent" },
        { text: ": " },
        { text: "12", tone: "warning" },
      ],
      [
        { text: "passing_score", tone: "accent" },
        { text: ": " },
        { text: "70%", tone: "success" },
      ],
      [
        { text: "certificate_ready", tone: "accent" },
        { text: ": " },
        { text: "after_completion", tone: "info" },
      ],
      [{ text: "status: synced", tone: "success" }],
    ],
  },
];

const toneClass = {
  accent: "text-[#ff8068]",
  default: "text-white/80",
  success: "text-green-400",
  warning: "text-amber-300",
  muted: "text-white/40",
  info: "text-cyan-300",
  purple: "text-purple-300",
} as const;

export default function PracticeSection() {
  const [activeTab, setActiveTab] = useState(0);
  const active = activities[activeTab];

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
                    <span className="ml-3 text-[11px] text-white/35 font-mono">{active.file}</span>
                  </div>
                  <div className="space-y-2 py-3 font-mono text-[11px] text-white/60">
                    {active.lines.map((line, index) => (
                      <div key={`${active.label}-${index}`} className="flex gap-3">
                        <span className="text-white/20 select-none">{index + 1}</span>
                        <span>
                          {line.map((part, partIndex) => (
                            <span
                              key={`${part.text}-${partIndex}`}
                              className={toneClass[(part.tone ?? "default") as keyof typeof toneClass]}
                            >
                              {part.text}
                            </span>
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-white/30 border-t border-white/5 pt-2 font-mono">
                    <span>UTF-8</span>
                    <span>{active.language}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-colors hover:border-[#ff6545]/30">
                  <div>
                    <p className="text-xs font-semibold text-white">{active.statusTitle}</p>
                    <p className="mt-1 text-[11px] text-white/50">{active.statusCopy}</p>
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
