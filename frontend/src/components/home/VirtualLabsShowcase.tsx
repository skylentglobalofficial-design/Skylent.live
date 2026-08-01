import { Link } from "react-router";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Code2,
  ExternalLink,
  FlaskConical,
  Play,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCourses } from "@/hooks/useCourses";
import { getPublicCourses } from "@/lib/publicCourses";
import { resolveSavedLabs } from "@/lib/labs";

export default function VirtualLabsShowcase() {
  const { data: courses = [] } = useCourses();
  const labs = getPublicCourses(courses)
    .flatMap((course) =>
      resolveSavedLabs(course, course.labs)
        .filter((lab) => lab.status === "published")
        .map((lab) => ({ lab, course })),
    )
    .slice(0, 3);

  return (
    <section className="relative overflow-hidden bg-[#050609] py-20 md:py-28">
      <div className="absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_65%_48%,rgba(255,91,61,0.11),transparent_55%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-14 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-20">
        <div className="sk-surface overflow-hidden rounded-[28px]">
          <div className="flex items-center justify-between border-b border-white/8 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <FlaskConical className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">Virtual Lab workspace</p>
                <p className="text-[11px] text-white/38">Course-scoped practical activity</p>
              </div>
            </div>
            <span className="hidden rounded-full border border-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.14em] text-white/38 sm:block">
              Access controlled
            </span>
          </div>

          <div className="grid min-h-[370px] md:grid-cols-[190px_1fr]">
            <aside className="hidden border-r border-white/8 bg-black/18 p-4 md:block">
              {["Overview", "Instructions", "Starter material", "Completion"].map((item, index) => (
                <div
                  key={item}
                  className={`mb-1.5 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs ${
                    index === 1 ? "bg-primary/12 text-primary" : "text-white/42"
                  }`}
                >
                  {index === 0 && <Play className="h-3.5 w-3.5" />}
                  {index === 1 && <FlaskConical className="h-3.5 w-3.5" />}
                  {index === 2 && <Code2 className="h-3.5 w-3.5" />}
                  {index === 3 && <CheckCircle2 className="h-3.5 w-3.5" />}
                  {item}
                </div>
              ))}
            </aside>

            <div className="p-5 sm:p-7">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-primary">
                Guided practice
              </p>
              <h3 className="mt-2 text-xl font-semibold text-white">
                {labs[0]?.lab.title || "A focused space for course practice"}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/48">
                {labs[0]?.lab.description ||
                  "Instructors publish instructions, starter material and an external workspace only when the activity is ready."}
              </p>

              <div className="mt-6 rounded-xl border border-white/9 bg-[#090a0d] p-4 font-mono text-xs leading-6 text-white/48">
                <span className="text-primary">01</span> Read the published brief
                <br />
                <span className="text-primary">02</span> Open the configured workspace
                <br />
                <span className="text-primary">03</span> Complete the practical task
                <br />
                <span className="text-primary">04</span> Save attempt status
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-white/38">
                {labs[0]?.lab.estimatedMinutes && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="h-3.5 w-3.5" />
                    {labs[0].lab.estimatedMinutes} min
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Guided or external workspace
                </span>
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="sk-kicker">Virtual labs</p>
          <h2 className="mt-5 text-3xl font-semibold tracking-[-0.035em] text-white md:text-5xl">
            Open practical work from the course you are studying.
          </h2>
          <p className="mt-6 text-base leading-7 text-white/56">
            Each published lab can include instructions, starter material and a configured workspace.
            Learner access follows course enrolment.
          </p>

          {labs.length > 0 && (
            <div className="mt-8 space-y-2">
              {labs.map(({ lab, course }) => (
                <Link
                  key={lab.id}
                  to={`/courses/${course.slug}`}
                  className="group flex items-center justify-between gap-4 border-b border-white/8 py-3 text-sm text-white/62 transition-colors hover:text-white"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{lab.title}</span>
                    <span className="mt-1 block truncate text-xs text-white/30">{course.title}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
                </Link>
              ))}
            </div>
          )}

          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild>
              <Link to="/login">Open learning workspace</Link>
            </Button>
            <Button asChild variant="outline" className="border-white/12 bg-white/[0.025] text-white hover:bg-white/[0.07] hover:text-white">
              <Link to="/programs">Browse programs</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
