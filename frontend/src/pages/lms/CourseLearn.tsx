import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Circle,
  Download,
  FileText,
  Lock,
  PlayCircle,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type ContentItem = {
  id?: string;
  _id?: string;
  title: string;
  type: string;
  bodyText?: string;
  isMandatory?: boolean;
  isPublished?: boolean;
  content?: { fileUrl?: string; description?: string };
  video?: {
    id?: string;
    _id?: string;
    streamUrl?: string;
    durationSec?: number;
    watches?: Array<{ watchedPct?: number; lastPositionSec?: number }>;
  };
  progress?: Array<{ status?: string }>;
};

type ContentSection = {
  id?: string;
  _id?: string;
  title: string;
  description?: string;
  items?: ContentItem[];
};

type CourseContent = {
  id?: string;
  _id?: string;
  title: string;
  mode?: string;
  isCertificateEnabled?: boolean;
  minWatchPct?: number;
  certificateTitle?: string;
  subject?: { name?: string; code?: string };
  contentSections?: ContentSection[];
  enrollments?: Array<{ progressPct?: number; status?: string }>;
};

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

function getYoutubeId(url: string) {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );
  return match?.[1] ?? null;
}

function itemStatus(item: ContentItem) {
  return item.progress?.[0]?.status || "NOT_STARTED";
}

function isCompleted(item: ContentItem) {
  return itemStatus(item) === "COMPLETED";
}

