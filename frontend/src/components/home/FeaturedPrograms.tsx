import { Link } from "react-router";
import { ArrowRight, Clock, Layers, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCourses } from "@/hooks/useCourses";
import { getCoursePriceLabel, getPublicCourses } from "@/lib/publicCourses";
import { getIcon } from "@/lib/icons";

const coverStyles = [
  "from-[#241013] via-[#1c0c10] to-[#0e0608]",
  "from-[#2b1612] via-[#20100d] to-[#120807]",
  "from-[#1a111a] via-[#140b14] to-[#0a050a]",
  "from-[#211417] via-[#180d10] to-[#0c0507]",
  "from-[#261510] via-[#1c0d0a] to-[#0e0604]",
  "from-[#1c1218] via-[#140b11] to-[#0a0508]",
];

export default function FeaturedPrograms() {
  const { data: courses, isLoading, error } = useCourses();
  const featured = getPublicCourses(courses).slice(0, 6);

  return (
    <section className="programs-crystal relative overflow-hidden border-y border-white/[0.08] py-16 text-white md:py-20 bg-[#050609]">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-[#ff6545]/[0.08] blur-3xl" />
        <div className="absolute -right-32 -top-40 h-[30rem] w-[30rem] rounded-full bg-[#ff8068]/[0.08] blur-3xl" />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#ff826b]">Featured learning paths</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.035em] text-white md:text-4xl">
              Build from the basics to practical work.
            </h2>
            <p className="mt-3 text-base leading-7 text-white/58">
              Compare the curriculum, learning activities and available plans before you enrol or enquire.
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            className="w-fit gap-2 border-white/12 bg-white/[0.055] text-white backdrop-blur-xl hover:border-white/22 hover:bg-white/[0.10] hover:text-white"
          >
            <Link to="/programs">
              View all programs <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        {isLoading ? (
          <div className="relative grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="crystal-program-card space-y-4 rounded-2xl p-5">
                <Skeleton className="h-40 w-full rounded-xl bg-white/[0.07]" />
                <Skeleton className="h-5 w-3/4 bg-white/[0.07]" />
                <Skeleton className="h-4 w-full bg-white/[0.07]" />
                <Skeleton className="h-9 w-full rounded-md bg-white/[0.07]" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="crystal-program-card relative rounded-2xl p-10 text-center">
            <p className="font-medium text-[#ff826b]">Could not load programs</p>
            <p className="mt-1 text-sm text-white/55">Please refresh the page and try again.</p>
          </div>
        ) : featured.length === 0 ? (
          <div className="crystal-program-card relative rounded-2xl p-12 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-white/35" />
            <p className="text-white/58">No published programs are available yet.</p>
          </div>
        ) : (
          <div className="relative grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {featured.map((course, index) => {
              const moduleCount = course.modules?.length ?? 0;
              const priceLabel = getCoursePriceLabel(course);
              const CourseIcon = getIcon(course.icon || "BookOpen");

              return (
                <article
                  key={course.id}
                  className="crystal-program-card group flex h-full flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1"
                >
                  <div
                    className={`relative h-44 overflow-hidden bg-gradient-to-br ${coverStyles[index % coverStyles.length]} p-5`}
                  >
                    {course.thumbnail_url && (
                      <>
                        <img src={course.thumbnail_url} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20" />
                      </>
                    )}
                    <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/10 bg-white/[0.035]" />
                    <div className="absolute -bottom-16 right-8 h-36 w-36 rounded-full border border-white/8" />
                    <div className="relative flex h-full flex-col justify-between">
                      <div className="flex items-start justify-between">
                        <span className="rounded-md border border-white/12 bg-black/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/74">
                          Program
                        </span>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.08]">
                          <CourseIcon className="h-5 w-5 text-white/86" />
                        </span>
                      </div>
                      <h3 className="max-w-[92%] text-xl font-semibold leading-tight text-white">{course.title}</h3>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col bg-black/[0.10] p-5">
                    <p className="line-clamp-3 text-sm leading-6 text-white/58">
                      {course.short_desc || "Review the published curriculum and enrolment information."}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.08] pt-4 text-xs text-white/50">
                      {course.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" /> {course.duration}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" /> {moduleCount} {moduleCount === 1 ? "module" : "modules"}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-white">{priceLabel}</p>
                      <Link
                        to={`/courses/${course.slug}`}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#ff826b] transition hover:text-white"
                      >
                        View program <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
