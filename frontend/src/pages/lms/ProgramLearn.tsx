import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Layers3,
  PlayCircle,
  Video,
} from "lucide-react";
import { useProgramLearn } from "@/hooks/useProgramPurchases";
import type { DBLesson, DBModule } from "@/hooks/useCourses";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function getYoutubeId(url: string) {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match?.[1] ?? null;
}

function isDirectVideo(url: string) {
  return /\.(mp4|webm|ogg)(\?|$)/i.test(url) || url.includes("blob:");
}

function progressKey(programId: string) {
  return `skylent_program_progress_${programId}`;
}

function loadCompleted(programId: string): Set<string> {
  try {
    const raw = localStorage.getItem(progressKey(programId));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveCompleted(programId: string, ids: Set<string>) {
  localStorage.setItem(progressKey(programId), JSON.stringify([...ids]));
}

type FlatLesson = {
  key: string;
  module: DBModule;
  lesson: DBLesson;
  moduleIndex: number;
  lessonIndex: number;
};

export default function ProgramLearn() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { data, isLoading, isError, error } = useProgramLearn(slug);
  const program = data?.program;
  const enrollment = data?.enrollment;

  const flatLessons = useMemo<FlatLesson[]>(() => {
    if (!program) return [];
    const rows: FlatLesson[] = [];
    program.modules.forEach((mod, moduleIndex) => {
      mod.lessons.forEach((lesson, lessonIndex) => {
        rows.push({
          key: lesson.id || `${mod.id}-${lessonIndex}`,
          module: mod,
          lesson,
          moduleIndex,
          lessonIndex,
        });
      });
    });
    return rows;
  }, [program]);

  const [selectedKey, setSelectedKey] = useState("");
  const [completed, setCompleted] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!program?.id) return;
    setCompleted(loadCompleted(program.id));
  }, [program?.id]);

  useEffect(() => {
    if (!flatLessons.length) return;
    if (selectedKey && flatLessons.some((row) => row.key === selectedKey)) return;
    // Prefer first incomplete lesson
    const next =
      flatLessons.find((row) => !completed.has(row.key)) || flatLessons[0];
    setSelectedKey(next.key);
  }, [flatLessons, selectedKey, completed]);

  const selected = flatLessons.find((row) => row.key === selectedKey) || flatLessons[0];
  const completedCount = flatLessons.filter((row) => completed.has(row.key)).length;
  const progressPct =
    flatLessons.length === 0
      ? 0
      : Math.round((completedCount / flatLessons.length) * 100);

  const markComplete = (key: string) => {
    if (!program?.id) return;
    setCompleted((prev) => {
      const next = new Set(prev);
      next.add(key);
      saveCompleted(program.id, next);
      return next;
    });
  };

  const goNext = () => {
    if (!selected) return;
    markComplete(selected.key);
    const idx = flatLessons.findIndex((row) => row.key === selected.key);
    const next = flatLessons[idx + 1];
    if (next) setSelectedKey(next.key);
  };

  if (isLoading) {
    return (
      <div className="space-y-4 p-4 sm:p-6 md:p-8">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Skeleton className="h-[70vh] rounded-2xl" />
          <Skeleton className="h-[70vh] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !program) {
    const message =
      (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message || "Program not found or you do not have access.";
    return (
      <div className="space-y-4 p-4 sm:p-6 md:p-8">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to="/lms/programs">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to My Programs
          </Link>
        </Button>
        <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-4 text-sm font-medium text-foreground">{message}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Purchase this program from My Programs to unlock modules and lessons.
          </p>
          <Button asChild className="mt-6 bg-[#ff6545] text-white hover:bg-[#ed5638]">
            <Link to="/lms/programs">Go to My Programs</Link>
          </Button>
        </div>
      </div>
    );
  }

  const videoUrl = selected?.lesson.video_url?.trim() || "";
  const ytId = videoUrl ? getYoutubeId(videoUrl) : null;
  const directVideo = videoUrl && !ytId && isDirectVideo(videoUrl);
  const embedOther = videoUrl && !ytId && !directVideo;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col bg-background lg:flex-row">
      {/* Curriculum sidebar */}
      <aside className="flex w-full flex-col border-b border-border bg-muted/25 lg:w-[320px] lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="space-y-3 border-b border-border p-4">
          <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2 text-muted-foreground">
            <Link to="/lms/programs">
              <ArrowLeft className="mr-1.5 h-4 w-4" /> My Programs
            </Link>
          </Button>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff6545]">
              Learning
            </p>
            <h1 className="mt-1 text-lg font-bold leading-snug text-foreground">
              {program.title}
            </h1>
            {enrollment?.planName ? (
              <p className="mt-1 text-xs text-muted-foreground">{enrollment.planName}</p>
            ) : null}
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
              <span>Progress</span>
              <span className="font-medium tabular-nums text-foreground">{progressPct}%</span>
            </div>
            <Progress value={progressPct} className="h-1.5" />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {completedCount} of {flatLessons.length} lessons complete
            </p>
          </div>
        </div>

        <ScrollArea className="flex-1 max-h-[40vh] lg:max-h-none">
          <div className="space-y-4 p-3 pb-6">
            {program.modules.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Curriculum is being prepared. Check back soon.
              </p>
            ) : (
              program.modules.map((mod, moduleIndex) => (
                <div key={mod.id}>
                  <div className="mb-1.5 flex items-center gap-2 px-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#ff6545]/10 text-[11px] font-bold text-[#ff6545]">
                      {moduleIndex + 1}
                    </span>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Module
                    </p>
                  </div>
                  <p className="mb-2 px-2 text-sm font-semibold leading-snug text-foreground">
                    {mod.title}
                  </p>
                  <ul className="space-y-0.5">
                    {mod.lessons.map((lesson, lessonIndex) => {
                      const key = lesson.id || `${mod.id}-${lessonIndex}`;
                      const active = key === selected?.key;
                      const done = completed.has(key);
                      const hasVideo = Boolean(lesson.video_url?.trim());
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => setSelectedKey(key)}
                            className={cn(
                              "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition",
                              active
                                ? "bg-[#ff6545]/12 text-foreground ring-1 ring-[#ff6545]/25"
                                : "hover:bg-muted/80 text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <span className="mt-0.5 shrink-0">
                              {done ? (
                                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              ) : hasVideo ? (
                                <PlayCircle
                                  className={cn(
                                    "h-4 w-4",
                                    active ? "text-[#ff6545]" : "text-muted-foreground"
                                  )}
                                />
                              ) : (
                                <Circle className="h-4 w-4 text-muted-foreground/50" />
                              )}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-medium leading-snug">
                                {lesson.title}
                              </span>
                              {lesson.video_url ? (
                                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                  <Video className="h-3 w-3" /> Video lesson
                                </span>
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {mod.lessons.length === 0 ? (
                      <li className="px-2.5 py-2 text-xs text-muted-foreground">
                        No lessons in this module yet
                      </li>
                    ) : null}
                  </ul>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </aside>

      {/* Player / content */}
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="border-b border-border px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-[#ff6545]/25 text-[#ff6545]">
                  Module {(selected?.moduleIndex ?? 0) + 1}
                </Badge>
                {selected && completed.has(selected.key) ? (
                  <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400">
                    Completed
                  </Badge>
                ) : null}
              </div>
              <h2 className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {selected?.lesson.title || "Select a lesson"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selected?.module.title}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {selected && !completed.has(selected.key) ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markComplete(selected.key)}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark complete
                </Button>
              ) : null}
              {selected && flatLessons.findIndex((r) => r.key === selected.key) < flatLessons.length - 1 ? (
                <Button
                  size="sm"
                  onClick={goNext}
                  className="gap-1.5 bg-[#ff6545] text-white hover:bg-[#ed5638]"
                >
                  Next lesson
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-5 p-4 sm:p-6">
          {/* Video stage */}
          <div className="overflow-hidden rounded-2xl border border-border bg-black shadow-lg">
            <div className="relative aspect-video w-full bg-[#0a0b10]">
              {!selected ? (
                <div className="flex h-full items-center justify-center text-sm text-white/50">
                  Choose a lesson from the sidebar
                </div>
              ) : ytId ? (
                <iframe
                  key={ytId + selected.key}
                  title={selected.lesson.title}
                  src={`https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`}
                  className="absolute inset-0 h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : directVideo ? (
                <video
                  key={selected.key}
                  src={videoUrl}
                  controls
                  className="absolute inset-0 h-full w-full"
                  onEnded={() => markComplete(selected.key)}
                />
              ) : embedOther && videoUrl ? (
                <iframe
                  key={selected.key}
                  title={selected.lesson.title}
                  src={videoUrl}
                  className="absolute inset-0 h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10">
                    <FileText className="h-7 w-7 text-white/40" />
                  </div>
                  <p className="text-sm font-medium text-white/80">Reading lesson</p>
                  <p className="max-w-sm text-xs text-white/45">
                    No video is attached to this lesson. Read the notes and resources below.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Lesson body */}
          <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpen className="h-4 w-4 text-[#ff6545]" />
                Lesson notes
              </h3>
              {selected?.lesson.content ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {selected.lesson.content}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No written notes for this lesson yet. Watch the video and use any linked resources.
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-foreground">Resources</h3>
              {selected?.lesson.ppt_url ? (
                <Button asChild variant="outline" className="w-full justify-start gap-2">
                  <a href={selected.lesson.ppt_url} target="_blank" rel="noreferrer">
                    <Download className="h-4 w-4" />
                    Open resource
                    <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-50" />
                  </a>
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">No extra files for this lesson.</p>
              )}

              <div className="space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <Layers3 className="h-3.5 w-3.5 text-[#ff6545]" />
                  {program.modules.length} modules
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#ff6545]" />
                  {program.duration || "Self-paced"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