export default function CourseLearn() {
  const { courseId = "" } = useParams();
  const { user } = useAuth();
  const isStudent = user?.role === "student";

  const [content, setContent] = useState<CourseContent | null>(null);
  const [progressPct, setProgressPct] = useState(0);
  const [eligible, setEligible] = useState(false);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState("");
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);
  const [watchPctDisplay, setWatchPctDisplay] = useState(0);

  const nativeVideoRef = useRef<HTMLVideoElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const heartbeatRef = useRef<number | null>(null);
  const lastSentRef = useRef(0);

  const sections = useMemo(() => content?.contentSections || [], [content]);
  const flatItems = useMemo(
    () => sections.flatMap((section) => section.items || []).filter((i) => i.isPublished !== false),
    [sections]
  );
  const selectedItem = useMemo(
    () => flatItems.find((item) => getId(item) === selectedItemId) || flatItems[0],
    [flatItems, selectedItemId]
  );

  const refresh = useCallback(async () => {
    if (!courseId) return;
    try {
      setLoading(true);
      const [contentRes, progressRes] = await Promise.all([
        api.get(`/course-offerings/${courseId}/content`),
        api.get(`/course-offerings/${courseId}/progress`).catch(() => ({ data: null })),
      ]);

      const course = contentRes.data as CourseContent;
      setContent(course);

      const prog = progressRes.data;
      if (prog) {
        setProgressPct(prog.progress?.progressPct ?? prog.enrollment?.progressPct ?? 0);
        setEligible(Boolean(prog.eligibleForCertificate));
        setCertificateId(prog.certificate?.id || prog.certificate?._id || null);
      } else {
        setProgressPct(course.enrollments?.[0]?.progressPct ?? 0);
      }

      setSelectedItemId((prev) => {
        if (prev) return prev;
        const items = (course.contentSections || []).flatMap((s) => s.items || []);
        const firstIncomplete = items.find((item) => !isCompleted(item));
        return getId(firstIncomplete || items[0]);
      });
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to load course");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const sendWatchHeartbeat = useCallback(
    async (videoId: string, lastPositionSec: number, watchedPct: number) => {
      if (!isStudent || !videoId) return;
      // throttle to every 5s client-side
      const now = Date.now();
      if (now - lastSentRef.current < 5000 && watchedPct < 90) return;
      lastSentRef.current = now;

      try {
        const { data } = await api.patch(`/videos/${videoId}/watch`, {
          lastPositionSec: Math.floor(lastPositionSec),
          watchedPct: Math.min(100, Math.max(0, watchedPct)),
        });
        setWatchPctDisplay(data?.watchedPct ?? watchedPct);
        if (data?.itemCompleted || data?.courseProgress) {
          const pct = data?.courseProgress?.progressPct;
          if (typeof pct === "number") setProgressPct(pct);
          if (data?.itemCompleted) {
            // soft refresh content statuses
            refresh();
          }
        }
      } catch (error) {
        console.error(error);
      }
    },
    [isStudent, refresh]
  );

  // Native HTML5 video heartbeat
  useEffect(() => {
    const videoEl = nativeVideoRef.current;
    if (!videoEl || !selectedItem || selectedItem.type !== "VIDEO") return;
    const videoId = getId(selectedItem.video);
    if (!videoId || getYoutubeId(selectedItem.video?.streamUrl || "")) return;

    const onTimeUpdate = () => {
      if (!videoEl.duration || !Number.isFinite(videoEl.duration)) return;
      const pct = (videoEl.currentTime / videoEl.duration) * 100;
      setWatchPctDisplay(pct);
      void sendWatchHeartbeat(videoId, videoEl.currentTime, pct);
    };

    const onEnded = () => {
      void sendWatchHeartbeat(videoId, videoEl.duration || 0, 100);
    };

    videoEl.addEventListener("timeupdate", onTimeUpdate);
    videoEl.addEventListener("ended", onEnded);

    const resumeAt = selectedItem.video?.watches?.[0]?.lastPositionSec || 0;
    if (resumeAt > 0) {
      videoEl.currentTime = resumeAt;
    }

    return () => {
      videoEl.removeEventListener("timeupdate", onTimeUpdate);
      videoEl.removeEventListener("ended", onEnded);
    };
  }, [selectedItem, sendWatchHeartbeat]);

  // YouTube IFrame API heartbeat
  useEffect(() => {
    if (!selectedItem || selectedItem.type !== "VIDEO") return;
    const streamUrl = selectedItem.video?.streamUrl || "";
    const ytId = getYoutubeId(streamUrl);
    const videoId = getId(selectedItem.video);
    if (!ytId || !videoId || !isStudent) return;

    let cancelled = false;

    const startPolling = (player: any) => {
      if (heartbeatRef.current) window.clearInterval(heartbeatRef.current);
      heartbeatRef.current = window.setInterval(() => {
        try {
          const duration = player.getDuration?.() || 0;
          const current = player.getCurrentTime?.() || 0;
          if (!duration) return;
          const pct = (current / duration) * 100;
          setWatchPctDisplay(pct);
          void sendWatchHeartbeat(videoId, current, pct);
        } catch {
          /* player may be destroyed */
        }
      }, 5000);
    };

    const mountPlayer = () => {
      if (cancelled) return;
      const host = document.getElementById("yt-player-host");
      if (!host || !(window as any).YT?.Player) return;

      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          /* ignore */
        }
      }

      ytPlayerRef.current = new (window as any).YT.Player("yt-player-host", {
        videoId: ytId,
        width: "100%",
        height: "100%",
        playerVars: {
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
        events: {
          onReady: (event: any) => {
            const resumeAt = selectedItem.video?.watches?.[0]?.lastPositionSec || 0;
            if (resumeAt > 0) {
              try {
                event.target.seekTo(resumeAt, true);
              } catch {
                /* ignore */
              }
            }
            startPolling(event.target);
          },
          onStateChange: (event: any) => {
            // 0 = ended
            if (event.data === 0) {
              void sendWatchHeartbeat(videoId, event.target.getDuration?.() || 0, 100);
            }
          },
        },
      });
    };

    const ensureApi = () => {
      if ((window as any).YT?.Player) {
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
      const prev = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        prev?.();
        mountPlayer();
      };
    };

    ensureApi();

    return () => {
      cancelled = true;
      if (heartbeatRef.current) {
        window.clearInterval(heartbeatRef.current);
        heartbeatRef.current = null;
      }
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          /* ignore */
        }
        ytPlayerRef.current = null;
      }
    };
  }, [selectedItem, isStudent, sendWatchHeartbeat]);

  const markComplete = async (item: ContentItem) => {
    if (!isStudent) return;
    const id = getId(item);
    try {
      const { data } = await api.patch(`/items/${id}/progress`, {
        status: "COMPLETED",
      });
      if (data?.courseProgress?.progressPct != null) {
        setProgressPct(data.courseProgress.progressPct);
      }
      toast.success("Marked complete");
      await refresh();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update progress");
    }
  };

  const issueCertificate = async () => {
    if (!courseId) return;
    try {
      setIssuing(true);
      const { data } = await api.post(`/course-offerings/${courseId}/certificate`);
      const id = data?.id || data?._id;
      setCertificateId(id);
      setEligible(true);
      toast.success("Certificate issued");
      if (id) {
        window.open(
          `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api"}/certificates/${id}/download`,
          "_blank"
        );
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not issue certificate");
    } finally {
      setIssuing(false);
    }
  };

  const downloadCertificate = async () => {
    if (!certificateId) {
      await issueCertificate();
      return;
    }
    // Need auth header — open via fetch blob
    try {
      const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001/api";
      const token = localStorage.getItem("skylenteducation_access_token");
      const res = await fetch(`${base}/certificates/${certificateId}/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Download failed");
      const html = await res.text();
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
    } catch {
      toast.error("Failed to open certificate");
    }
  };

  if (loading && !content) {
    return (
      <div className="p-6 text-muted-foreground">Loading course player…</div>
    );
  }

  if (!content) {
    return (
      <div className="space-y-4 p-6">
        <Button asChild variant="ghost">
          <Link to="/lms/certificate-courses">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back
          </Link>
        </Button>
        <p className="text-muted-foreground">Course not found or you do not have access.</p>
      </div>
    );
  }

  const minWatch = content.minWatchPct ?? 90;
  const certEnabled = content.isCertificateEnabled;
  const streamUrl = selectedItem?.video?.streamUrl || "";
  const ytId = streamUrl ? getYoutubeId(streamUrl) : null;

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      {/* Playlist */}
      <aside className="w-full border-b lg:w-80 lg:border-b-0 lg:border-r bg-muted/30">
        <div className="space-y-3 border-b p-4">
          <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link
              to={
                content.mode === "CERTIFICATE"
                  ? "/lms/certificate-courses"
                  : "/lms/my-subjects"
              }
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Link>
          </Button>
          <div>
            <h1 className="font-semibold leading-snug">
              {content.subject?.name || content.title}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">{content.title}</p>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Course progress</span>
              <span className="font-medium">{Math.round(progressPct)}%</span>
            </div>
            <Progress value={Math.min(100, progressPct)} />
          </div>
          {certEnabled && isStudent && (
            <Button
              className="w-full"
              size="sm"
              disabled={!eligible && progressPct < 100}
              onClick={downloadCertificate}
              variant={progressPct >= 100 ? "default" : "outline"}
            >
              {progressPct >= 100 ? (
                <>
                  <Download className="mr-2 h-4 w-4" /> Download certificate
                </>
              ) : (
                <>
                  <Lock className="mr-2 h-4 w-4" /> Certificate at 100%
                </>
              )}
            </Button>
          )}
        </div>
        <ScrollArea className="h-[40vh] lg:h-[calc(100vh-16rem)]">
          <div className="p-2 space-y-4">
            {sections.map((section) => (
              <div key={getId(section)}>
                <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {section.title}
                </p>
                <div className="space-y-0.5">
                  {(section.items || []).map((item) => {
                    const id = getId(item);
                    const done = isCompleted(item);
                    const active = id === getId(selectedItem);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setSelectedItemId(id);
                          setWatchPctDisplay(item.video?.watches?.[0]?.watchedPct || 0);
                        }}
                        className={cn(
                          "flex w-full items-start gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors",
                          active ? "bg-primary/10 text-primary" : "hover:bg-muted"
                        )}
                      >
                        {done ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="min-w-0">
                          <span className="block font-medium leading-snug line-clamp-2">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{item.type}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </aside>

      {/* Player / content */}
      <main className="flex-1 p-4 md:p-6 space-y-4">
        {!selectedItem ? (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              No published content in this course yet.
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">{selectedItem.title}</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge variant="outline">{selectedItem.type}</Badge>
                  {selectedItem.isMandatory !== false && (
                    <Badge variant="secondary">Required</Badge>
                  )}
                  {isCompleted(selectedItem) && (
                    <Badge className="bg-emerald-600 hover:bg-emerald-600">Completed</Badge>
                  )}
                </div>
              </div>
              {isStudent &&
                selectedItem.type !== "VIDEO" &&
                !isCompleted(selectedItem) && (
                  <Button onClick={() => markComplete(selectedItem)}>
                    <CheckCircle2 className="mr-2 h-4 w-4" /> Mark complete
                  </Button>
                )}
            </div>

            {selectedItem.type === "VIDEO" && selectedItem.video?.streamUrl ? (
              <Card className="overflow-hidden">
                <div className="relative aspect-video w-full bg-black">
                  {ytId ? (
                    <div id="yt-player-host" className="absolute inset-0 h-full w-full" />
                  ) : (
                    <video
                      ref={nativeVideoRef}
                      key={getId(selectedItem)}
                      src={streamUrl}
                      controls
                      className="absolute inset-0 h-full w-full"
                    />
                  )}
                </div>
                {isStudent && (
                  <CardContent className="space-y-2 py-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">
                        Watched (need {minWatch}% to complete)
                      </span>
                      <span className="font-medium">{Math.round(watchPctDisplay)}%</span>
                    </div>
                    <Progress value={Math.min(100, watchPctDisplay)} />
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <PlayCircle className="h-3.5 w-3.5" />
                      Progress saves automatically while you watch.
                    </p>
                  </CardContent>
                )}
              </Card>
            ) : selectedItem.type === "TEXT" ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-4 w-4" /> Reading
                  </CardTitle>
                </CardHeader>
                <CardContent className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                  {selectedItem.bodyText || "No content."}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="space-y-4 py-8">
                  {selectedItem.content?.fileUrl ? (
                    <Button asChild>
                      <a
                        href={selectedItem.content.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Download className="mr-2 h-4 w-4" /> Open resource
                      </a>
                    </Button>
                  ) : (
                    <p className="text-muted-foreground">
                      {selectedItem.bodyText ||
                        selectedItem.content?.description ||
                        "Resource item"}
                    </p>
                  )}
                  {isStudent && !isCompleted(selectedItem) && (
                    <p className="text-sm text-muted-foreground">
                      Open the resource, then mark this lesson complete.
                    </p>
                  )}
                </CardContent>
              </Card>
            )}

            {certEnabled && isStudent && progressPct >= 100 && (
              <Card className="border-emerald-500/40 bg-emerald-500/5">
                <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5 text-emerald-600" />
                    <div>
                      <p className="font-medium">Course complete</p>
                      <p className="text-sm text-muted-foreground">
                        You are eligible to download your certificate.
                      </p>
                    </div>
                  </div>
                  <Button onClick={downloadCertificate} disabled={issuing}>
                    <Download className="mr-2 h-4 w-4" />
                    {issuing ? "Issuing…" : "Download certificate"}
                  </Button>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>
    </div>
  );
}
