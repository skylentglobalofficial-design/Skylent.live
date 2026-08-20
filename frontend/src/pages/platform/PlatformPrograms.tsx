import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Globe2,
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
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ContentStudioHeader } from "@/components/platform/ContentStudioHeader";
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
    id?: string;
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
    showOnCatalog?: boolean;
    includedItemIds?: string[];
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

function programReadiness(program: ProgramRow) {
  const { moduleCount, lessonCount } = curriculumStats(program);
  const planCount = (program.pricingPlans || []).filter((plan) =>
    plan.planName?.trim()
  ).length;
  const steps = [
    {
      label: "Program details",
      complete: Boolean(program.title?.trim() && program.shortDesc?.trim()),
    },
    { label: "Curriculum", complete: moduleCount > 0 && lessonCount > 0 },
    { label: "Pricing", complete: planCount > 0 },
  ];
  return {
    steps,
    completed: steps.filter((step) => step.complete).length,
    percentage: Math.round(
      (steps.filter((step) => step.complete).length / steps.length) * 100
    ),
  };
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
  const [createOpen, setCreateOpen] = useState(false);
  const [createTitle, setCreateTitle] = useState("");
  const [createCategory, setCreateCategory] =
    useState<ProgramCategory>("skill");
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

  const readyDraftCount = useMemo(
    () => programs.filter((program) => program.status === "draft" && canPublish(program)).length,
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
    const title = createTitle.trim();
    if (!title) {
      toast.error("Enter a program name to continue");
      return;
    }
    try {
      setCreating(true);
      const stamp = Date.now().toString(36);
      const baseSlug = title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 70);
      const { data } = await api.post("/admin/programs", {
        title,
        slug: `${baseSlug || "program"}-${stamp}`,
        status: "draft",
        category: createCategory,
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
      setCreateOpen(false);
      setCreateTitle("");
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
      <ContentStudioHeader
        active="programs"
        title="Programs"
        description="Create, organise, and publish every learning program from one workspace."
        actions={
          <>
            <Button
              variant="outline"
              className="min-h-11 w-full bg-background/70 sm:w-auto"
              onClick={loadPrograms}
              disabled={loading}
            >
              <RefreshCw
                className={cn("mr-2 h-4 w-4", loading && "animate-spin")}
              />
              Refresh
            </Button>
            <Button
              className="min-h-11 w-full shadow-sm sm:w-auto"
              onClick={() => setCreateOpen(true)}
              disabled={creating}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create program
            </Button>
          </>
        }
      />

      <div className="grid overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="All programs"
          value={programs.length}
          helper="Across every status"
          icon={BookOpen}
        />
        <StatCard
          label="Published"
          value={publishedCount}
          helper="Visible in catalogue"
          icon={Globe2}
          tone="success"
        />
        <StatCard
          label="Drafts"
          value={programs.filter((p) => p.status === "draft").length}
          helper="Still being prepared"
          icon={Circle}
        />
        <StatCard
          label="Ready to publish"
          value={readyDraftCount}
          helper="Curriculum and pricing ready"
          icon={CheckCircle2}
          tone="primary"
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
          <Button className="mt-5" onClick={() => setCreateOpen(true)} disabled={creating}>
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
            const readiness = programReadiness(program);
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
                className="group flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
              >
                <div className="relative h-24 overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary/15 via-muted/60 to-background">
                  {program.thumbnailUrl ? (
                    <img
                      src={program.thumbnailUrl}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 shadow-inner">
                        <BookOpen className="h-6 w-6 text-primary/65" />
                      </span>
                    </div>
                  )}
                  <Badge
                    className={cn(
                      "absolute left-3 top-3 border-0 capitalize shadow-sm",
                      isPublished
                        ? "bg-emerald-500 text-white hover:bg-emerald-500"
                        : program.status === "archived"
                          ? "bg-zinc-700 text-white hover:bg-zinc-700"
                          : "bg-background/90 text-foreground hover:bg-background/90"
                    )}
                  >
                    {statusLabel}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="absolute right-3 top-3 border-border/60 bg-background/90 capitalize backdrop-blur"
                  >
                    {categoryLabel(program.category)}
                  </Badge>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold leading-snug">
                      {program.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground">
                      {program.shortDesc || "Add a short description so learners understand this program."}
                    </p>
                  </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-muted/45 px-2 py-3 text-center">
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

                {!isPublished ? (
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium">Setup progress</span>
                      <span className="tabular-nums text-muted-foreground">
                        {readiness.completed}/3 ready
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${readiness.percentage}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                      {readiness.steps.map((step) => (
                        <span
                          key={step.label}
                          className={cn(
                            "inline-flex items-center gap-1 text-[11px]",
                            step.complete ? "text-emerald-500" : "text-muted-foreground"
                          )}
                        >
                          {step.complete ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Circle className="h-3 w-3" />
                          )}
                          {step.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-auto flex flex-col gap-2 pt-5">
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="h-10 flex-1 justify-between"
                      onClick={() =>
                        navigate(`/platform/programs/${program.id}/edit`)
                      }
                    >
                      Open builder <ArrowRight className="h-4 w-4" />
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
                  <div className="flex items-center justify-between pt-1">
                    {!isPublished && !canPublish(program) ? (
                      <span className="inline-flex items-center gap-1 text-[11px] text-amber-500">
                        <AlertCircle className="h-3 w-3" /> Needs setup
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">/{program.slug}</span>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 px-2 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={busy}
                      onClick={() => setConfirm({ type: "delete", program })}
                      aria-label={`Delete ${program.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          if (!creating) setCreateOpen(open);
        }}
      >
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          <div className="border-b border-border/70 bg-gradient-to-br from-primary/15 via-card to-card p-6">
            <DialogHeader>
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                <BookOpen className="h-5 w-5" />
              </div>
              <DialogTitle className="text-2xl">Create a new program</DialogTitle>
              <DialogDescription className="leading-6">
                Start with the essentials. The builder will guide you through curriculum,
                media uploads, pricing, and publishing.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-5 p-6">
            <div className="space-y-2">
              <Label htmlFor="new-program-title">Program name</Label>
              <Input
                id="new-program-title"
                autoFocus
                value={createTitle}
                onChange={(event) => setCreateTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void createAndOpen();
                }}
                placeholder="e.g. Full Stack Development"
                maxLength={180}
              />
            </div>
            <div className="space-y-2">
              <Label>Program type</Label>
              <div className="grid grid-cols-2 gap-3">
                {([
                  ["skill", "Certification", "Focused, outcome-based learning"],
                  ["professional", "Professional", "Long-form professional program"],
                ] as const).map(([value, label, helper]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCreateCategory(value)}
                    className={cn(
                      "rounded-2xl border p-4 text-left transition-colors",
                      createCategory === value
                        ? "border-primary/40 bg-primary/10 ring-1 ring-primary/20"
                        : "border-border/70 hover:border-primary/25 hover:bg-muted/50"
                    )}
                  >
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {createCategory === value ? (
                        <CheckCircle2 className="h-4 w-4 text-primary" />
                      ) : (
                        <Circle className="h-4 w-4 text-muted-foreground" />
                      )}
                      {label}
                    </span>
                    <span className="mt-2 block text-xs leading-5 text-muted-foreground">
                      {helper}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="border-t border-border/70 bg-muted/25 px-6 py-4">
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={() => void createAndOpen()} disabled={creating || !createTitle.trim()}>
              {creating ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="mr-2 h-4 w-4" />
              )}
              Create and open builder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

function StatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  helper: string;
  icon: typeof BookOpen;
  tone?: "default" | "primary" | "success";
}) {
  return (
    <div className="flex items-center gap-3 border-b border-border/70 px-4 py-3.5 last:border-b-0 sm:odd:border-r sm:[&:nth-last-child(-n+2)]:border-b-0 xl:border-b-0 xl:border-r xl:last:border-r-0">
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground",
          tone === "primary" && "bg-primary/10 text-primary",
          tone === "success" && "bg-emerald-500/10 text-emerald-500"
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="flex items-baseline gap-2">
          <p className="text-xl font-bold tabular-nums">{value}</p>
          <p className="truncate text-sm font-medium">{label}</p>
        </div>
        <p className="truncate text-xs text-muted-foreground">{helper}</p>
      </div>
    </div>
  );
}
