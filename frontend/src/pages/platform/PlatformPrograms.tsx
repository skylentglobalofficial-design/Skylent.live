import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, Loader2, Plus, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ProgramStatus = "draft" | "published" | "archived";
type ProgramCategory = "skill" | "professional";

type CurriculumModuleForm = { title: string; lessonsText: string };
type PricingPlanForm = {
  planName: string;
  price: string;
  originalPrice: string;
  featuresText: string;
  isPopular: boolean;
};

type ProgramRow = {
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
  curriculum?: { title: string; lessons: string[] }[] | null;
  certificate?: {
    title?: string;
    description?: string;
    highlights?: string[];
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

type EditorTab = "basics" | "overview" | "curriculum" | "pricing" | "certificate";

const emptyForm = {
  title: "",
  slug: "",
  shortDesc: "",
  description: "",
  icon: "BookOpen",
  duration: "",
  projects: "",
  skills: "",
  status: "draft" as ProgramStatus,
  category: "skill" as ProgramCategory,
  thumbnailUrl: "",
  startingPrice: "",
  sortOrder: "0",
  highlightsText: "",
  modules: [] as CurriculumModuleForm[],
  plans: [] as PricingPlanForm[],
  certTitle: "",
  certDescription: "",
  certHighlightsText: "",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

function statusVariant(status: ProgramStatus): "default" | "secondary" | "outline" {
  if (status === "published") return "default";
  if (status === "archived") return "secondary";
  return "outline";
}

export default function PlatformPrograms() {
  const queryClient = useQueryClient();
  const [programs, setPrograms] = useState<ProgramRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ProgramRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTab>("basics");

  const publishedCount = useMemo(
    () => programs.filter((program) => program.status === "published").length,
    [programs]
  );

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

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setEditorTab("basics");
    setFormOpen(true);
  };

  const openEdit = (program: ProgramRow) => {
    setEditing(program);
    setEditorTab("basics");
    setForm({
      title: program.title,
      slug: program.slug,
      shortDesc: program.shortDesc || "",
      description: program.description || "",
      icon: program.icon || "BookOpen",
      duration: program.duration || "",
      projects: program.projects || "",
      skills: program.skills.join(", "),
      status: program.status,
      category: program.category,
      thumbnailUrl: program.thumbnailUrl || "",
      startingPrice:
        typeof program.startingPrice === "number" ? String(program.startingPrice) : "",
      sortOrder: String(program.sortOrder ?? 0),
      highlightsText: (program.highlights || []).join("\n"),
      modules: (program.curriculum || []).map((m) => ({
        title: m.title,
        lessonsText: (m.lessons || []).join("\n"),
      })),
      plans: (program.pricingPlans || []).map((p) => ({
        planName: p.planName,
        price: String(p.price ?? ""),
        originalPrice:
          p.originalPrice == null ? "" : String(p.originalPrice),
        featuresText: (p.features || []).join("\n"),
        isPopular: Boolean(p.isPopular),
      })),
      certTitle: program.certificate?.title || "",
      certDescription: program.certificate?.description || "",
      certHighlightsText: (program.certificate?.highlights || []).join("\n"),
    });
    setFormOpen(true);
  };

  const payloadFromForm = () => ({
    title: form.title.trim(),
    slug: form.slug.trim(),
    shortDesc: form.shortDesc.trim() || null,
    description: form.description.trim() || null,
    icon: form.icon.trim() || "BookOpen",
    duration: form.duration.trim() || null,
    projects: form.projects.trim() || null,
    skills: form.skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),
    status: form.status,
    category: form.category,
    thumbnailUrl: form.thumbnailUrl.trim() || null,
    startingPrice: form.startingPrice === "" ? null : Number(form.startingPrice),
    sortOrder: Number(form.sortOrder) || 0,
    highlights: form.highlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
    curriculum: form.modules
      .map((m) => ({
        title: m.title.trim(),
        lessons: m.lessonsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      }))
      .filter((m) => m.title),
    pricingPlans: form.plans
      .map((p) => ({
        planName: p.planName.trim(),
        price: Number(p.price) || 0,
        originalPrice: p.originalPrice === "" ? null : Number(p.originalPrice),
        features: p.featuresText
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean),
        isPopular: p.isPopular,
      }))
      .filter((p) => p.planName),
    certificate: {
      title: form.certTitle.trim() || undefined,
      description: form.certDescription.trim() || undefined,
      highlights: form.certHighlightsText
        .split("\n")
        .map((h) => h.trim())
        .filter(Boolean),
    },
  });

  const saveProgram = async () => {
    if (!form.title.trim() || !form.slug.trim()) {
      toast.error("Title and slug are required");
      return;
    }

    setSaving(true);
    try {
      const payload = payloadFromForm();
      if (editing) {
        await api.patch(`/admin/programs/${editing.id}`, payload);
        toast.success("Program updated");
      } else {
        await api.post("/admin/programs", payload);
        toast.success("Program created");
      }
      setFormOpen(false);
      await refreshPrograms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (program: ProgramRow, status: ProgramStatus) => {
    try {
      await api.patch(`/admin/programs/${program.id}`, { status });
      toast.success(status === "published" ? "Program published" : "Program updated");
      await refreshPrograms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Status update failed");
    }
  };

  const renderActions = (program: ProgramRow, fullWidth = false) => (
    <div
      className={
        fullWidth
          ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
          : "flex flex-wrap justify-end gap-2"
      }
    >
      {program.status !== "published" ? (
        <Button
          size="sm"
          className={fullWidth ? "w-full min-h-10" : undefined}
          onClick={() => setStatus(program, "published")}
        >
          Publish
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className={fullWidth ? "w-full min-h-10" : undefined}
          onClick={() => setStatus(program, "draft")}
        >
          Unpublish
        </Button>
      )}
      <Button
        size="sm"
        variant="secondary"
        className={fullWidth ? "w-full min-h-10 sm:col-span-2" : undefined}
        onClick={() => openEdit(program)}
      >
        Edit
      </Button>
    </div>
  );

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Programs</h1>
          <p className="text-sm text-muted-foreground sm:text-base">
            Manage the public programs shown on the /programs page.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <Button
            variant="outline"
            className="w-full min-h-10 sm:w-auto"
            onClick={loadPrograms}
            disabled={loading}
          >
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button className="w-full min-h-10 sm:w-auto" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New program
          </Button>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-1 xs:grid-cols-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Total programs</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{programs.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Published</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{publishedCount}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Drafts</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">
            {programs.filter((program) => program.status === "draft").length}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <BookOpen className="h-5 w-5 shrink-0" /> Public catalog
          </CardTitle>
          <CardDescription>
            Published rows appear on the public program catalogue. Drafts stay hidden.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading programs
            </div>
          ) : programs.length === 0 ? (
            <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground sm:p-8">
              No programs yet. Create one, fill the card details, then publish it.
            </div>
          ) : (
            <>
              {/* Mobile: stacked cards so Publish / Unpublish never clip off-screen */}
              <div className="space-y-3 md:hidden">
                {programs.map((program) => (
                  <div
                    key={program.id}
                    className="rounded-xl border border-border bg-card p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold leading-snug break-words">{program.title}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground break-all">
                          /{program.slug}
                        </p>
                      </div>
                      <Badge variant={statusVariant(program.status)} className="shrink-0 capitalize">
                        {program.status}
                      </Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                      <div>
                        <span className="block text-[11px] uppercase tracking-wide opacity-70">
                          Category
                        </span>
                        <span className="capitalize text-foreground">{program.category}</span>
                      </div>
                      <div>
                        <span className="block text-[11px] uppercase tracking-wide opacity-70">
                          Duration
                        </span>
                        <span className="text-foreground">{program.duration || "Not set"}</span>
                      </div>
                      <div className="col-span-2">
                        <span className="block text-[11px] uppercase tracking-wide opacity-70">
                          Price
                        </span>
                        <span className="text-foreground">
                          {typeof program.startingPrice === "number"
                            ? `₹${program.startingPrice.toLocaleString("en-IN")}`
                            : "Enquire"}
                        </span>
                      </div>
                    </div>
                    <div className="mt-4 border-t border-border pt-3">
                      {renderActions(program, true)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop / tablet: table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Program</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Duration</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right min-w-[200px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {programs.map((program) => (
                      <TableRow key={program.id}>
                        <TableCell>
                          <div className="font-medium">{program.title}</div>
                          <div className="text-xs text-muted-foreground">/{program.slug}</div>
                        </TableCell>
                        <TableCell className="capitalize">{program.category}</TableCell>
                        <TableCell>{program.duration || "Not set"}</TableCell>
                        <TableCell>
                          {typeof program.startingPrice === "number"
                            ? `₹${program.startingPrice.toLocaleString("en-IN")}`
                            : "Enquire"}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant(program.status)}>{program.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {renderActions(program, false)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[92vh] w-[calc(100vw-1rem)] max-w-3xl overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit program" : "Create program"}</DialogTitle>
            <DialogDescription>
              Basics appear on the /programs card. Overview, curriculum, pricing and certificate
              power the public explore page tabs.
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-1 overflow-x-auto border-b border-border pb-2">
            {(
              [
                ["basics", "Basics"],
                ["overview", "Overview"],
                ["curriculum", "Curriculum"],
                ["pricing", "Pricing"],
                ["certificate", "Certificate"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setEditorTab(key)}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  editorTab === key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground hover:bg-muted"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 py-2">
            {editorTab === "basics" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Title</Label>
                    <Input
                      value={form.title}
                      onChange={(event) => {
                        const title = event.target.value;
                        setForm((current) => ({
                          ...current,
                          title,
                          slug: editing ? current.slug : slugify(title),
                        }));
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Slug</Label>
                    <Input
                      value={form.slug}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          slug: slugify(event.target.value),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Short description</Label>
                  <Textarea
                    value={form.shortDesc}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, shortDesc: event.target.value }))
                    }
                    rows={2}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Full description</Label>
                  <Textarea
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, description: event.target.value }))
                    }
                    rows={4}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Status</Label>
                    <Select
                      value={form.status}
                      onValueChange={(value) =>
                        setForm((current) => ({
                          ...current,
                          status: value as ProgramStatus,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="published">Published</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={form.category}
                      onValueChange={(value) =>
                        setForm((current) => ({
                          ...current,
                          category: value as ProgramCategory,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="skill">Certification</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Sort order</Label>
                    <Input
                      type="number"
                      value={form.sortOrder}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          sortOrder: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Duration</Label>
                    <Input
                      placeholder="12 weeks"
                      value={form.duration}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          duration: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Projects</Label>
                    <Input
                      placeholder="4 projects"
                      value={form.projects}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          projects: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Starting price</Label>
                    <Input
                      type="number"
                      placeholder="14999"
                      value={form.startingPrice}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          startingPrice: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Icon name</Label>
                    <Input
                      placeholder="BookOpen"
                      value={form.icon}
                      onChange={(event) =>
                        setForm((current) => ({ ...current, icon: event.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Thumbnail URL</Label>
                    <Input
                      value={form.thumbnailUrl}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          thumbnailUrl: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Skills</Label>
                  <Input
                    placeholder="React, Node.js, PostgreSQL"
                    value={form.skills}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, skills: event.target.value }))
                    }
                  />
                  <p className="text-xs text-muted-foreground">Separate skills with commas.</p>
                </div>
              </>
            )}

            {editorTab === "overview" && (
              <div className="space-y-1.5">
                <Label>What you will learn (one bullet per line)</Label>
                <Textarea
                  value={form.highlightsText}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      highlightsText: event.target.value,
                    }))
                  }
                  rows={8}
                  placeholder={"Build production-ready APIs\nDeploy with Docker & CI/CD"}
                />
                <p className="text-xs text-muted-foreground">
                  Shown on the program Overview tab.
                </p>
              </div>
            )}

            {editorTab === "curriculum" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    Modules and lessons for the Curriculum tab.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        modules: [
                          ...current.modules,
                          { title: "", lessonsText: "" },
                        ],
                      }))
                    }
                  >
                    <Plus className="mr-1 h-4 w-4" /> Module
                  </Button>
                </div>
                {form.modules.length === 0 && (
                  <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
                    No modules yet. Add modules so the explore page shows a curriculum.
                  </p>
                )}
                {form.modules.map((mod, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-xl border border-border p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Label>Module {index + 1}</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            modules: current.modules.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                    <Input
                      placeholder="Module title"
                      value={mod.title}
                      onChange={(event) =>
                        setForm((current) => {
                          const modules = [...current.modules];
                          modules[index] = {
                            ...modules[index],
                            title: event.target.value,
                          };
                          return { ...current, modules };
                        })
                      }
                    />
                    <Textarea
                      placeholder={"Lesson 1 title\nLesson 2 title\nLesson 3 title"}
                      value={mod.lessonsText}
                      rows={4}
                      onChange={(event) =>
                        setForm((current) => {
                          const modules = [...current.modules];
                          modules[index] = {
                            ...modules[index],
                            lessonsText: event.target.value,
                          };
                          return { ...current, modules };
                        })
                      }
                    />
                    <p className="text-xs text-muted-foreground">One lesson title per line.</p>
                  </div>
                ))}
              </div>
            )}

            {editorTab === "pricing" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">
                    Learning plans on the Overview tab. Leave empty to use defaults.
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        plans: [
                          ...current.plans,
                          {
                            planName: "",
                            price: "",
                            originalPrice: "",
                            featuresText: "",
                            isPopular: false,
                          },
                        ],
                      }))
                    }
                  >
                    <Plus className="mr-1 h-4 w-4" /> Plan
                  </Button>
                </div>
                {form.plans.map((plan, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-xl border border-border p-3 sm:p-4"
                  >
                    <div className="flex items-center justify-between">
                      <Label>Plan {index + 1}</Label>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            plans: current.plans.filter((_, i) => i !== index),
                          }))
                        }
                      >
                        Remove
                      </Button>
                    </div>
                    <Input
                      placeholder="Plan name"
                      value={plan.planName}
                      onChange={(event) =>
                        setForm((current) => {
                          const plans = [...current.plans];
                          plans[index] = {
                            ...plans[index],
                            planName: event.target.value,
                          };
                          return { ...current, plans };
                        })
                      }
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Price (₹)</Label>
                        <Input
                          type="number"
                          value={plan.price}
                          onChange={(event) =>
                            setForm((current) => {
                              const plans = [...current.plans];
                              plans[index] = {
                                ...plans[index],
                                price: event.target.value,
                              };
                              return { ...current, plans };
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Original price (optional)</Label>
                        <Input
                          type="number"
                          value={plan.originalPrice}
                          onChange={(event) =>
                            setForm((current) => {
                              const plans = [...current.plans];
                              plans[index] = {
                                ...plans[index],
                                originalPrice: event.target.value,
                              };
                              return { ...current, plans };
                            })
                          }
                        />
                      </div>
                    </div>
                    <Textarea
                      placeholder={"Feature one\nFeature two"}
                      value={plan.featuresText}
                      rows={3}
                      onChange={(event) =>
                        setForm((current) => {
                          const plans = [...current.plans];
                          plans[index] = {
                            ...plans[index],
                            featuresText: event.target.value,
                          };
                          return { ...current, plans };
                        })
                      }
                    />
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={plan.isPopular}
                        onChange={(event) =>
                          setForm((current) => {
                            const plans = [...current.plans];
                            plans[index] = {
                              ...plans[index],
                              isPopular: event.target.checked,
                            };
                            return { ...current, plans };
                          })
                        }
                      />
                      Mark as popular / job-ready
                    </label>
                  </div>
                ))}
              </div>
            )}

            {editorTab === "certificate" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Certificate title</Label>
                  <Input
                    placeholder="Certificate of completion"
                    value={form.certTitle}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        certTitle: event.target.value,
                      }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Certificate description</Label>
                  <Textarea
                    value={form.certDescription}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        certDescription: event.target.value,
                      }))
                    }
                    rows={4}
                    placeholder="Explain when learners earn the certificate..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Certificate highlights (one per line)</Label>
                  <Textarea
                    value={form.certHighlightsText}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        certHighlightsText: event.target.value,
                      }))
                    }
                    rows={4}
                    placeholder={"Unique verification ID\nShareable credential"}
                  />
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              variant="outline"
              className="w-full min-h-10 sm:w-auto"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button className="w-full min-h-10 sm:w-auto" onClick={saveProgram} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save program"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
