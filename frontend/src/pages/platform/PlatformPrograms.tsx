import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  BookOpen,
  Layers,
  ListVideo,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ProgramStatus = "draft" | "published" | "archived";
type ProgramCategory = "skill" | "professional";
type StatusFilter = "all" | ProgramStatus;

export type ProgramRow = {
  id: string;
  slug: string;
  title: string;
  shortDesc: string | null;
  description: string | null;
  icon: string;
  duration: string | null;
  projects: string | null;
  skills: string[];
  status: ProgramStatus;
  category: ProgramCategory;
  thumbnailUrl: string | null;
  startingPrice: number | null;
  sortOrder: number;
  curriculum?: {
    title: string;
    lessons?: unknown[];
    kind?: string;
    description?: string;
    instructions?: string;
    resourceUrl?: string;
    videoUrl?: string;
    duration?: string;
    dueDate?: string;
    timeLimit?: number;
    passingScore?: number;
    maxAttempts?: number;
    maxMarks?: number;
    links?: { label?: string; url: string }[];
    questions?: unknown[];
  }[] | null;
  certificate?: {
    title?: string;
    description?: string;
    highlights?: string[];
    brochureUrl?: string | null;
    templateUrl?: string | null;
  } | null;
  pricingPlans?: {
    planName: string;
    price: number;
    originalPrice?: number | null;
    features?: string[];
    isPopular?: boolean;
  }[] | null;
  highlights?: string[];
};

function curriculumStats(program: ProgramRow) {
  const modules = program.curriculum || [];
  const moduleCount = modules.filter(
    (m) => !m.kind || m.kind === "module"
  ).length;
  const lessonCount = modules.reduce(
    (sum, m) => sum + (m.lessons?.length || 0),
    0
  );
  return { moduleCount, lessonCount };
}

function canPublish(program: ProgramRow) {
  const { moduleCount } = curriculumStats(program);
  const planCount = (program.pricingPlans || []).filter(
    (p) => p.planName?.trim()
  ).length;
  return moduleCount > 0 && planCount > 0;
}

function publishBlockReason(program: ProgramRow): string | null {
  const { moduleCount } = curriculumStats(program);
  const planCount = (program.pricingPlans || []).filter(
    (p) => p.planName?.trim()
  ).length;
  if (moduleCount === 0 && planCount === 0) {
    return "Add at least one module and one pricing plan before publishing";
  }
  if (moduleCount === 0) return "Add at least one module before publishing";
  if (planCount === 0) return "Add at least one pricing plan before publishing";
  return null;
}

function categoryLabel(category: ProgramCategory | string) {
  if (category === "professional") return "Professional";
  // stored value is still "skill"
  return "Certification";
}

