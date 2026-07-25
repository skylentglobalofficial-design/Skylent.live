import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Filter,
  Layers3,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Layout from "@/components/Layout";
import AuroraBackdrop from "@/components/AuroraBackdrop";
import CTASection from "@/components/CTASection";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCourses, type DBCourse } from "@/hooks/useCourses";
import { getCoursePriceLabel, getPublicCourses } from "@/lib/publicCourses";
import { getIcon } from "@/lib/icons";

type Sort = "relevance" | "title" | "duration";

const sortLabels: Record<Sort, string> = {
  relevance: "Recommended",
  title: "Title A–Z",
  duration: "Shortest duration",
};

const coverStyles = [
  "from-[#241013] via-[#1c0c10] to-[#0e0608]",
  "from-[#2b1612] via-[#20100d] to-[#120807]",
  "from-[#1a111a] via-[#140b14] to-[#0a050a]",
  "from-[#211417] via-[#180d10] to-[#0c0507]",
];

function parseWeeks(duration: string | null | undefined): number {
  if (!duration) return 0;
  const match = duration.match(/(\d+)\s*(?:-|to)?\s*(\d+)?\s*(week|month|day)/i);
  if (!match) return 0;
  const amount = parseInt(match[2] ?? match[1], 10);
  const unit = match[3].toLowerCase();
  if (unit.startsWith("month")) return amount * 4;
  if (unit.startsWith("day")) return Math.max(1, Math.round(amount / 7));
  return amount;
}

function CourseCard({ course, index }: { course: DBCourse; index: number }) {
  const moduleCount = course.modules?.length ?? 0;
  const CourseIcon = getIcon(course.icon || "BookOpen");

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.025, 0.18), duration: 0.3 }}
      className="crystal-program-card group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0c0d12] transition-all duration-300 hover:-translate-y-1 hover:border-[#ff6545]/40 hover:shadow-[0_15px_45px_rgba(255,101,69,0.15)]"
    >
      <div className={`relative h-48 overflow-hidden bg-gradient-to-br ${coverStyles[index % coverStyles.length]} p-5`}>
        {course.thumbnail_url && (
          <>
            <img src={course.thumbnail_url} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20" />
          </>
        )}
        <div className="absolute -right-12 -top-16 h-52 w-52 rounded-full border border-white/10 bg-white/[0.035]" />
        <div className="absolute -bottom-20 right-12 h-44 w-44 rounded-full border border-white/8" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <span className="rounded-md border border-white/12 bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#ff9b86] backdrop-blur-md">
              {course.category === "professional" ? "Professional program" : "Certification course"}
            </span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-white/[0.08] backdrop-blur-md">
              <CourseIcon className="h-5 w-5 text-white" />
            </span>
          </div>
          <h2 className="max-w-[92%] text-xl font-semibold leading-tight text-white">{course.title}</h2>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-3 text-sm leading-6 text-white/58">
          {course.short_desc || "Review the published curriculum and enrolment information."}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-white/10 py-4 text-xs text-white/52">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">Duration</p>
            <p className="mt-1 flex items-center gap-1.5 font-medium text-white/82">
              <Clock className="h-3.5 w-3.5 text-[#ff8068]" /> {course.duration || "See details"}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">Curriculum</p>
            <p className="mt-1 flex items-center gap-1.5 font-medium text-white/82">
              <Layers3 className="h-3.5 w-3.5 text-[#ff8068]" /> {moduleCount} {moduleCount === 1 ? "module" : "modules"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">Fee</p>
            <p className="mt-0.5 text-sm font-semibold text-white">{getCoursePriceLabel(course)}</p>
          </div>
          <Button asChild size="sm" className="gap-1.5 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white hover:shadow-[0_8px_25px_rgba(255,101,69,0.3)] transition-all cursor-pointer">
            <Link to={`/courses/${course.slug}`}>
              View program <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </motion.article>
  );
}

function CheckboxItem({
  id,
  label,
  count,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  count?: number;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      onClick={() => onChange(!checked)}
      className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 cursor-pointer select-none ${
        checked
          ? "bg-[#ff6545]/15 text-white border border-[#ff6545]/35 shadow-sm"
          : "text-white/60 hover:bg-white/[0.05] hover:text-white border border-transparent"
      }`}
    >
      <div className="flex items-center gap-2.5">
        <div
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-all ${
            checked
              ? "border-[#ff6545] bg-[#ff6545] text-white"
              : "border-white/20 bg-black/30"
          }`}
        >
          {checked && <Check className="h-3 w-3 stroke-[3]" />}
        </div>
        <span>{label}</span>
      </div>
      {typeof count === "number" && (
        <span className={`text-[10px] font-mono rounded-full px-2 py-0.5 ${checked ? "bg-[#ff6545]/25 text-[#ff9b86]" : "bg-white/5 text-white/40"}`}>
          {count}
        </span>
      )}
    </label>
  );
}

