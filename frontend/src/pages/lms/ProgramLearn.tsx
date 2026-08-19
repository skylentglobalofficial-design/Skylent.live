import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import MuxPlayer from "@mux/mux-player-react";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Circle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Layers3,
  Lock,
  Loader2,
  PanelLeft,
  PanelLeftClose,
  PlayCircle,
  RotateCcw,
  Upload,
  Video,
} from "lucide-react";
import { useSidebar } from "@/components/ui/sidebar";
import { useProgramLearn, type ProgramAssignment } from "@/hooks/useProgramPurchases";
import type { DBLesson, DBModule } from "@/hooks/useCourses";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { parseMuxPlayback } from "@/lib/mux";
import { getYoutubeId, PROGRAM_MIN_WATCH_PCT } from "@/lib/youtube";
import { uploadStudentProgramAssignment } from "@/lib/uploads";

function isDirectVideo(url: string) {
  return (
    /\.(mp4|webm|ogg)(\?|$)/i.test(url) ||
    url.includes("/assets/stream?") ||
    url.includes("blob:")
  );
}

function resolveApiAssetUrl(url: string) {
  if (!url.startsWith("/api/")) return url;
  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api";
  return `${base.replace(/\/api\/?$/, "")}${url}`;
}

function withPlaybackToken(url: string, token?: string | null) {
  if (!url || !token) return url;
  if (/[?&]token=/.test(url)) return url;
  const joiner = url.includes("?") ? "&" : "?";
  return `${url}${joiner}token=${encodeURIComponent(token)}`;
}

function tokenFromAssetUrl(url?: string | null) {
  if (!url) return null;
  try {
    return new URL(url, "https://skylent.live").searchParams.get("token");
  } catch {
    return null;
  }
}

/** Stable lesson key — do not use floating DB lesson ids that can drift across fetches. */
function lessonKeyOf(programId: string, moduleIndex: number, lessonIndex: number) {
  return `${programId}:m${moduleIndex}:l${lessonIndex}`;
}

function progressStorageKey(programId: string) {
  return `skylent_program_progress_v2_${programId}`;
}

