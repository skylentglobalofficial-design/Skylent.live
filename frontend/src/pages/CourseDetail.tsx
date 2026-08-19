import { useEffect, useState } from "react";
import { useParams, Link, useNavigate, Navigate, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Clock,
  ExternalLink,
  FileText,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Play,
} from "lucide-react";
import type { DBModule, DBPricingPlan } from "@/hooks/useCourses";
import { Button } from "@/components/ui/button";
import Layout from "@/components/Layout";
import { useAuth } from "@/hooks/AuthProvider";
import { useCourseBySlug } from "@/hooks/useCourses";
import { useMyProgramEnrollments } from "@/hooks/useProgramPurchases";
import { Skeleton } from "@/components/ui/skeleton";
import StickyCTA from "@/components/StickyCTA";
import ProgramEnquiryDialog from "@/components/ProgramEnquiryDialog";
import SEO from "@/components/SEO";
import { isPublicCourse } from "@/lib/publicCourses";
import { resolveSavedLabs } from "@/lib/labs";
import AuroraBackdrop from "@/components/AuroraBackdrop";
import ProgramPurchaseDialog from "@/components/program/ProgramPurchaseDialog";
import MuxPlayer from "@mux/mux-player-react";
import { parseMuxPlayback } from "@/lib/mux";

type DetailTab = "overview" | "curriculum" | "labs" | "certificate";

function isLearningModule(mod: DBModule) {
  return !mod.kind || mod.kind === "module";
}

