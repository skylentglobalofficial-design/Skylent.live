import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ProgramRow } from "./PlatformPrograms";

type ProgramStatus = "draft" | "published" | "archived";
type ProgramCategory = "skill" | "professional";
type ItemKind = "module" | "assignment" | "quiz";

type CurriculumItem = {
  key: string;
  kind: ItemKind;
  title: string;
  lessons: string[];
  open: boolean;
};

type FormState = {
  title: string;
  slug: string;
  shortDesc: string;
  description: string;
  icon: string;
  duration: string;
  projects: string;
  skills: string;
  status: ProgramStatus;
  category: ProgramCategory;
  thumbnailUrl: string;
  startingPrice: string;
  sortOrder: string;
  highlightsText: string;
  items: CurriculumItem[];
  plans: {
    planName: string;
    price: string;
    originalPrice: string;
    featuresText: string;
    isPopular: boolean;
  }[];
  certTitle: string;
  certDescription: string;
  certHighlightsText: string;
  brochureUrl: string;
  templateUrl: string;
};

type Selection =
  | { type: "settings" }
  | { type: "item"; index: number }
  | { type: "lesson"; itemIndex: number; lessonIndex: number };

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100);
}

function newKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyForm(): FormState {
  return {
    title: "",
    slug: "",
    shortDesc: "",
    description: "",
    icon: "BookOpen",
    duration: "",
    projects: "",
    skills: "",
    status: "draft",
    category: "skill",
    thumbnailUrl: "",
    startingPrice: "",
    sortOrder: "0",
    highlightsText: "",
    items: [],
    plans: [],
    certTitle: "",
    certDescription: "",
    certHighlightsText: "",
    brochureUrl: "",
    templateUrl: "",
  };
}

function programToForm(program: ProgramRow): FormState {
  return {
    title: program.title,
    slug: program.slug,
    shortDesc: program.shortDesc || "",
    description: program.description || "",
    icon: program.icon || "BookOpen",
    duration: program.duration || "",
    projects: program.projects || "",
    skills: (program.skills || []).join(", "),
    status: program.status,
    category: program.category,
    thumbnailUrl: program.thumbnailUrl || "",
    startingPrice:
      typeof program.startingPrice === "number"
        ? String(program.startingPrice)
        : "",
    sortOrder: String(program.sortOrder ?? 0),
    highlightsText: (program.highlights || []).join("\n"),
    items: (program.curriculum || []).map((m) => ({
      key: newKey(),
      kind: (m.kind as ItemKind) || "module",
      title: m.title,
      lessons: [...(m.lessons || [])],
      open: true,
    })),
    plans: (program.pricingPlans || []).map((p) => ({
      planName: p.planName,
      price: String(p.price ?? ""),
      originalPrice: p.originalPrice == null ? "" : String(p.originalPrice),
      featuresText: (p.features || []).join("\n"),
      isPopular: Boolean(p.isPopular),
    })),
    certTitle: program.certificate?.title || "",
    certDescription: program.certificate?.description || "",
    certHighlightsText: (program.certificate?.highlights || []).join("\n"),
    brochureUrl: program.certificate?.brochureUrl || "",
    templateUrl: program.certificate?.templateUrl || "",
  };
}