function loadCompleted(programId: string): string[] {
  try {
    const raw = localStorage.getItem(progressStorageKey(programId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.filter((k) => typeof k === "string") : [];
  } catch {
    return [];
  }
}

function saveCompleted(programId: string, keys: string[]) {
  localStorage.setItem(progressStorageKey(programId), JSON.stringify(keys));
}

type FlatLesson = {
  key: string;
  module: DBModule;
  lesson: DBLesson;
  moduleIndex: number;
  lessonIndex: number;
  locked: boolean;
};

function itemKindLabel(kind?: string) {
  if (kind === "quiz") return "Quiz";
  if (kind === "assignment") return "Assignment";
  return "Module";
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: string | HTMLElement,
        opts: Record<string, unknown>
      ) => {
        getDuration: () => number;
        getCurrentTime: () => number;
        getPlayerState?: () => number;
        destroy: () => void;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function QuizPanel({
  module,
  slug,
  onComplete,
}: {
  module: DBModule;
  slug: string;
  onComplete: () => void;
}) {
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean; passingScore: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const questions = module.questions || [];
  const passingScore = module.passing_score ?? 60;

  const submit = async () => {
    try {
      setSubmitting(true);
      const { data } = await api.post(`/programs/${encodeURIComponent(slug)}/quizzes/${module.id}/attempt`, {
        answers: questions.map((_, index) => answers[index] || ""),
      });
      setResult({
        score: Number(data?.score || 0),
        total: Number(data?.total || questions.length),
        passed: Boolean(data?.passed),
        passingScore: Number(data?.passingScore || passingScore),
      });
      if (data?.passed) onComplete();
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message || (error instanceof Error ? error.message : "Quiz submission failed"));
    } finally {
      setSubmitting(false);
    }
  };

  if (!questions.length) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-white/70">
        <ClipboardCheck className="h-10 w-10 text-[#ff6545]" />
        <p className="font-medium text-white">This quiz is being prepared.</p>
        <p className="max-w-md text-sm">The instructor has not added any MCQs yet.</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto bg-background p-5 text-foreground sm:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <div className="flex items-center gap-2 text-[#ff6545]">
            <ClipboardCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">MCQ quiz</span>
          </div>
          <h3 className="mt-2 text-2xl font-bold">{module.title}</h3>
          {module.instructions || module.description ? (
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {module.instructions || module.description}
            </p>
          ) : null}
          <p className="mt-2 text-xs text-muted-foreground">
            {questions.length} questions · Pass mark {passingScore}%
          </p>
        </div>

        {questions.map((question, index) => (
          <fieldset key={`${module.id}-${index}`} className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <legend className="px-1 text-sm font-semibold leading-relaxed">
              {index + 1}. {question.prompt}
            </legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {question.options.map((option) => {
                const selected = answers[index] === option;
                return (
                  <label
                    key={option}
                    className={cn(
                      "flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition",
                      selected ? "border-[#ff6545] bg-[#ff6545]/10" : "border-border hover:bg-muted/60"
                    )}
                  >
                    <input
                      type="radio"
                      name={`quiz-${module.id}-${index}`}
                      value={option}
                      checked={selected}
                      onChange={() => setAnswers((current) => ({ ...current, [index]: option }))}
                      className="mt-0.5 accent-[#ff6545]"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        {result ? (
          <div className={cn("rounded-2xl border p-4", result.passed ? "border-emerald-500/30 bg-emerald-500/10" : "border-amber-500/30 bg-amber-500/10")}>
            <p className="font-semibold">{result.passed ? "Quiz passed" : "Try again"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You scored {result.score}% ({result.total} questions). {result.passed ? "This quiz is complete." : `You need ${result.passingScore}% to complete it.`}
            </p>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => void submit()} disabled={submitting} className="gap-2 bg-[#ff6545] text-white hover:bg-[#ed5638]">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Submit quiz
          </Button>
          {result && !result.passed ? (
            <Button type="button" variant="outline" onClick={() => setResult(null)} className="gap-2">
              <RotateCcw className="h-4 w-4" /> Retry
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function AssignmentPanel({
  assignment,
  slug,
  onComplete,
}: {
  assignment: ProgramAssignment;
  slug: string;
  onComplete: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState(assignment.submissions[0]?.note || "");
  const [submission, setSubmission] = useState(assignment.submissions[0]);
  const [uploading, setUploading] = useState(false);

  const submit = async () => {
    if (!file) {
      toast.error("Choose your assignment file first");
      return;
    }
    try {
      setUploading(true);
      const storageKey = await uploadStudentProgramAssignment(slug, assignment.id, file);
      const { data } = await api.post(`/programs/${encodeURIComponent(slug)}/assignments/${assignment.id}/submissions`, {
        fileUrl: storageKey,
        note: note.trim() || undefined,
      });
      setSubmission(data);
      setFile(null);
      onComplete();
      toast.success("Assignment submitted");
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message || (error instanceof Error ? error.message : "Assignment submission failed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-background p-5 text-foreground sm:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <div className="flex items-center gap-2 text-[#ff6545]">
            <ClipboardCheck className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">Assignment</span>
          </div>
          <h3 className="mt-2 text-2xl font-bold">{assignment.title}</h3>
          {assignment.description ? <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{assignment.description}</p> : null}
          {assignment.instructions ? <p className="mt-4 whitespace-pre-wrap rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-muted-foreground">{assignment.instructions}</p> : null}
          {assignment.resourceUrl ? (
            <Button asChild variant="outline" className="mt-4 gap-2">
              <a href={assignment.resourceUrl} target="_blank" rel="noreferrer">
                <Download className="h-4 w-4" /> Download assignment brief
              </a>
            </Button>
          ) : null}
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#ff6545]/40 bg-[#ff6545]/5 px-4 text-center">
            <Upload className="h-7 w-7 text-[#ff6545]" />
            <span className="font-medium">{file ? file.name : "Choose your completed assignment"}</span>
            <span className="text-xs text-muted-foreground">PDF, Word, PowerPoint, ZIP, or image · stored privately in R2</span>
            <input
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg,.webp"
              className="hidden"
              onChange={(event) => setFile(event.target.files?.[0] || null)}
            />
          </label>
          <Textarea
            rows={3}
            className="mt-4"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Optional note for the instructor…"
          />
          <Button type="button" onClick={() => void submit()} disabled={uploading || !file} className="mt-4 gap-2 bg-[#ff6545] text-white hover:bg-[#ed5638]">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading…" : "Submit assignment"}
          </Button>
        </div>

        {submission ? (
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-4">
            <p className="font-semibold text-emerald-700 dark:text-emerald-400">Submission saved</p>
            <p className="mt-1 text-sm text-muted-foreground">Submitted {new Date(submission.submittedAt).toLocaleString("en-IN")}. You can upload a replacement before the deadline.</p>
            <Button asChild variant="outline" size="sm" className="mt-3 gap-2">
              <a href={submission.fileUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> Open your submission
              </a>
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function ProgramLearn() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { setOpen, setOpenMobile } = useSidebar();
  const { data, isLoading, isError, error } = useProgramLearn(slug);
  const program = data?.program;
  const enrollment = data?.enrollment;
  const programId = program?.id || "";

  const flatLessons = useMemo<FlatLesson[]>(() => {
    if (!program) return [];
    const rows: FlatLesson[] = [];
    program.modules.forEach((mod, moduleIndex) => {
      const locked = Boolean(mod.locked);
      if (mod.lessons.length === 0) {
        rows.push({
          key: `${program.id}:m${moduleIndex}:item`,
          module: mod,
          lesson: {
            id: `${mod.id}-item`,
            module_id: mod.id,
            title: mod.title,
            video_url: null,
            content: null,
            ppt_url: null,
            sort_order: 1,
            quizzes: [],
          },
          moduleIndex,
          lessonIndex: 0,
          locked,
        });
        return;
      }
      mod.lessons.forEach((lesson, lessonIndex) => {
        rows.push({
          key: lessonKeyOf(program.id, moduleIndex, lessonIndex),
          module: mod,
          lesson,
          moduleIndex,
          lessonIndex,
          locked,
        });
      });
    });
    return rows;
  }, [program]);

  // Array state so React always re-renders when course progress changes
  const [completedKeys, setCompletedKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [watchPct, setWatchPct] = useState(0);
  const [curriculumOpen, setCurriculumOpen] = useState(true);
  const [watchMode, setWatchMode] = useState(false);

  const completedSet = useMemo(() => new Set(completedKeys), [completedKeys]);

  const nativeVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<{
    getDuration: () => number;
    getCurrentTime: () => number;
    destroy: () => void;
  } | null>(null);
  const heartbeatRef = useRef<number | null>(null);
  const completedKeysRef = useRef<string[]>([]);
  const selectedKeyRef = useRef("");

  useEffect(() => {
    completedKeysRef.current = completedKeys;
  }, [completedKeys]);

  useEffect(() => {
    selectedKeyRef.current = selectedKey;
  }, [selectedKey]);

  // Load saved progress once program is known
  useEffect(() => {
    if (!programId) return;
    setCompletedKeys(loadCompleted(programId));
  }, [programId]);

  // Pick first incomplete unlocked lecture
  useEffect(() => {
    if (!flatLessons.length) return;
    if (selectedKey && flatLessons.some((row) => row.key === selectedKey)) return;
    const unlocked = flatLessons.filter((row) => !row.locked);
    const next =
      unlocked.find((row) => !completedSet.has(row.key)) ||
      unlocked[0] ||
      flatLessons[0];
    setSelectedKey(next.key);
  }, [flatLessons, selectedKey, completedSet]);

  // Reset per-lecture watch meter when switching lectures
  useEffect(() => {
    setWatchPct(0);
  }, [selectedKey]);

  const selected =
    flatLessons.find((row) => row.key === selectedKey) || flatLessons[0];

  const selectedAssignment = selected?.module.kind === "assignment"
    ? data?.assignments?.find((assignment) => assignment.id === selected.module.id)
    : undefined;

  const unlockedLessons = useMemo(
    () => flatLessons.filter((row) => !row.locked),
    [flatLessons]
  );

  const completedCount = useMemo(
    () => unlockedLessons.filter((row) => completedSet.has(row.key)).length,
    [unlockedLessons, completedSet]
  );

  const courseProgressPct = useMemo(() => {
    if (unlockedLessons.length === 0) return 0;
    return Math.round((completedCount / unlockedLessons.length) * 100);
  }, [completedCount, unlockedLessons.length]);

  const enterWatchMode = useCallback(() => {
    setWatchMode(true);
    setCurriculumOpen(false);
    setOpen(false);
    setOpenMobile(false);
  }, [setOpen, setOpenMobile]);

  const exitWatchMode = useCallback(() => {
    setWatchMode(false);
    setCurriculumOpen(true);
    setOpen(true);
    setOpenMobile(false);
  }, [setOpen, setOpenMobile]);

  const enterWatchModeRef = useRef(enterWatchMode);
  enterWatchModeRef.current = enterWatchMode;

  const markComplete = useCallback(
    (key: string, opts?: { fromWatch?: boolean }) => {
      if (!programId || !key) return;
      const locked = flatLessons.some((row) => row.key === key && row.locked);
      if (locked) return;

      setCompletedKeys((prev) => {
        if (prev.includes(key)) return prev;
        const next = [...prev, key];
        saveCompleted(programId, next);
        return next;
      });

      // Toast after state schedule so UI update is not blocked
      queueMicrotask(() => {
        if (opts?.fromWatch) {
          toast.success(`Watched ${PROGRAM_MIN_WATCH_PCT}%+ — lecture complete`);
        } else {
          toast.success("Lecture marked complete");
        }
      });
    },
    [programId, flatLessons]
  );

  /** Called from video timers — uses refs so intervals never go stale */
  const handleWatchPct = useCallback(
    (pct: number, lessonKey: string) => {
      if (selectedKeyRef.current !== lessonKey) return;
      const clamped = Math.min(100, Math.max(0, pct));
      setWatchPct(clamped);

      if (
        clamped >= PROGRAM_MIN_WATCH_PCT &&
        !completedKeysRef.current.includes(lessonKey)
      ) {
        markComplete(lessonKey, { fromWatch: true });
      }
    },
    [markComplete]
  );

  const goNext = () => {
    if (!selected) return;
    if (!selected.locked) markComplete(selected.key);
    const idx = unlockedLessons.findIndex((row) => row.key === selected.key);
    const next = unlockedLessons[idx + 1] || unlockedLessons.find((row) => row.key !== selected.key);
    if (next) setSelectedKey(next.key);
  };

  const videoUrl = selected?.lesson.video_url?.trim() || "";
  const muxPlayback = videoUrl ? parseMuxPlayback(videoUrl) : null;
  const ytId = videoUrl ? getYoutubeId(videoUrl) : null;
  const directVideo = Boolean(videoUrl && !muxPlayback && !ytId && isDirectVideo(videoUrl));
  const embedOther = Boolean(videoUrl && !muxPlayback && !ytId && !directVideo);
  const showWatchMeter = Boolean(muxPlayback || ytId || directVideo);
  const resourceUrl = selected?.lesson.ppt_url?.trim() || "";
  const protectedStream = videoUrl.includes("/assets/stream?");
  const needsPlaybackSession =
    protectedStream || resourceUrl.includes("/assets/stream?");
  const embeddedToken =
    tokenFromAssetUrl(videoUrl) || tokenFromAssetUrl(resourceUrl);
  const [playbackToken, setPlaybackToken] = useState<string | null>(
    embeddedToken
  );
  const playbackReady = Boolean(playbackToken || embeddedToken);

  useEffect(() => {
    let cancelled = false;
    const already = tokenFromAssetUrl(videoUrl) || tokenFromAssetUrl(resourceUrl);
    if (already) {
      setPlaybackToken(already);
      return;
    }

    if (!slug || !needsPlaybackSession) {
      setPlaybackToken(null);
      return;
    }

    const createPlaybackSession = async () => {
      try {
        setPlaybackToken(null);
        const { data } = await api.post(
          `/programs/${encodeURIComponent(slug)}/playback-session`
        );
        const token = String(data?.token || "").trim();
        if (!token) throw new Error("Playback authorization failed");
        if (!cancelled) setPlaybackToken(token);
      } catch (error) {
        if (!cancelled) {
          setPlaybackToken(null);
          toast.error(
            error instanceof Error ? error.message : "Unable to load video"
          );
        }
      }
    };

    void createPlaybackSession();
    return () => {
      cancelled = true;
    };
  }, [needsPlaybackSession, slug, videoUrl, resourceUrl]);

  const playableVideoUrl = protectedStream
    ? playbackReady
      ? withPlaybackToken(resolveApiAssetUrl(videoUrl), playbackToken)
      : ""
    : resolveApiAssetUrl(videoUrl);

  // HTML5 video → course progress at 90%
  useEffect(() => {
    const videoEl = nativeVideoRef.current;
    if (!videoEl || !selected || !directVideo) return;
    const lessonKey = selected.key;

    const onTimeUpdate = () => {
      if (!videoEl.duration || !Number.isFinite(videoEl.duration) || videoEl.duration <= 0) {
        return;
      }
      const pct = (videoEl.currentTime / videoEl.duration) * 100;
      handleWatchPct(pct, lessonKey);
    };
    const onEnded = () => handleWatchPct(100, lessonKey);

    const onPlay = () => enterWatchModeRef.current();
    videoEl.addEventListener("play", onPlay);
    videoEl.addEventListener("timeupdate", onTimeUpdate);
    videoEl.addEventListener("ended", onEnded);
    return () => {
      videoEl.removeEventListener("play", onPlay);
      videoEl.removeEventListener("timeupdate", onTimeUpdate);
      videoEl.removeEventListener("ended", onEnded);
    };
  }, [selected?.key, directVideo, handleWatchPct]);

  // YouTube IFrame API → course progress at 90%
  useEffect(() => {
    if (!selected || !ytId) return;
    const lessonKey = selected.key;
    let cancelled = false;

    const clearHeartbeat = () => {
      if (heartbeatRef.current != null) {
        window.clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
    };

    const destroyPlayer = () => {
      clearHeartbeat();
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          /* ignore */
        }
        ytPlayerRef.current = null;
      }
    };

    const startPolling = (player: {
      getDuration: () => number;
      getCurrentTime: () => number;
    }) => {
      clearHeartbeat();
      heartbeatRef.current = window.setInterval(() => {
        if (cancelled) return;
        try {
          const duration = Number(player.getDuration?.()) || 0;
          const current = Number(player.getCurrentTime?.()) || 0;
          // Duration is 0 until metadata loads / playback starts
          if (!duration || duration < 1) return;
          const pct = (current / duration) * 100;
          handleWatchPct(pct, lessonKey);
        } catch {
          /* destroyed */
        }
      }, 1000);
    };

    const mountPlayer = () => {
      if (cancelled || !window.YT?.Player) return;
      const host = ytHostRef.current;
      if (!host) return;

      destroyPlayer();
      host.replaceChildren();

      const mountEl = document.createElement("div");
      mountEl.style.width = "100%";
      mountEl.style.height = "100%";
      host.appendChild(mountEl);

      ytPlayerRef.current = new window.YT.Player(mountEl, {
        videoId: ytId,
        width: "100%",
        height: "100%",
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (event: {
            target: { getDuration: () => number; getCurrentTime: () => number };
          }) => {
            if (!cancelled) startPolling(event.target);
          },
          onStateChange: (event: {
            data: number;
            target: { getDuration: () => number; getCurrentTime: () => number };
          }) => {
            // 1 = playing, 0 = ended, 2 = paused
            if (event.data === 1) {
              enterWatchModeRef.current();
              startPolling(event.target);
            }
            if (event.data === 0) {
              handleWatchPct(100, lessonKey);
            }
          },
        },
      });
    };

    const ensureApi = () => {
      if (window.YT?.Player) {
        mountPlayer();
        return;
      }
      const existing = document.getElementById("youtube-iframe-api");
      if (!existing) {
        const tag = document.createElement("script");
        tag.id = "youtube-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try {
          prev?.();
        } catch {
          /* ignore */
        }
        if (!cancelled) mountPlayer();
      };
    };

    const t = window.setTimeout(ensureApi, 30);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
      destroyPlayer();
    };
  }, [selected?.key, ytId, handleWatchPct]);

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
          <Button asChild className="mt-6 bg-[#ff6545] text-white hover:bg-[#ed5638]">
            <Link to="/lms/programs">Go to My Programs</Link>
          </Button>
        </div>
      </div>
    );
  }

  const selectLecture = (key: string) => {
    setSelectedKey(key);
    if (watchMode) setCurriculumOpen(false);
  };

  const curriculumPanel = (
    <>
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex items-center justify-between gap-2">
            <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2 text-muted-foreground">
              <Link to="/lms/programs">
                <ArrowLeft className="mr-1.5 h-4 w-4" /> My Programs
              </Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-muted-foreground"
              onClick={() => setCurriculumOpen(false)}
            >
              <PanelLeftClose className="mr-1.5 h-4 w-4" />
              Hide
            </Button>
          </div>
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
              <span>Course progress</span>
              <span className="font-semibold tabular-nums text-foreground">
                {courseProgressPct}%
              </span>
            </div>
            <Progress
              key={`course-progress-${completedCount}-${flatLessons.length}`}
              value={courseProgressPct}
              className="h-1.5"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {completedCount} of {unlockedLessons.length} lectures complete
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground/80">
              Videos auto-complete after {PROGRAM_MIN_WATCH_PCT}% watched
            </p>
          </div>
        </div>

        <ScrollArea className="max-h-[40vh] flex-1 lg:max-h-none">
          <div className="space-y-4 p-3 pb-6">
            {program.modules.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Curriculum is being prepared. Check back soon.
              </p>
            ) : (
              program.modules.map((mod, moduleIndex) => (
                <div key={`${program.id}-mod-${moduleIndex}`}>
                  <div className="mb-1.5 flex items-center gap-2 px-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#ff6545]/10 text-[11px] font-bold text-[#ff6545]">
                      {moduleIndex + 1}
                    </span>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {itemKindLabel(mod.kind)}
                      {mod.locked ? " · Locked" : ""}
                    </p>
                  </div>
                  <p className="mb-2 px-2 text-sm font-semibold leading-snug text-foreground">
                    {mod.title}
                  </p>
                  <ul className="space-y-0.5">
                    {(mod.lessons.length
                      ? mod.lessons
                      : [
                          {
                            id: `${mod.id}-item`,
                            module_id: mod.id,
                            title: mod.title,
                            video_url: null,
                            content: null,
                            ppt_url: null,
                            sort_order: 1,
                            quizzes: [],
                          },
                        ]
                    ).map((lesson, lessonIndex) => {
                      const key =
                        mod.lessons.length === 0
                          ? `${program.id}:m${moduleIndex}:item`
                          : lessonKeyOf(program.id, moduleIndex, lessonIndex);
                      const active = key === selected?.key;
                      const done = completedSet.has(key);
                      const locked = Boolean(mod.locked);
                      const hasVideo = Boolean(lesson.video_url?.trim());
                      const isYt = hasVideo && Boolean(getYoutubeId(lesson.video_url));
                      return (
                        <li key={key}>
                          <button
                            type="button"
                            onClick={() => selectLecture(key)}
                            className={cn(
                              "flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition",
                              active
                                ? "bg-[#ff6545]/12 text-foreground ring-1 ring-[#ff6545]/25"
                                : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
                              locked && "opacity-80"
                            )}
                          >
                            <span className="mt-0.5 shrink-0">
                              {locked ? (
                                <Lock className="h-4 w-4 text-muted-foreground" />
                              ) : done ? (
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
                              {locked ? (
                                <span className="mt-0.5 text-[11px] text-muted-foreground">
                                  Upgrade your plan to unlock
                                </span>
                              ) : hasVideo ? (
                                <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                  <Video className="h-3 w-3" />
                                  {isYt ? "YouTube lecture" : "Video lecture"}
                                  {done ? " · Done" : ""}
                                </span>
                              ) : done ? (
                                <span className="mt-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                                  Complete
                                </span>
                              ) : null}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
        {watchMode && selected ? (
          <div className="shrink-0 space-y-2 border-t border-border p-4">
            <p className="text-xs font-semibold text-foreground">This lecture</p>
            {selected.lesson.content ? (
              <p className="line-clamp-5 text-xs leading-relaxed text-muted-foreground">
                {selected.lesson.content}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">No description for this lecture.</p>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full gap-1.5"
              onClick={exitWatchMode}
            >
              <ArrowLeft className="h-4 w-4" />
              Open full course page
            </Button>
          </div>
        ) : null}
    </>
  );

  return (
    <div
      className={cn(
        "flex bg-background",
        watchMode
          ? "h-[calc(100dvh-3rem)] overflow-hidden sm:h-[calc(100dvh-3.5rem)]"
          : "min-h-[calc(100vh-4rem)] flex-col lg:flex-row"
      )}
    >
      {!watchMode && curriculumOpen ? (
        <aside className="flex w-full flex-col border-b border-border bg-muted/25 lg:w-[320px] lg:shrink-0 lg:border-b-0 lg:border-r">
          {curriculumPanel}
        </aside>
      ) : null}

      <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        <div
          className={cn(
            "shrink-0 border-b border-border",
            watchMode ? "px-3 py-2 sm:px-4" : "px-4 py-3 sm:px-6"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              {watchMode ? (
                <div className="flex min-w-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5 border-[#ff6545]/40 bg-[#ff6545]/10 text-[#ff6545] hover:bg-[#ff6545]/15"
                    onClick={exitWatchMode}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Course page
                  </Button>
                  <h2 className="truncate text-sm font-semibold text-foreground sm:text-base">
                    {selected?.lesson.title || "Select a lecture"}
                  </h2>
                  <Badge variant="outline" className="hidden shrink-0 border-[#ff6545]/25 text-[#ff6545] sm:inline-flex">
                    Module {(selected?.moduleIndex ?? 0) + 1}
                  </Badge>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="border-[#ff6545]/25 text-[#ff6545]">
                      Module {(selected?.moduleIndex ?? 0) + 1}
                    </Badge>
                    {selected && completedSet.has(selected.key) ? (
                      <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-400">
                        Completed
                      </Badge>
                    ) : null}
                    {showWatchMeter && selected && !completedSet.has(selected.key) ? (
                      <Badge variant="outline" className="tabular-nums text-muted-foreground">
                        Watched {Math.round(watchPct)}% / {PROGRAM_MIN_WATCH_PCT}%
                      </Badge>
                    ) : null}
                  </div>
                  <h2 className="mt-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    {selected?.lesson.title || "Select a lecture"}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">{selected?.module.title}</p>
                </>
              )}
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {!watchMode ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setCurriculumOpen((open) => !open)}
                >
                  {curriculumOpen ? (
                    <PanelLeftClose className="h-4 w-4" />
                  ) : (
                    <PanelLeft className="h-4 w-4" />
                  )}
                  {curriculumOpen ? "Hide lectures" : "Lectures"}
                </Button>
              ) : null}
              {selected &&
              !selected.locked &&
              unlockedLessons.findIndex((r) => r.key === selected.key) <
                unlockedLessons.length - 1 ? (
                <Button
                  size="sm"
                  onClick={goNext}
                  className="gap-1.5 bg-[#ff6545] text-white hover:bg-[#ed5638]"
                >
                  Next lecture
                </Button>
              ) : null}
            </div>
          </div>
          {!watchMode && showWatchMeter && selected && !completedSet.has(selected.key) ? (
            <div className="mt-3 max-w-md">
              <div className="mb-1 flex justify-between text-[10px] text-muted-foreground">
                <span>Watch progress (this lecture)</span>
                <span className="tabular-nums">{Math.round(watchPct)}%</span>
              </div>
              <Progress value={Math.min(100, watchPct)} className="h-1" />
            </div>
          ) : null}
        </div>

        <div
          className={cn(
            "relative flex min-h-0 flex-1 flex-col",
            watchMode ? "overflow-hidden bg-black" : "space-y-5 overflow-y-auto p-4 sm:p-6"
          )}
        >
          <div
            className={cn(
              "relative overflow-hidden bg-[#0a0b10]",
              watchMode
                ? "flex min-h-0 flex-1 items-center justify-center"
                : "rounded-2xl border border-border shadow-lg"
            )}
          >
            <div
              className={cn(
                "relative bg-[#0a0b10]",
                watchMode
                  ? "aspect-video max-h-full w-[min(100%,calc((100dvh-7rem)*16/9))]"
                  : "aspect-video w-full"
              )}
            >
              {!selected ? (
                <div className="flex h-full items-center justify-center text-sm text-white/50">
                  Choose a lecture from the sidebar
                </div>
              ) : selected.locked ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10">
                    <Lock className="h-7 w-7 text-white/50" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white/90">
                      Locked on your current plan
                    </p>
                    <p className="mt-1 max-w-sm text-xs text-white/50">
                      {selected.module.title} is not included in{" "}
                      {enrollment?.planName || "your plan"}. Upgrade to unlock this
                      {itemKindLabel(selected.module.kind).toLowerCase()}.
                    </p>
                  </div>
                  <Button asChild className="bg-[#ff6545] text-white hover:bg-[#ed5638]">
                    <Link to={`/courses/${slug}`}>View plans & upgrade</Link>
                  </Button>
                </div>
              ) : selected.module.kind === "quiz" ? (
                <QuizPanel module={selected.module} slug={slug} onComplete={() => markComplete(selected.key)} />
              ) : selected.module.kind === "assignment" ? (
                selectedAssignment ? (
                  <AssignmentPanel
                    assignment={selectedAssignment}
                    slug={slug}
                    onComplete={() => markComplete(selected.key)}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-6 text-center text-sm text-white/60">
                    Assignment details are loading…
                  </div>
                )
              ) : muxPlayback ? (
                <MuxPlayer
                  key={`mux-${selected.key}-${muxPlayback.playbackId}`}
                  playbackId={muxPlayback.playbackId}
                  tokens={{ playback: muxPlayback.token }}
                  streamType="on-demand"
                  allowAdBlocker
                  disableTracking
                  poster=""
                  disablePictureInPicture
                  accentColor="#ff6545"
                  metadata={{
                    video_id: muxPlayback.playbackId,
                    video_title: selected.lesson.title,
                    viewer_user_id: enrollment?.userId || "learner",
                  }}
                  onTimeUpdate={(event) => {
                    const player = event.target as unknown as {
                      duration: number;
                      currentTime: number;
                    };
                    if (!player.duration || !Number.isFinite(player.duration)) return;
                    handleWatchPct(
                      (player.currentTime / player.duration) * 100,
                      selected.key
                    );
                  }}
                  onPlay={() => enterWatchMode()}
                  onEnded={() => handleWatchPct(100, selected.key)}
                  className="absolute inset-0 h-full w-full"
                  style={{ width: "100%", height: "100%" }}
                />
              ) : ytId ? (
                <div
                  ref={ytHostRef}
                  key={`yt-${selected.key}-${ytId}`}
                  className="absolute inset-0 h-full w-full"
                />
              ) : directVideo && (!protectedStream || playbackReady) ? (
                <video
                  key={selected.key}
                  ref={nativeVideoRef}
                  src={playableVideoUrl}
                  controls
                  controlsList="nodownload noplaybackrate"
                  disablePictureInPicture
                  preload="metadata"
                  className="absolute inset-0 h-full w-full"
                  playsInline
                  onPlay={() => enterWatchMode()}
                />
              ) : directVideo ? (
                <div className="flex h-full items-center justify-center text-sm text-white/60">
                  Loading protected video…
                </div>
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
                  <p className="text-sm font-medium text-white/80">Reading lecture</p>
                  <p className="max-w-sm text-xs text-white/45">
                    No YouTube/video on this lecture. Use Next lecture when finished.
                  </p>
                </div>
              )}
            </div>
          </div>

          {watchMode ? (
            <>
              <button
                type="button"
                onClick={() => setCurriculumOpen(true)}
                className="absolute left-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-2 rounded-r-xl bg-[#ff6545] px-2 py-4 text-white shadow-lg shadow-black/40 transition hover:bg-[#ed5638] hover:pl-3"
                aria-label="Open lecture list"
              >
                <PanelLeft className="h-4 w-4" />
                <span className="[writing-mode:vertical-rl] rotate-180 text-[11px] font-semibold tracking-[0.18em]">
                  Lectures
                </span>
                <span className="rounded-full bg-white/20 px-1.5 text-[10px] font-bold tabular-nums">
                  {flatLessons.length}
                </span>
              </button>
              {curriculumOpen ? (
                <>
                  <button
                    type="button"
                    className="absolute inset-0 z-40 bg-black/50"
                    aria-label="Close lecture list"
                    onClick={() => setCurriculumOpen(false)}
                  />
                  <aside className="absolute inset-y-0 left-0 z-50 flex w-[min(20rem,92vw)] flex-col overflow-hidden border-r border-border bg-background shadow-2xl">
                    {curriculumPanel}
                  </aside>
                </>
              ) : null}
            </>
          ) : null}

          {!watchMode ? (
          <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
            <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpen className="h-4 w-4 text-[#ff6545]" />
                Lecture notes
              </h3>
              {selected?.lesson.content ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                  {selected.lesson.content}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No written notes for this lecture yet.
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
              <h3 className="text-sm font-semibold text-foreground">Resources</h3>
              {selected?.lesson.ppt_url ? (
                <Button asChild variant="outline" className="w-full justify-start gap-2">
                  <a
                    href={withPlaybackToken(
                      resolveApiAssetUrl(selected.lesson.ppt_url),
                      playbackToken
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download className="h-4 w-4" />
                    Open resource
                    <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-50" />
                  </a>
                </Button>
              ) : (
                <p className="text-xs text-muted-foreground">No extra files for this lecture.</p>
              )}
              {ytId && videoUrl ? (
                <Button asChild variant="outline" className="w-full justify-start gap-2">
                  <a href={videoUrl} target="_blank" rel="noreferrer">
                    <Video className="h-4 w-4" />
                    Open on YouTube
                    <ExternalLink className="ml-auto h-3.5 w-3.5 opacity-50" />
                  </a>
                </Button>
              ) : null}
              <div className="space-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
                <p className="flex items-center gap-1.5">
                  <Layers3 className="h-3.5 w-3.5 text-[#ff6545]" />
                  {program.modules.length} modules · {flatLessons.length} lectures
                </p>
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#ff6545]" />
                  {program.duration || "Self-paced"}
                </p>
                <p className="font-medium text-foreground">
                  Course: {courseProgressPct}% complete
                </p>
              </div>
            </div>
          </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