const Programs = () => {
  const { data: courses, isLoading, error } = useCourses();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");

  // Multi-select states
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cat = searchParams.get("category");
    return cat ? [cat] : [];
  });

  const [selectedDurations, setSelectedDurations] = useState<string[]>(() => {
    const dur = searchParams.get("duration");
    return dur ? [dur] : [];
  });

  const [selectedPricings, setSelectedPricings] = useState<string[]>(() => {
    const pr = searchParams.get("pricing");
    return pr ? [pr] : [];
  });

  const [sort, setSort] = useState<Sort>((searchParams.get("sort") as Sort) || "relevance");

  useEffect(() => {
    const urlQuery = searchParams.get("q") ?? "";
    if (urlQuery !== query) setQuery(urlQuery);
  }, [searchParams]);

  const allPublicCourses = useMemo(() => getPublicCourses(courses), [courses]);

  // Counts calculation
  const counts = useMemo(() => {
    const catCounts = { skill: 0, professional: 0 };
    const durCounts = { short: 0, medium: 0, long: 0 };
    const prCounts = { free: 0, paid: 0 };

    allPublicCourses.forEach((course) => {
      if (course.category === "skill") catCounts.skill++;
      if (course.category === "professional") catCounts.professional++;

      const weeks = parseWeeks(course.duration);
      if (weeks > 0 && weeks < 6) durCounts.short++;
      else if (weeks >= 6 && weeks <= 12) durCounts.medium++;
      else if (weeks > 12) durCounts.long++;

      if (course.starting_price === 0) prCounts.free++;
      else if (typeof course.starting_price === "number" && course.starting_price > 0) prCounts.paid++;
    });

    return { catCounts, durCounts, prCounts };
  }, [allPublicCourses]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleDuration = (dur: string) => {
    setSelectedDurations((prev) =>
      prev.includes(dur) ? prev.filter((d) => d !== dur) : [...prev, dur]
    );
  };

  const togglePricing = (pr: string) => {
    setSelectedPricings((prev) =>
      prev.includes(pr) ? prev.filter((p) => p !== pr) : [...prev, pr]
    );
  };

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const result = allPublicCourses.filter((course) => {
      // Query search
      if (normalizedQuery) {
        const searchable = [
          course.title,
          course.short_desc ?? "",
          course.category ?? "",
          ...(course.skills ?? []),
        ]
          .join(" ")
          .toLowerCase();
        if (!searchable.includes(normalizedQuery)) return false;
      }

      // Multi-category
      if (selectedCategories.length > 0 && !selectedCategories.includes(course.category)) {
        return false;
      }

      // Multi-duration
      if (selectedDurations.length > 0) {
        const weeks = parseWeeks(course.duration);
        const matchesShort = selectedDurations.includes("short") && weeks > 0 && weeks < 6;
        const matchesMedium = selectedDurations.includes("medium") && weeks >= 6 && weeks <= 12;
        const matchesLong = selectedDurations.includes("long") && weeks > 12;
        if (!matchesShort && !matchesMedium && !matchesLong) return false;
      }

      // Multi-pricing
      if (selectedPricings.length > 0) {
        const isFree = course.starting_price === 0;
        const isPaid = typeof course.starting_price === "number" && course.starting_price > 0;
        const matchesFree = selectedPricings.includes("free") && isFree;
        const matchesPaid = selectedPricings.includes("paid") && isPaid;
        if (!matchesFree && !matchesPaid) return false;
      }

      return true;
    });

    if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "duration") {
      result.sort((a, b) => {
        const aWeeks = parseWeeks(a.duration);
        const bWeeks = parseWeeks(b.duration);
        if (aWeeks === 0) return 1;
        if (bWeeks === 0) return -1;
        return aWeeks - bWeeks;
      });
    }
    return result;
  }, [allPublicCourses, query, selectedCategories, selectedDurations, selectedPricings, sort]);

  const activeChips: { label: string; clear: () => void }[] = [];
  if (query) activeChips.push({ label: `Search: "${query}"`, clear: () => setQuery("") });

  selectedCategories.forEach((c) =>
    activeChips.push({
      label: c === "professional" ? "Professional" : "Certification",
      clear: () => toggleCategory(c),
    })
  );

  selectedDurations.forEach((d) =>
    activeChips.push({
      label: d === "short" ? "< 6 wks" : d === "medium" ? "6–12 wks" : "> 12 wks",
      clear: () => toggleDuration(d),
    })
  );

  selectedPricings.forEach((p) =>
    activeChips.push({
      label: p === "free" ? "Free" : "Paid",
      clear: () => togglePricing(p),
    })
  );

  const clearAll = () => {
    setQuery("");
    setSelectedCategories([]);
    setSelectedDurations([]);
    setSelectedPricings([]);
    setSort("relevance");
    setSearchParams({});
  };

  const renderFilterPanel = () => (
    <div className="space-y-4">
      <fieldset className="rounded-xl border border-white/10 bg-black/25 p-3.5">
        <legend className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff8068]">
          Program type
        </legend>
        <div className="space-y-1">
          <CheckboxItem
            id="cat-skill"
            label="Certification courses"
            count={counts.catCounts.skill}
            checked={selectedCategories.includes("skill")}
            onChange={() => toggleCategory("skill")}
          />
          <CheckboxItem
            id="cat-pro"
            label="Professional programs"
            count={counts.catCounts.professional}
            checked={selectedCategories.includes("professional")}
            onChange={() => toggleCategory("professional")}
          />
        </div>
      </fieldset>

      <fieldset className="rounded-xl border border-white/10 bg-black/25 p-3.5">
        <legend className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff8068]">
          Duration
        </legend>
        <div className="space-y-1">
          <CheckboxItem
            id="dur-short"
            label="Under 6 weeks"
            count={counts.durCounts.short}
            checked={selectedDurations.includes("short")}
            onChange={() => toggleDuration("short")}
          />
          <CheckboxItem
            id="dur-medium"
            label="6 to 12 weeks"
            count={counts.durCounts.medium}
            checked={selectedDurations.includes("medium")}
            onChange={() => toggleDuration("medium")}
          />
          <CheckboxItem
            id="dur-long"
            label="More than 12 weeks"
            count={counts.durCounts.long}
            checked={selectedDurations.includes("long")}
            onChange={() => toggleDuration("long")}
          />
        </div>
      </fieldset>

      <fieldset className="rounded-xl border border-white/10 bg-black/25 p-3.5">
        <legend className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.15em] text-[#ff8068]">
          Pricing
        </legend>
        <div className="space-y-1">
          <CheckboxItem
            id="pr-free"
            label="Free"
            count={counts.prCounts.free}
            checked={selectedPricings.includes("free")}
            onChange={() => togglePricing("free")}
          />
          <CheckboxItem
            id="pr-paid"
            label="Paid"
            count={counts.prCounts.paid}
            checked={selectedPricings.includes("paid")}
            onChange={() => togglePricing("paid")}
          />
        </div>
      </fieldset>
    </div>
  );

  return (
    <Layout>
      <SEO
        title="Programs & Courses — Skylent Education"
        description="Browse structured programs and certifications. Filter by category, duration and pricing."
        path="/programs"
      />

      <section className="relative -mt-16 overflow-hidden border-b border-white/[0.07] bg-[#070910] pb-14 pt-28">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
          <div className="text-left">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ff8066]">Program catalogue</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.04em] text-white md:text-5xl">
              Find a program that fits your next step.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-white/56 md:text-base">
              Search published programs and compare their curriculum, duration and fee.
            </p>
          </div>
          <div>
            <label className="relative block">
              <span className="sr-only">Search programs</span>
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/38" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search by program, skill or topic"
                className="h-14 w-full rounded-xl border border-white/12 bg-[#111521]/88 pl-11 pr-4 text-sm text-white shadow-[0_18px_50px_rgba(0,0,0,0.22)] outline-none placeholder:text-white/34 focus:border-[#ff6b4a]/60 focus:ring-2 focus:ring-[#ff6b4a]/15"
              />
            </label>
          </div>
        </div>
      </section>

      <section className="programs-crystal relative overflow-hidden border-b border-white/[0.07] py-10 md:py-14">
        <AuroraBackdrop compact showGrid={false} className="opacity-55" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-col gap-7 lg:flex-row">
            {/* Desktop Filters Sidebar */}
            <aside className="hidden w-64 shrink-0 lg:block">
              <div className="sticky top-24 rounded-2xl border border-white/10 bg-[#0c0d12]/90 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-300 hover:border-white/20">
                <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="h-4 w-4 text-[#ff8068]" />
                    <h2 className="text-sm font-semibold text-white">Filter programs</h2>
                  </div>
                  {activeChips.length > 0 && (
                    <button
                      onClick={clearAll}
                      className="text-xs font-medium text-[#ff9b86] transition hover:text-white hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                {renderFilterPanel()}
              </div>
            </aside>

            {/* Main Content Area */}
            <div className="min-w-0 flex-1">
              <div className="mb-5 flex items-center justify-between gap-3">
                <p className="text-sm text-white/52">
                  {isLoading ? "Loading programs..." : `${filtered.length} program${filtered.length === 1 ? "" : "s"} found`}
                </p>

                <div className="flex items-center gap-2">
                  {/* Custom Dark Theme Sort Dropdown Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-10 border border-white/15 bg-[#0e1017] px-3.5 text-xs text-white shadow-md hover:bg-white/[0.08] hover:border-[#ff6545]/50 gap-2 cursor-pointer"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5 text-[#ff8068]" />
                        <span>{sortLabels[sort]}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-white/50" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 border border-white/15 bg-[#0f1118] text-white p-1 shadow-2xl backdrop-blur-2xl">
                      <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
                        <DropdownMenuRadioItem value="relevance" className="cursor-pointer text-xs focus:bg-[#ff6545]/20 focus:text-white">
                          Recommended
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="title" className="cursor-pointer text-xs focus:bg-[#ff6545]/20 focus:text-white">
                          Title A–Z
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="duration" className="cursor-pointer text-xs focus:bg-[#ff6545]/20 focus:text-white">
                          Shortest duration
                        </DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Mobile Filters Sheet */}
                  <div className="lg:hidden">
                    <Sheet>
                      <SheetTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 border-white/12 bg-white/[0.06] text-white hover:bg-white/[0.10]"
                        >
                          <Filter className="h-4 w-4 text-[#ff8068]" /> Filters
                          {activeChips.length > 0 && (
                            <span className="ml-1 rounded-full bg-[#ff6545] px-1.5 py-0.5 text-[10px] text-white">
                              {activeChips.length}
                            </span>
                          )}
                        </Button>
                      </SheetTrigger>
                      <SheetContent side="right" className="crystal-filter w-[88vw] overflow-y-auto border-white/10 bg-[#0e1118] text-white sm:w-96">
                        <SheetHeader>
                          <SheetTitle className="text-white">Filter programs</SheetTitle>
                        </SheetHeader>
                        <div className="mt-6">
                          {renderFilterPanel()}
                          {activeChips.length > 0 && (
                            <Button
                              variant="outline"
                              className="mt-6 w-full border-white/12 bg-white/[0.04] text-white"
                              onClick={clearAll}
                            >
                              Clear all filters
                            </Button>
                          )}
                        </div>
                      </SheetContent>
                    </Sheet>
                  </div>
                </div>
              </div>

              {/* Active Filter Chips */}
              {activeChips.length > 0 && (
                <div className="mb-5 flex flex-wrap gap-2">
                  {activeChips.map((chip, idx) => (
                    <button
                      key={idx}
                      onClick={chip.clear}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#ff6545]/40 bg-[#ff6545]/15 px-3 py-1 text-xs font-medium text-[#ff9b86] transition hover:bg-[#ff6545]/25 cursor-pointer"
                    >
                      {chip.label} <X className="h-3.5 w-3.5" />
                    </button>
                  ))}
                  <button
                    onClick={clearAll}
                    className="text-xs font-medium text-white/50 hover:text-white px-2 py-1 transition cursor-pointer underline"
                  >
                    Clear all
                  </button>
                </div>
              )}

              {/* Program Grid or States */}
              {isLoading ? (
                <div className="grid gap-5 md:grid-cols-2">
                  {[0, 1, 2, 3, 4, 5].map((index) => (
                    <div key={index} className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.045] p-5">
                      <Skeleton className="h-44 w-full rounded-xl bg-white/[0.08]" />
                      <Skeleton className="h-5 w-3/4 bg-white/[0.08]" />
                      <Skeleton className="h-4 w-full bg-white/[0.08]" />
                      <Skeleton className="h-9 w-full rounded-lg bg-white/[0.08]" />
                    </div>
                  ))}
                </div>
              ) : error ? (
                <div className="rounded-2xl border border-red-400/25 bg-red-500/[0.06] p-10 text-center">
                  <p className="font-medium text-red-300">Could not load programs</p>
                  <p className="mt-1 text-sm text-white/50">Please refresh the page and try again.</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-12 text-center backdrop-blur-xl">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white/[0.07]">
                    <Search className="h-6 w-6 text-white/40" />
                  </div>
                  <h3 className="font-semibold text-white">No matching programs</h3>
                  <p className="mb-4 mt-1 text-sm text-white/50">Try selecting different filter options or clearing filters.</p>
                  <Button variant="outline" className="border-white/12 bg-white/[0.05] text-white" onClick={clearAll}>
                    Clear all filters
                  </Button>
                </div>
              ) : (
                <div className="grid gap-5 md:grid-cols-2">
                  {filtered.map((course, index) => (
                    <CourseCard key={course.id} course={course} index={index} />
                  ))}
                </div>
              )}

              {!isLoading && !error && filtered.length > 0 && (
                <div className="mt-8 flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.045] p-4 text-sm text-white/52 backdrop-blur-xl">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8068]" />
                  <p>Open any program to review its published curriculum and enrolment details.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <CTASection />
    </Layout>
  );
};

export default Programs;