export default function PlatformProgramBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [selection, setSelection] = useState<Selection>({ type: "settings" });
  const [uploading, setUploading] = useState<"brochure" | "template" | null>(
    null
  );
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydrated = useRef(false);
  const formRef = useRef(form);
  formRef.current = form;

  const moduleCount = useMemo(
    () => form.items.filter((i) => i.kind === "module").length,
    [form.items]
  );
  const lessonCount = useMemo(
    () => form.items.reduce((n, i) => n + i.lessons.length, 0),
    [form.items]
  );

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      hydrated.current = false;
      const { data } = await api.get("/admin/programs");
      const list: ProgramRow[] = Array.isArray(data) ? data : [];
      const program = list.find((p) => p.id === id);
      if (!program) {
        toast.error("Program not found");
        navigate("/platform/programs", { replace: true });
        return;
      }
      setForm(programToForm(program));
      setSelection({ type: "settings" });
      // allow auto-save after first paint
      requestAnimationFrame(() => {
        hydrated.current = true;
      });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load program");
      navigate("/platform/programs", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    load();
  }, [load]);

  const buildPayload = useCallback((state: FormState) => {
    return {
      title: state.title.trim(),
      slug: state.slug.trim(),
      shortDesc: state.shortDesc.trim() || null,
      description: state.description.trim() || null,
      icon: state.icon.trim() || "BookOpen",
      duration: state.duration.trim() || null,
      projects: state.projects.trim() || null,
      skills: state.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      status: state.status,
      category: state.category,
      thumbnailUrl: state.thumbnailUrl.trim() || null,
      startingPrice:
        state.startingPrice === "" ? null : Number(state.startingPrice),
      sortOrder: Number(state.sortOrder) || 0,
      highlights: state.highlightsText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
      curriculum: state.items
        .map((item) => ({
          title: item.title.trim(),
          lessons: item.lessons.map((l) => l.trim()).filter(Boolean),
          kind: item.kind,
        }))
        .filter((m) => m.title),
      pricingPlans: state.plans
        .map((p) => ({
          planName: p.planName.trim(),
          price: Number(p.price) || 0,
          originalPrice:
            p.originalPrice === "" ? null : Number(p.originalPrice),
          features: p.featuresText
            .split("\n")
            .map((f) => f.trim())
            .filter(Boolean),
          isPopular: p.isPopular,
        }))
        .filter((p) => p.planName),
      certificate: {
        title: state.certTitle.trim() || undefined,
        description: state.certDescription.trim() || undefined,
        highlights: state.certHighlightsText
          .split("\n")
          .map((h) => h.trim())
          .filter(Boolean),
        brochureUrl: state.brochureUrl.trim() || null,
        templateUrl: state.templateUrl.trim() || null,
      },
    };
  }, []);

  const save = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!id) return;
      const state = formRef.current;
      if (!state.title.trim() || !state.slug.trim()) {
        if (!opts?.silent) toast.error("Title and slug are required");
        return;
      }
      setSaving(true);
      try {
        await api.patch(`/admin/programs/${id}`, buildPayload(state));
        if (!opts?.silent) toast.success("Program saved");
        await queryClient.invalidateQueries({ queryKey: ["courses"] });
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Save failed");
      } finally {
        setSaving(false);
      }
    },
    [buildPayload, id, queryClient]
  );

  // Debounced auto-save after edits
  useEffect(() => {
    if (!hydrated.current || !id) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      void save({ silent: true });
    }, 900);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [form, id, save]);

  const addItem = (kind: ItemKind) => {
    const defaults: Record<ItemKind, string> = {
      module: `Module ${moduleCount + 1}`,
      assignment: `Assignment ${form.items.filter((i) => i.kind === "assignment").length + 1}`,
      quiz: `Quiz ${form.items.filter((i) => i.kind === "quiz").length + 1}`,
    };
    const next: CurriculumItem = {
      key: newKey(),
      kind,
      title: defaults[kind],
      lessons: [],
      open: true,
    };
    setForm((c) => ({ ...c, items: [...c.items, next] }));
    setSelection({ type: "item", index: form.items.length });
  };

  const addLecture = (itemIndex: number) => {
    setForm((c) => {
      const items = [...c.items];
      const item = { ...items[itemIndex] };
      item.lessons = [...item.lessons, `Lecture ${item.lessons.length + 1}`];
      item.open = true;
      items[itemIndex] = item;
      return { ...c, items };
    });
    setSelection({
      type: "lesson",
      itemIndex,
      lessonIndex: form.items[itemIndex]?.lessons.length ?? 0,
    });
  };

  const removeItem = (index: number) => {
    setForm((c) => ({
      ...c,
      items: c.items.filter((_, i) => i !== index),
    }));
    setSelection({ type: "settings" });
  };

  const removeLesson = (itemIndex: number, lessonIndex: number) => {
    setForm((c) => {
      const items = [...c.items];
      const item = { ...items[itemIndex] };
      item.lessons = item.lessons.filter((_, i) => i !== lessonIndex);
      items[itemIndex] = item;
      return { ...c, items };
    });
    setSelection({ type: "item", index: itemIndex });
  };

  const uploadFile = async (
    file: File,
    field: "brochureUrl" | "templateUrl"
  ) => {
    try {
      setUploading(field === "brochureUrl" ? "brochure" : "template");
      const body = new FormData();
      body.append("file", file);
      const { data } = await api.post("/upload", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = data?.url || data?.data?.url || "";
      if (!url) throw new Error("No URL returned");
      setForm((c) => ({ ...c, [field]: url }));
      toast.success(
        field === "brochureUrl" ? "Brochure uploaded" : "Certificate uploaded"
      );
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Upload failed");
    } finally {
      setUploading(null);
    }
  };

  const breadcrumb = useMemo(() => {
    if (selection.type === "settings") return form.title || "Program";
    if (selection.type === "item") {
      const item = form.items[selection.index];
      return `${form.title || "Program"} › ${item?.title || "Item"}`;
    }
    const item = form.items[selection.itemIndex];
    const lesson = item?.lessons[selection.lessonIndex];
    return `${form.title || "Program"} › ${item?.title || "Module"} › ${lesson || "Lecture"}`;
  }, [form.items, form.title, selection]);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading builder…
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-3.5rem)] min-h-[560px] flex-col overflow-hidden bg-background md:h-[calc(100vh-0px)]">
      {/* Top bar */}
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="ghost" size="sm" className="shrink-0 px-2" asChild>
            <Link to="/platform/programs">← All Programs</Link>
          </Button>
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-medium text-muted-foreground">
              {breadcrumb}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {saving && (
            <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…
            </span>
          )}
          {!saving && hydrated.current && (
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Auto-saved
            </span>
          )}
          <Badge
            className={cn(
              "capitalize border-0",
              form.status === "published"
                ? "bg-orange-500 text-white hover:bg-orange-500"
                : "bg-muted text-muted-foreground hover:bg-muted"
            )}
          >
            {form.status === "published" ? "Published" : "Draft"}
          </Badge>
          <Button size="sm" onClick={() => save()} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Left curriculum rail */}
        <aside className="flex w-full max-w-[280px] shrink-0 flex-col border-r border-border/70 bg-card/40 sm:max-w-[300px]">
          <div className="border-b border-border/60 p-4">
            <button
              type="button"
              onClick={() => setSelection({ type: "settings" })}
              className={cn(
                "w-full rounded-xl px-2 py-1.5 text-left transition-colors",
                selection.type === "settings" && "bg-primary/10"
              )}
            >
              <p className="truncate text-base font-semibold">
                {form.title || "Untitled"}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {moduleCount} modules · {lessonCount} lessons
              </p>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-9 w-full justify-start gap-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Module / Assignment / Quiz
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuItem onClick={() => addItem("module")}>
                  <LayersIcon className="mr-2" /> Module
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => addItem("assignment")}>
                  <ClipboardList className="mr-2 h-4 w-4" /> Assignment
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => addItem("quiz")}>
                  <HelpCircle className="mr-2 h-4 w-4" /> Quiz
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex-1 space-y-0.5 overflow-y-auto p-2">
            {form.items.length === 0 && (
              <p className="px-2 py-6 text-center text-xs text-muted-foreground">
                Add a module to start building the curriculum.
              </p>
            )}
            {form.items.map((item, index) => {
              const isActive =
                (selection.type === "item" && selection.index === index) ||
                (selection.type === "lesson" && selection.itemIndex === index);
              const Icon =
                item.kind === "assignment"
                  ? ClipboardList
                  : item.kind === "quiz"
                    ? HelpCircle
                    : FileText;

              return (
                <div key={item.key} className="rounded-lg">
                  <div
                    className={cn(
                      "group flex items-center gap-1 rounded-lg px-1.5 py-1.5 text-sm",
                      isActive && selection.type === "item"
                        ? "bg-primary/15 text-foreground"
                        : "hover:bg-muted/60"
                    )}
                  >
                    {item.kind === "module" ? (
                      <button
                        type="button"
                        className="shrink-0 rounded p-0.5 text-muted-foreground hover:text-foreground"
                        onClick={() =>
                          setForm((c) => {
                            const items = [...c.items];
                            items[index] = {
                              ...items[index],
                              open: !items[index].open,
                            };
                            return { ...c, items };
                          })
                        }
                      >
                        {item.open ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : (
                      <Icon className="ml-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <button
                      type="button"
                      className="min-w-0 flex-1 truncate text-left font-medium"
                      onClick={() => setSelection({ type: "item", index })}
                    >
                      {item.title || "Untitled"}
                    </button>
                    <button
                      type="button"
                      className="shrink-0 rounded p-1 opacity-0 text-muted-foreground hover:text-destructive group-hover:opacity-100"
                      onClick={() => removeItem(index)}
                      title="Remove"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.kind === "module" && item.open && (
                    <div className="ml-5 space-y-0.5 border-l border-border/50 pl-2">
                      {item.lessons.map((lesson, li) => {
                        const active =
                          selection.type === "lesson" &&
                          selection.itemIndex === index &&
                          selection.lessonIndex === li;
                        return (
                          <div
                            key={`${item.key}-l-${li}`}
                            className={cn(
                              "group/lesson flex items-center gap-1 rounded-md px-2 py-1 text-xs",
                              active
                                ? "bg-primary/15"
                                : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                            )}
                          >
                            <button
                              type="button"
                              className="min-w-0 flex-1 truncate text-left"
                              onClick={() =>
                                setSelection({
                                  type: "lesson",
                                  itemIndex: index,
                                  lessonIndex: li,
                                })
                              }
                            >
                              {lesson || `Lecture ${li + 1}`}
                            </button>
                            <button
                              type="button"
                              className="opacity-0 group-hover/lesson:opacity-100"
                              onClick={() => removeLesson(index, li)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        className="flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                        onClick={() => addLecture(index)}
                      >
                        <Plus className="h-3 w-3" /> Add lecture…
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Main editor pane */}
        <main className="min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6 md:p-8">
            {selection.type === "settings" && (
              <ProgramSettingsPanel
                form={form}
                setForm={setForm}
                uploading={uploading}
                onUpload={uploadFile}
              />
            )}

            {selection.type === "item" && form.items[selection.index] && (
              <ItemEditor
                item={form.items[selection.index]}
                onChange={(patch) =>
                  setForm((c) => {
                    const items = [...c.items];
                    items[selection.index] = {
                      ...items[selection.index],
                      ...patch,
                    };
                    return { ...c, items };
                  })
                }
                onAddLecture={() => addLecture(selection.index)}
                onRemove={() => removeItem(selection.index)}
              />
            )}

            {selection.type === "lesson" &&
              form.items[selection.itemIndex] && (
                <LessonEditor
                  title={
                    form.items[selection.itemIndex].lessons[
                      selection.lessonIndex
                    ] || ""
                  }
                  moduleTitle={form.items[selection.itemIndex].title}
                  onChange={(title) =>
                    setForm((c) => {
                      const items = [...c.items];
                      const item = { ...items[selection.itemIndex] };
                      const lessons = [...item.lessons];
                      lessons[selection.lessonIndex] = title;
                      item.lessons = lessons;
                      items[selection.itemIndex] = item;
                      return { ...c, items };
                    })
                  }
                  onRemove={() =>
                    removeLesson(selection.itemIndex, selection.lessonIndex)
                  }
                />
              )}

            {/* Pricing section always available under settings scroll - shown only on settings */}
            {selection.type === "settings" && (
              <PricingSection form={form} setForm={setForm} />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function LayersIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("h-4 w-4", className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M12 2 2 7l10 5 10-5-10-5Z" />
      <path d="m2 17 10 5 10-5" />
      <path d="m2 12 10 5 10-5" />
    </svg>
  );
}

function ProgramSettingsPanel({
  form,
  setForm,
  uploading,
  onUpload,
}: {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  uploading: "brochure" | "template" | null;
  onUpload: (file: File, field: "brochureUrl" | "templateUrl") => void;
}) {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Program Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Edit metadata. Changes auto-save.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">
          <Input
            value={form.title}
            onChange={(e) => {
              const title = e.target.value;
              setForm((c) => ({
                ...c,
                title,
                // keep slug stable once set by user edits; only auto on empty-ish untitled
                slug:
                  c.slug.startsWith("program-") || !c.slug
                    ? slugify(title) || c.slug
                    : c.slug,
              }));
            }}
          />
        </Field>
        <Field label="Slug">
          <Input
            value={form.slug}
            onChange={(e) =>
              setForm((c) => ({ ...c, slug: slugify(e.target.value) }))
            }
          />
        </Field>
        <Field label="Category">
          <Select
            value={form.category}
            onValueChange={(v) =>
              setForm((c) => ({ ...c, category: v as ProgramCategory }))
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="skill">Skill</SelectItem>
              <SelectItem value="professional">Professional</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label="Duration">
          <Input
            placeholder="12 weeks"
            value={form.duration}
            onChange={(e) => setForm((c) => ({ ...c, duration: e.target.value }))}
          />
        </Field>
        <Field label="Price (₹)">
          <Input
            type="number"
            placeholder="9999"
            value={form.startingPrice}
            onChange={(e) =>
              setForm((c) => ({ ...c, startingPrice: e.target.value }))
            }
          />
        </Field>
        <Field label="Status">
          <Select
            value={form.status}
            onValueChange={(v) =>
              setForm((c) => ({ ...c, status: v as ProgramStatus }))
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
        </Field>
      </div>

      <Field label="Short Description">
        <Textarea
          rows={3}
          value={form.shortDesc}
          onChange={(e) => setForm((c) => ({ ...c, shortDesc: e.target.value }))}
        />
      </Field>

      <Field label="Full Description">
        <Textarea
          rows={5}
          value={form.description}
          onChange={(e) =>
            setForm((c) => ({ ...c, description: e.target.value }))
          }
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Skills (comma separated)">
          <Input
            placeholder="React, Node.js, SQL"
            value={form.skills}
            onChange={(e) => setForm((c) => ({ ...c, skills: e.target.value }))}
          />
        </Field>
        <Field label="Projects">
          <Input
            placeholder="4 projects"
            value={form.projects}
            onChange={(e) => setForm((c) => ({ ...c, projects: e.target.value }))}
          />
        </Field>
      </div>

      <Field label="What you will learn (one per line)">
        <Textarea
          rows={4}
          placeholder={"Build APIs\nDeploy with CI/CD"}
          value={form.highlightsText}
          onChange={(e) =>
            setForm((c) => ({ ...c, highlightsText: e.target.value }))
          }
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <UploadZone
          label="Brochure (PDF)"
          url={form.brochureUrl}
          uploading={uploading === "brochure"}
          accept=".pdf,application/pdf"
          onFile={(f) => onUpload(f, "brochureUrl")}
          onClear={() => setForm((c) => ({ ...c, brochureUrl: "" }))}
        />
        <UploadZone
          label="Certificate Template"
          url={form.templateUrl}
          uploading={uploading === "template"}
          accept=".pdf,image/*"
          onFile={(f) => onUpload(f, "templateUrl")}
          onClear={() => setForm((c) => ({ ...c, templateUrl: "" }))}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Thumbnail URL">
          <Input
            value={form.thumbnailUrl}
            onChange={(e) =>
              setForm((c) => ({ ...c, thumbnailUrl: e.target.value }))
            }
          />
        </Field>
        <Field label="Sort order">
          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) =>
              setForm((c) => ({ ...c, sortOrder: e.target.value }))
            }
          />
        </Field>
      </div>

      <div className="space-y-3 rounded-xl border border-border/70 p-4">
        <p className="text-sm font-semibold">Certificate copy</p>
        <Field label="Certificate title">
          <Input
            value={form.certTitle}
            onChange={(e) =>
              setForm((c) => ({ ...c, certTitle: e.target.value }))
            }
          />
        </Field>
        <Field label="Certificate description">
          <Textarea
            rows={3}
            value={form.certDescription}
            onChange={(e) =>
              setForm((c) => ({ ...c, certDescription: e.target.value }))
            }
          />
        </Field>
        <Field label="Certificate highlights (one per line)">
          <Textarea
            rows={3}
            value={form.certHighlightsText}
            onChange={(e) =>
              setForm((c) => ({ ...c, certHighlightsText: e.target.value }))
            }
          />
        </Field>
      </div>
    </section>
  );
}

function PricingSection({
  form,
  setForm,
}: {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
}) {
  return (
    <section className="space-y-4 border-t border-border/60 pt-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Pricing plans</h2>
          <p className="text-sm text-muted-foreground">
            Optional plans shown on the public program page.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            setForm((c) => ({
              ...c,
              plans: [
                ...c.plans,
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
      {form.plans.length === 0 && (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          No plans yet — optional.
        </p>
      )}
      {form.plans.map((plan, index) => (
        <div
          key={index}
          className="space-y-3 rounded-xl border border-border/70 p-4"
        >
          <div className="flex justify-between">
            <Label>Plan {index + 1}</Label>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() =>
                setForm((c) => ({
                  ...c,
                  plans: c.plans.filter((_, i) => i !== index),
                }))
              }
            >
              Remove
            </Button>
          </div>
          <Input
            placeholder="Plan name"
            value={plan.planName}
            onChange={(e) =>
              setForm((c) => {
                const plans = [...c.plans];
                plans[index] = { ...plans[index], planName: e.target.value };
                return { ...c, plans };
              })
            }
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              type="number"
              placeholder="Price"
              value={plan.price}
              onChange={(e) =>
                setForm((c) => {
                  const plans = [...c.plans];
                  plans[index] = { ...plans[index], price: e.target.value };
                  return { ...c, plans };
                })
              }
            />
            <Input
              type="number"
              placeholder="Original price"
              value={plan.originalPrice}
              onChange={(e) =>
                setForm((c) => {
                  const plans = [...c.plans];
                  plans[index] = {
                    ...plans[index],
                    originalPrice: e.target.value,
                  };
                  return { ...c, plans };
                })
              }
            />
          </div>
          <Textarea
            rows={2}
            placeholder={"Feature one\nFeature two"}
            value={plan.featuresText}
            onChange={(e) =>
              setForm((c) => {
                const plans = [...c.plans];
                plans[index] = {
                  ...plans[index],
                  featuresText: e.target.value,
                };
                return { ...c, plans };
              })
            }
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={plan.isPopular}
              onChange={(e) =>
                setForm((c) => {
                  const plans = [...c.plans];
                  plans[index] = {
                    ...plans[index],
                    isPopular: e.target.checked,
                  };
                  return { ...c, plans };
                })
              }
            />
            Mark as popular
          </label>
        </div>
      ))}
    </section>
  );
}

function ItemEditor({
  item,
  onChange,
  onAddLecture,
  onRemove,
}: {
  item: CurriculumItem;
  onChange: (patch: Partial<CurriculumItem>) => void;
  onAddLecture: () => void;
  onRemove: () => void;
}) {
  const kindLabel =
    item.kind === "assignment"
      ? "Assignment"
      : item.kind === "quiz"
        ? "Quiz"
        : "Module";

  return (
    <section className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {kindLabel} settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.kind === "module"
              ? "Rename the module and manage lectures from the left panel."
              : "Rename this item. Content details can be expanded later."}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="mr-1 h-4 w-4" /> Remove
        </Button>
      </div>
      <Field label="Title">
        <Input
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </Field>
      {item.kind === "module" && (
        <div className="rounded-xl border border-border/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium">
              Lectures ({item.lessons.length})
            </p>
            <Button size="sm" variant="outline" onClick={onAddLecture}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Add lecture
            </Button>
          </div>
          {item.lessons.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No lectures yet. Use “+ Add lecture…” in the sidebar.
            </p>
          ) : (
            <ul className="space-y-2">
              {item.lessons.map((l, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-border/50 px-3 py-2 text-sm"
                >
                  {l || `Lecture ${i + 1}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function LessonEditor({
  title,
  moduleTitle,
  onChange,
  onRemove,
}: {
  title: string;
  moduleTitle: string;
  onChange: (title: string) => void;
  onRemove: () => void;
}) {
  return (
    <section className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {moduleTitle}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">Lecture</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Rename this lecture. Video / material linking can be added next.
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="mr-1 h-4 w-4" /> Remove
        </Button>
      </div>
      <Field label="Lecture title">
        <Input value={title} onChange={(e) => onChange(e.target.value)} />
      </Field>
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function UploadZone({
  label,
  url,
  uploading,
  accept,
  onFile,
  onClear,
}: {
  label: string;
  url: string;
  uploading: boolean;
  accept: string;
  onFile: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/80 bg-muted/20 px-4 py-6 text-center transition-colors hover:border-primary/40 hover:bg-muted/30",
          url && "border-solid border-primary/30"
        )}
      >
        {uploading ? (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        ) : (
          <Upload className="h-6 w-6 text-muted-foreground" />
        )}
        <span className="text-sm text-muted-foreground">
          {url ? "Replace file" : `Upload ${label.toLowerCase()}`}
        </span>
        {url && (
          <span className="max-w-full truncate text-xs text-primary underline">
            {url}
          </span>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
      {url && (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          Clear
        </Button>
      )}
    </div>
  );
}