export default function PlatformPrograms() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [programs, setPrograms] = useState<ProgramRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [confirm, setConfirm] = useState<{
    type: "publish" | "unpublish" | "delete";
    program: ProgramRow;
  } | null>(null);

  const publishedCount = useMemo(
    () => programs.filter((p) => p.status === "published").length,
    [programs]
  );

  const statusCounts = useMemo(
    () => ({
      all: programs.length,
      draft: programs.filter((p) => p.status === "draft").length,
      published: programs.filter((p) => p.status === "published").length,
      archived: programs.filter((p) => p.status === "archived").length,
    }),
    [programs]
  );

  const filteredPrograms = useMemo(() => {
    const query = search.trim().toLowerCase();
    return programs.filter((program) => {
      if (statusFilter !== "all" && program.status !== statusFilter) {
        return false;
      }
      if (!query) return true;

      // Keep the query literal. This makes characters such as <script> and
      // SQL punctuation harmless while still allowing useful text search.
      return [program.title, program.slug, program.shortDesc || ""]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [programs, search, statusFilter]);

  const loadPrograms = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/admin/programs");
      setPrograms(Array.isArray(data) ? data : []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load programs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  const refreshPrograms = useCallback(async () => {
    await loadPrograms();
    await queryClient.invalidateQueries({ queryKey: ["courses"] });
  }, [loadPrograms, queryClient]);

  const setStatus = async (program: ProgramRow, status: ProgramStatus) => {
    if (status === "published" && !canPublish(program)) {
      toast.error(
        publishBlockReason(program) ||
          "Complete modules and pricing plans before publishing"
      );
      return;
    }
    try {
      setBusyId(program.id);
      await api.patch(`/admin/programs/${program.id}`, { status });
      toast.success(
        status === "published" ? "Program published" : "Program unpublished"
      );
      await refreshPrograms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Status update failed");
    } finally {
      setBusyId(null);
    }
  };

  const deleteProgram = async (program: ProgramRow) => {
    try {
      setBusyId(program.id);
      await api.delete(`/admin/programs/${program.id}`);
      toast.success("Program deleted");
      await refreshPrograms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const runConfirmedAction = async () => {
    if (!confirm) return;
    const { type, program } = confirm;
    setConfirm(null);
    if (type === "publish") await setStatus(program, "published");
    else if (type === "unpublish") await setStatus(program, "draft");
    else await deleteProgram(program);
  };

  const requestPublish = (program: ProgramRow) => {
    if (!canPublish(program)) {
      toast.error(
        publishBlockReason(program) ||
          "Complete modules and pricing plans before publishing"
      );
      return;
    }
    setConfirm({ type: "publish", program });
  };

  const createAndOpen = async () => {
    try {
      setCreating(true);
      const stamp = Date.now().toString(36);
      const { data } = await api.post("/admin/programs", {
        title: "Untitled program",
        slug: `program-${stamp}`,
        status: "draft",
        category: "skill",
        shortDesc: "",
        description: "",
        skills: [],
        curriculum: [],
        highlights: [],
      });
      const id = data?.id || data?._id;
      if (!id) {
        toast.error("Created program but missing id");
        await refreshPrograms();
        return;
      }
      toast.success("Draft created — open the builder to finish setup");
      navigate(`/platform/programs/${id}/edit`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not create program");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Programs
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            Public catalogue on /programs. Publish when ready; edit opens the
            full course builder.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            className="min-h-10 w-full sm:w-auto"
            onClick={loadPrograms}
            disabled={loading}
          >
            <RefreshCw
              className={cn("mr-2 h-4 w-4", loading && "animate-spin")}
            />
            Refresh
          </Button>
          <Button
            className="min-h-10 w-full sm:w-auto"
            onClick={createAndOpen}
            disabled={creating}
          >
            {creating ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            New program
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Total" value={programs.length} />
        <StatCard label="Published" value={publishedCount} />
        <StatCard
          label="Drafts"
          value={programs.filter((p) => p.status === "draft").length}
        />
      </div>

      {programs.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-card/40 p-3 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title or slug"
              aria-label="Search programs"
              className="h-10 pl-9 pr-9"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear program search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                onClick={() => setSearch("")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Select
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as StatusFilter)}
          >
            <SelectTrigger className="h-10 w-full sm:w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses ({statusCounts.all})</SelectItem>
              <SelectItem value="published">
                Published ({statusCounts.published})
              </SelectItem>
              <SelectItem value="draft">Drafts ({statusCounts.draft})</SelectItem>
              <SelectItem value="archived">
                Archived ({statusCounts.archived})
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading programs
        </div>
      ) : programs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card/40 px-6 py-16 text-center">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="font-medium">No programs yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a draft and build modules, lessons, and pricing in the editor.
          </p>
          <Button className="mt-5" onClick={createAndOpen} disabled={creating}>
            <Plus className="mr-2 h-4 w-4" /> New program
          </Button>
        </div>
      ) : filteredPrograms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-card/40 px-6 py-16 text-center">
          <Search className="mx-auto mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="font-medium">No matching programs</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search or status filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredPrograms.map((program) => {
            const { moduleCount, lessonCount } = curriculumStats(program);
            const busy = busyId === program.id;
            const isPublished = program.status === "published";
            const statusLabel =
              program.status === "published"
                ? "Published"
                : program.status === "archived"
                  ? "Archived"
                  : "Draft";

            return (
              <article
                key={program.id}
                className="group flex flex-col rounded-2xl border border-border/70 bg-card/80 p-5 shadow-sm transition-colors hover:border-primary/30 hover:bg-card"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-semibold leading-snug">
                      {program.title}
                    </h2>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge
                    className={cn(
                      "capitalize border-0",
                      isPublished
                        ? "bg-orange-500 text-white hover:bg-orange-500"
                        : "bg-muted text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {statusLabel}
                  </Badge>
                  <Badge variant="outline" className="capitalize">
                    {categoryLabel(program.category)}
                  </Badge>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 border-y border-border/60 py-4 text-center">
                  <div>
                    <div className="flex items-center justify-center gap-1 text-lg font-semibold tabular-nums">
                      <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                      {moduleCount}
                    </div>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                      Modules
                    </p>
                  </div>
                  <div>
                    <div className="flex items-center justify-center gap-1 text-lg font-semibold tabular-nums">
                      <ListVideo className="h-3.5 w-3.5 text-muted-foreground" />
                      {lessonCount}
                    </div>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                      Lessons
                    </p>
                  </div>
                  <div>
                    <div className="text-lg font-semibold tabular-nums">
                      {typeof program.startingPrice === "number"
                        ? `₹${program.startingPrice.toLocaleString("en-IN")}`
                        : "—"}
                    </div>
                    <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                      Price
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-col gap-2 pt-4">
                  {!isPublished && !canPublish(program) && (
                    <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-2 text-center text-[11px] leading-snug text-amber-200/90">
                      {publishBlockReason(program)}
                      {(program.pricingPlans || []).length === 0 && (
                        <>
                          {" "}
                          Open{" "}
                          <button
                            type="button"
                            className="underline underline-offset-2 hover:text-amber-100"
                            onClick={() =>
                              navigate(
                                `/platform/programs/${program.id}/edit`
                              )
                            }
                          >
                            Edit
                          </button>{" "}
                          → add a Pricing plan, then publish.
                        </>
                      )}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="h-10 flex-1"
                      onClick={() =>
                        navigate(`/platform/programs/${program.id}/edit`)
                      }
                    >
                      Edit
                    </Button>
                    {isPublished ? (
                      <Button
                        variant="secondary"
                        className="h-10 flex-1"
                        disabled={busy}
                        onClick={() =>
                          setConfirm({ type: "unpublish", program })
                        }
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Unpublish"
                        )}
                      </Button>
                    ) : (
                      <Button
                        className="h-10 flex-1 bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50"
                        disabled={busy}
                        title={
                          canPublish(program)
                            ? "Publish program"
                            : publishBlockReason(program) || "Cannot publish yet"
                        }
                        onClick={() => requestPublish(program)}
                      >
                        {busy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Publish"
                        )}
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-9 w-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    disabled={busy}
                    onClick={() => setConfirm({ type: "delete", program })}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.type === "publish" && "Publish this program?"}
              {confirm?.type === "unpublish" && "Unpublish this program?"}
              {confirm?.type === "delete" && "Delete this program?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.type === "publish" && (
                <>
                  <strong className="text-foreground">
                    {confirm.program.title}
                  </strong>{" "}
                  will appear on the public /programs catalogue for visitors.
                </>
              )}
              {confirm?.type === "unpublish" && (
                <>
                  <strong className="text-foreground">
                    {confirm.program.title}
                  </strong>{" "}
                  will be hidden from the public catalogue. You can publish it
                  again later.
                </>
              )}
              {confirm?.type === "delete" && (
                <>
                  This will permanently delete{" "}
                  <strong className="text-foreground">
                    {confirm.program.title}
                  </strong>
                  , including curriculum and pricing plans.{" "}
                  {confirm.program.status === "published" && (
                    <>
                      It will also immediately remove the published program
                      from the public catalogue.
                    </>
                  )}{" "}
                  This cannot be undone.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={!!busyId}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={
                confirm?.type === "delete"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : confirm?.type === "publish"
                    ? "bg-orange-500 text-white hover:bg-orange-600"
                    : undefined
              }
              disabled={!!busyId}
              onClick={(e) => {
                e.preventDefault();
                void runConfirmedAction();
              }}
            >
              {busyId ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : confirm?.type === "publish" ? (
                "Yes, publish"
              ) : confirm?.type === "unpublish" ? (
                "Yes, unpublish"
              ) : (
                "Yes, delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card/60 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </div>
  );
}