function countPhrase(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function planAccessHighlights(
  plan: Pick<DBPricingPlan, "included_item_ids">,
  items: DBModule[]
): string[] {
  if (!items.length) return [];
  const includedIds = plan.included_item_ids;
  const included = !includedIds
    ? items
    : items.filter((item) => includedIds.includes(item.id));

  const totalModules = items.filter(isLearningModule).length;
  const includedModules = included.filter(isLearningModule).length;
  const includedQuizzes = included.filter((item) => item.kind === "quiz").length;
  const includedAssignments = included.filter(
    (item) => item.kind === "assignment"
  ).length;

  const chips: string[] = [];
  if (includedModules > 0) {
    chips.push(
      includedModules === totalModules
        ? countPhrase(includedModules, "module", "modules")
        : `${includedModules} of ${totalModules} modules`
    );
  }
  if (includedQuizzes > 0) {
    chips.push(countPhrase(includedQuizzes, "quiz", "quizzes"));
  }
  if (includedAssignments > 0) {
    chips.push(countPhrase(includedAssignments, "assignment", "assignments"));
  }
  return chips;
}

const CourseDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const { course, isLoading, isError } = useCourseBySlug(slug);
  const { data: enrollments } = useMyProgramEnrollments();
  const [expandedModule, setExpandedModule] = useState<string | null>(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [purchaseOpen, setPurchaseOpen] = useState(false);
  const [urlPurchaseClosed, setUrlPurchaseClosed] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<{ planName: string; price: number } | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash !== "#learning-plans") return;
    setActiveTab("overview");
    const timer = window.setTimeout(() => {
      document.getElementById("learning-plans")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [course?.id]);

  // After login/register redirect: /courses/:slug?purchase=1&plan=… → open buy dialog once session is ready
  const openPurchaseFromUrl =
    !urlPurchaseClosed &&
    !authLoading &&
    !isLoading &&
    searchParams.get("purchase") === "1" &&
    !!course &&
    isPublicCourse(course) &&
    !enrollments?.some((e) => e.programId === course.id);

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-6 py-32 space-y-6 bg-[#050609]">
          <Skeleton className="h-12 w-1/2 bg-white/10" />
          <Skeleton className="h-6 w-3/4 bg-white/10" />
          <Skeleton className="h-40 w-full rounded-2xl bg-white/10" />
        </div>
      </Layout>
    );
  }

  if (isError) {
    return (
      <Layout>
        <div className="container mx-auto px-6 py-32 text-center bg-[#050609]">
          <p className="text-red-400 font-medium mb-2">Failed to load course details</p>
          <Button asChild variant="outline" className="border-white/15 text-white hover:bg-white/10"><Link to="/programs">Back to Programs</Link></Button>
        </div>
      </Layout>
    );
  }

  if (!course || !isPublicCourse(course)) return <Navigate to="/programs" replace />;

  const myEnrollment = enrollments?.find((e) => e.programId === course.id);
  const enrolled = Boolean(myEnrollment);
  const plans = course.pricing_plans ?? [];
  // Only show plans configured in Super Admin — no hardcoded fallbacks
  const displayPlans = plans.map((plan) => ({
    id: plan.id,
    plan_name: plan.plan_name,
    price: plan.price,
    original_price: plan.original_price,
    is_popular: plan.is_popular,
    features: plan.features ?? [],
    included_item_ids: plan.included_item_ids,
  }));
  const freePlan = displayPlans.find((plan) => plan.price === 0);
  const skills = course.skills ?? [];
  const highlights = course.highlights ?? [];
  const learningModules = course.modules.filter(isLearningModule);
  const totalLessons = learningModules.reduce((s, m) => s + m.lessons.length, 0);
  const wantsUpgrade = Boolean(
    myEnrollment &&
      selectedPlan &&
      selectedPlan.planName !== myEnrollment.planName
  );
  const isProfessional = course.category === "professional";
  const publishedLabs = resolveSavedLabs(course, course.labs).filter((lab) => lab.status === "published");
  const certificate = course.certificate;
  const preview = course.preview_video_url
    ? parseMuxPlayback(course.preview_video_url)
    : null;

  const defaultPlan =
    displayPlans.find((plan) => plan.is_popular) ??
    [...displayPlans].sort((a, b) => a.price - b.price)[0];
  const returnPlanName = searchParams.get("plan");
  const returnPlan = returnPlanName
    ? displayPlans.find((plan) => plan.plan_name === returnPlanName)
    : undefined;
  const purchasePlan =
    selectedPlan ??
    (returnPlan
      ? { planName: returnPlan.plan_name, price: returnPlan.price }
      : null);
  const canPurchase =
    Boolean(defaultPlan) || typeof course.starting_price === "number";

  const openPurchase = (plan?: (typeof displayPlans)[number]) => {
    const nextPlan = plan ?? defaultPlan;
    setSelectedPlan(
      nextPlan
        ? { planName: nextPlan.plan_name, price: nextPlan.price }
        : null
    );

    // Not signed in → go straight to login, return here with ?purchase=1 after sign-in
    if (!authLoading && !user) {
      const returnPath = `/courses/${course.slug}?purchase=1${
        nextPlan?.plan_name ? `&plan=${encodeURIComponent(nextPlan.plan_name)}` : ""
      }`;
      navigate(`/login?redirect=${encodeURIComponent(returnPath)}`);
      return;
    }

    setPurchaseOpen(true);
  };

  const handleFreeEnroll = async () => {
    openPurchase(freePlan);
  };

  const tabs: { key: DetailTab; label: string; icon: typeof BookOpen }[] = [
    { key: "overview", label: "Overview", icon: BookOpen },
    { key: "curriculum", label: "Curriculum", icon: FileText },
    ...(publishedLabs.length > 0
      ? [{ key: "labs" as DetailTab, label: "Virtual Labs", icon: FlaskConical }]
      : []),
    { key: "certificate", label: "Certificate", icon: Award },
  ];

  return (
    <Layout>
      <SEO
        title={`${course.title} — Skylent Education`}
        description={course.short_desc || course.description?.slice(0, 155) || `Learn ${course.title} with Skylent Education.`}
        path={`/courses/${course.slug}`}
      />
      {/* ─── Hero ────────────────────────────────────────── */}
      <section className="relative -mt-16 overflow-hidden border-b border-white/10 bg-[#050609] pb-16 pt-28 text-white">
        <AuroraBackdrop compact />
        <div className="container relative z-10 mx-auto max-w-7xl px-6">
          <div className="flex items-center gap-2 text-white/50 text-sm mb-8">
            <Link to="/programs" className="hover:text-white transition-colors">Programs</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-white font-medium">{course.title}</span>
          </div>

          <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068] mb-3">
                Programme
              </p>

              <h1 className="max-w-4xl text-4xl font-semibold mb-5 leading-[1.08] tracking-tight text-white md:text-6xl">{course.title}</h1>
              <p className="text-base md:text-lg text-white/60 mb-6 leading-relaxed max-w-2xl">{course.short_desc}</p>

              <div className="flex flex-wrap items-center gap-5 text-sm text-white/60 mb-6">
                {course.duration && <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-[#ff8068]" /> {course.duration}</span>}
                <span className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-[#ff8068]" /> {learningModules.length} Modules</span>
                <span className="flex items-center gap-2"><Play className="w-4 h-4 text-[#ff8068]" /> {totalLessons} Lessons</span>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {skills.map((s) => (
                    <span key={s} className="text-xs px-3 py-1.5 rounded-md bg-white/[0.05] text-white/90 font-medium border border-white/10">{s}</span>
                  ))}
                </div>
              )}
            </motion.div>


            {/* Enrollment / Enquiry Card */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="lg:sticky lg:top-24">
              {enrolled ? (
                <div className="bg-[#0a0b10] text-white rounded-2xl p-8 shadow-2xl border border-white/10 text-center">
                  <CheckCircle className="w-14 h-14 text-[#ff8068] mx-auto mb-4" />
                  <h3 className="font-bold text-white text-xl mb-2">You're Enrolled!</h3>
                  <p className="text-sm text-white/60 mb-5">
                    {myEnrollment?.planName
                      ? `${myEnrollment.planName} is active. Pick up where you left off, or upgrade below for more access.`
                      : "Pick up where you left off."}
                  </p>
                  <Button asChild size="lg" className="w-full text-base py-6 gap-2 bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl">
                    <Link to="/lms/programs">Open My Programs <ArrowRight className="w-5 h-5" /></Link>
                  </Button>
                </div>
              ) : freePlan ? (
                <div className="bg-[#0a0b10] text-white rounded-2xl p-8 shadow-sm border border-white/10">
                  <div className="text-center mb-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-white/40">Programme fee</p>
                    <h3 className="mt-2 font-semibold text-white text-2xl">Free</h3>
                    <p className="text-sm text-white/60 mt-2">Sign in to add this programme to your learning dashboard.</p>
                  </div>
                  <Button size="lg" className="w-full text-base py-6 gap-2 bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl shadow-[0_8px_25px_rgba(255,101,69,0.25)]" onClick={handleFreeEnroll}>
                    Enroll now <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              ) : (
                <div className="bg-[#0a0b10] text-white rounded-2xl p-8 shadow-sm border border-white/10">
                  <div className="text-center mb-6">
                    <p className="text-xs uppercase tracking-[0.18em] text-[#ff8068]">Learning plans</p>
                    <h3 className="font-semibold text-white text-lg mt-1">Interested in this programme?</h3>
                    <p className="text-sm text-white/60 mt-2">
                      Sign in with your open learner account, then choose a plan and complete purchase.
                    </p>
                  </div>
                  <Button size="lg" className="w-full text-base py-6 gap-2 bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl shadow-[0_8px_25px_rgba(255,101,69,0.25)]" onClick={() => canPurchase ? openPurchase() : setEnquiryOpen(true)}>
                    <GraduationCap className="w-5 h-5" /> {canPurchase ? "Buy program" : "Contact Admissions"}
                  </Button>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* ─── Tab Navigation ──────────────────────────────── */}
      {preview && (
        <section className="border-y border-white/10 bg-[#07080c] px-6 py-14 text-white">
          <div className="container mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-[1fr_1.5fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Free lesson preview</p>
              <h2 className="mt-3 text-3xl font-semibold">Watch 10 seconds before you enrol</h2>
              <p className="mt-3 leading-7 text-white/60">
                Preview {course.preview_lesson_title ? `“${course.preview_lesson_title}”` : "one lesson"}. The complete lecture unlocks only after purchasing the program.
              </p>
            </div>
            <div className="aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
              <MuxPlayer playbackId={preview.playbackId} tokens={{ playback: preview.token }} streamType="on-demand" allowAdBlocker disableTracking disablePictureInPicture poster="" accentColor="#ff6545" className="h-full w-full" style={{ width: "100%", height: "100%" }} />
            </div>
          </div>
        </section>
      )}

      <div className="sticky top-16 z-30 bg-[#050609] border-b border-white/10 text-white">
        <div className="container mx-auto max-w-7xl px-6">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                className={`flex items-center gap-2 px-5 py-3.5 text-sm font-medium border-b-2 transition-all whitespace-nowrap ${
                  activeTab === t.key
                    ? "border-[#ff6545] text-[#ff8068]"
                    : "border-transparent text-white/50 hover:text-white hover:border-white/20"
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Tab Content ─────────────────────────────────── */}
      <div className="py-16 bg-[#050609] text-white min-h-[500px]">
        <div className="container mx-auto max-w-7xl px-6">
          {activeTab === "overview" && (
            <div className="grid max-w-5xl gap-10 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div>
                <h2 className="text-3xl font-semibold text-white mb-6">
                  {isProfessional ? "What You Will Learn" : "Course Overview"}
                </h2>
                <p className="text-white/60 leading-relaxed mb-8 text-lg">
                  {course.description || course.short_desc}
                </p>

                {highlights.length > 0 && (
                  <div className="mb-10">
                    <h3 className="text-xl font-semibold text-white mb-4">
                      {isProfessional ? "What you will learn" : "Highlights"}
                    </h3>
                    <ul className="space-y-3">
                      {highlights.map((item) => (
                        <li key={item} className="flex gap-3 text-sm text-white/70">
                          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Tools & Technologies */}
                {skills.length > 0 && (
                  <div className="mb-10">
                    <h3 className="text-xl font-semibold text-white mb-4">Tools & Technologies</h3>
                    <div className="flex flex-wrap gap-2">
                      {skills.map((s) => (
                        <span key={s} className="text-sm px-4 py-2 rounded-lg bg-white/[0.04] text-white font-medium border border-white/10">{s}</span>
                      ))}
                    </div>
                  </div>
                )}

                {displayPlans.length > 0 && (
                  <section id="learning-plans" className="mb-10 scroll-mt-28">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff8068]">Learning plans</p>
                    <h3 className="mt-3 text-2xl font-semibold text-white">Choose the depth that fits your goal</h3>
                    <div className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
                      {displayPlans.map((plan) => {
                        const accessChips = planAccessHighlights(plan, course.modules);
                        return (
                        <article
                          key={plan.id}
                          className={`relative flex h-full flex-col overflow-hidden rounded-2xl border p-6 ${
                            plan.is_popular
                              ? "border-[#ff6545]/40 bg-[#ff6545]/[0.08]"
                              : "border-white/10 bg-[#0a0b10]"
                          }`}
                        >
                          {plan.is_popular && (
                            <span className="absolute right-4 top-4 rounded-full bg-[#ff6545] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                              Job Ready
                            </span>
                          )}
                          <div className="flex min-h-0 flex-1 flex-col">
                          <h4 className="max-w-[78%] text-lg font-semibold text-white">{plan.plan_name}</h4>
                          <div className="mt-4 flex items-end gap-2">
                            <span className="text-2xl font-semibold text-white">₹{plan.price.toLocaleString("en-IN")}</span>
                            {plan.original_price && plan.original_price > plan.price && (
                              <span className="pb-1 text-xs text-white/40 line-through">
                                ₹{Number(plan.original_price).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                          <div className="mt-4 flex min-h-[2rem] flex-wrap gap-2">
                            {accessChips.map((chip) => (
                              <span
                                key={chip}
                                className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium tracking-wide text-white/70"
                              >
                                {chip}
                              </span>
                            ))}
                          </div>
                          {(plan.features ?? []).length > 0 ? (
                            <ul className="mt-5 space-y-2">
                              {(plan.features ?? []).map((feature) => (
                                <li key={feature} className="flex gap-2 text-sm text-white/60">
                                  <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
                                  <span>{feature}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <div className="mt-5 flex-1" />
                          )}
                          </div>
                          {(() => {
                            const isCurrent =
                              enrolled && plan.plan_name === myEnrollment?.planName;
                            const canUpgrade =
                              enrolled &&
                              !isCurrent &&
                              plan.price >= (myEnrollment?.amountInr ?? 0);
                            return (
                              <Button
                                className="mt-6 w-full bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl"
                                disabled={Boolean(isCurrent || (enrolled && !canUpgrade))}
                                onClick={() => openPurchase(plan)}
                              >
                                {isCurrent
                                  ? "Current plan"
                                  : canUpgrade
                                    ? "Upgrade to this plan"
                                    : enrolled
                                      ? "Lower-priced plan"
                                      : "Buy this plan"}
                              </Button>
                            );
                          })()}
                        </article>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              <aside className="h-fit rounded-2xl border border-white/10 bg-[#0a0b10] p-5">
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-white/40">Program facts</p>
                <dl className="mt-4 space-y-4 text-sm">
                  {course.duration && <div><dt className="text-white/40">Duration</dt><dd className="mt-1 font-medium text-white">{course.duration}</dd></div>}
                  <div><dt className="text-white/40">Curriculum</dt><dd className="mt-1 font-medium text-white">{learningModules.length} modules · {totalLessons} lessons</dd></div>
                </dl>
              </aside>
            </div>
          )}

          {activeTab === "curriculum" && (
            <div className="max-w-3xl">
              <div className="flex items-end justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-semibold text-white mb-2">Course Curriculum</h2>
                  <p className="text-white/60">{learningModules.length} modules · {totalLessons} lessons</p>
                </div>
                {course.modules.length > 0 && (
                  <Button variant="ghost" size="sm" className="text-xs text-white/60 hover:text-white" onClick={() => setExpandedModule(expandedModule ? null : "all")}>
                    {expandedModule === "all" ? "Collapse All" : "Expand All"}
                  </Button>
                )}
              </div>

              {course.modules.length === 0 ? (
                <div className="bg-[#0a0b10] rounded-2xl border border-white/10 p-12 text-center">
                  <BookOpen className="w-10 h-10 text-white/20 mx-auto mb-3" />
                  <p className="text-white/60">No curriculum has been published for this programme.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {course.modules.map((mod, i) => {
                    const isExpanded = expandedModule === "all" || expandedModule === mod.id;
                    return (
                      <motion.div key={mod.id} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}
                        className="bg-[#0a0b10] rounded-2xl border border-white/10 overflow-hidden hover:border-[#ff6545]/30 transition-colors">
                        <button onClick={() => setExpandedModule(isExpanded ? null : mod.id)} className="w-full flex items-center justify-between px-6 py-5 text-left group">
                          <div className="flex items-center gap-4">
                            <div className="w-9 h-9 rounded-lg bg-[#ff6545]/10 flex items-center justify-center text-sm font-bold text-[#ff8068] shrink-0">
                              {mod.kind === "quiz" ? (
                                <HelpCircle className="h-4 w-4" />
                              ) : mod.kind === "assignment" ? (
                                <ClipboardList className="h-4 w-4" />
                              ) : (
                                String(i + 1).padStart(2, "0")
                              )}
                            </div>
                            <div>
                              <h4 className="font-semibold text-white group-hover:text-[#ff8068] transition-colors">{mod.title}</h4>
                              <p className="text-xs text-white/40 mt-0.5">
                                {mod.kind === "quiz"
                                  ? "Quiz"
                                  : mod.kind === "assignment"
                                    ? "Assignment"
                                    : `${mod.lessons.length} lessons`}
                              </p>
                            </div>
                          </div>
                          <ChevronDown className={`w-5 h-5 text-white/40 transition-transform duration-200 ${isExpanded ? "rotate-180" : ""}`} />
                        </button>
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
                              <div className="px-6 pb-5 pt-1 border-t border-white/10 space-y-1.5">
                                {mod.lessons.map((lesson) => (
                                  <div key={lesson.id} className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-white/[0.04] transition-colors">
                                    <div className="w-6 h-6 rounded-full bg-[#ff6545]/10 flex items-center justify-center shrink-0">
                                      <Play className="w-3 h-3 text-[#ff8068]" />
                                    </div>
                                    <span className="text-sm text-white/70 flex-1">{lesson.title}</span>
                                  </div>
                                ))}
                                {mod.quizzes.length > 0 && (
                                  <div className="flex items-center gap-3 py-2 px-3 rounded-lg text-sm text-white/60">
                                    <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                                      <FileText className="w-3 h-3 text-[#ff8068]" />
                                    </div>
                                    {mod.quizzes.length} {mod.quizzes.length === 1 ? "Quiz" : "Quizzes"}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === "labs" && publishedLabs.length > 0 && (
            <motion.section
              key="labs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff8068]">Practical work</p>
                <h2 className="mt-3 text-2xl font-semibold text-white">Virtual Labs</h2>
                <p className="mt-3 text-sm leading-6 text-white/60">
                  Labs become available after enrolment. Each activity uses the instructions,
                  starter material and workspace configured for this course.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {publishedLabs.map((lab) => (
                  <article key={lab.id} className="rounded-2xl border border-white/10 bg-[#0a0b10] p-6">
                    <div className="flex items-start justify-between gap-4">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ff6545]/10 text-[#ff8068]">
                        <FlaskConical className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-white/50">
                        {lab.labType === "external" ? "External" : "Guided"}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold text-white">{lab.title}</h3>
                    {lab.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-white/60">{lab.description}</p>
                    )}
                    <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-white/50">
                      {lab.estimatedMinutes && <span>{lab.estimatedMinutes} min</span>}
                      {lab.labType === "external" && (
                        <span className="inline-flex items-center gap-1">
                          <ExternalLink className="h-3.5 w-3.5" /> Configured workspace
                        </span>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </motion.section>
          )}

          {activeTab === "certificate" && (
            <div className="max-w-2xl mx-auto text-center">
              <div className="w-14 h-14 rounded-xl bg-[#ff6545]/10 flex items-center justify-center mx-auto mb-5">
                <Award className="w-6 h-6 text-[#ff8068]" />
              </div>
              <h2 className="text-2xl md:text-3xl font-semibold text-white mb-3">
                {certificate?.title?.trim() || "Certificate of completion"}
              </h2>
              <p className="text-white/60 text-base mb-8">
                {certificate?.description?.trim() ||
                  "When certificate issuance is enabled and the completion requirements are met, the credential receives a unique ID that can be validated on this site."}
              </p>
              {(certificate?.highlights?.length ?? 0) > 0 && (
                <ul className="mx-auto max-w-md space-y-3 text-left">
                  {certificate!.highlights!.map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-white/70">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

        </div>
      </div>

      {/* ─── Bottom CTA ───────────────────────────────────── */}
      <section className="py-16 bg-[#07080c] border-t border-white/10 text-center text-white">
        <div className="container mx-auto px-6 max-w-2xl">
          <h2 className="text-2xl md:text-3xl font-semibold text-white mb-3">
            {isProfessional ? "Considering this programme?" : "Ready to enrol?"}
          </h2>
          <p className="text-white/60 mb-8">
            {isProfessional
              ? "An admissions counsellor can walk you through curriculum, eligibility and outcomes."
              : "Enrol and begin the coursework at your own pace."}
          </p>
          {enrolled ? (
            <Button asChild size="lg" className="gap-2 bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl">
              <Link to="/lms/programs">Open My Programs <ArrowRight className="w-4 h-4" /></Link>
            </Button>
          ) : canPurchase ? (
            <Button size="lg" className="gap-2 bg-[#ff6545] hover:bg-[#ed5638] text-white rounded-xl shadow-[0_8px_25px_rgba(255,101,69,0.25)]" onClick={() => openPurchase()}>
              <GraduationCap className="w-4 h-4" /> Buy program
            </Button>
          ) : (
            <Button size="lg" variant="outline" className="gap-2 border-white/15 bg-white/5 text-white hover:bg-white/10 rounded-xl" onClick={() => setEnquiryOpen(true)}>
              Contact admissions
            </Button>
          )}
        </div>
      </section>

      {/* Sticky CTA */}
      <StickyCTA
        onEnroll={() => canPurchase ? openPurchase(freePlan) : setEnquiryOpen(true)}
        enrolled={enrolled}
      />

      <ProgramPurchaseDialog
        open={(purchaseOpen || openPurchaseFromUrl) && (!enrolled || wantsUpgrade)}
        onOpenChange={(open) => {
          setPurchaseOpen(open);
          if (!open) setUrlPurchaseClosed(true);
        }}
        program={{
          slug: course.slug,
          title: course.title,
          startingPrice: course.starting_price,
        }}
        plan={purchasePlan}
        onPurchased={() => navigate("/lms/programs")}
      />

      {/* Program Enquiry Dialog */}
      <ProgramEnquiryDialog open={enquiryOpen} onClose={() => setEnquiryOpen(false)} preselectedCourse={course.title} />
    </Layout>
  );
};

export default CourseDetail;
