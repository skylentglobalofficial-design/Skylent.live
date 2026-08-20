import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  ClipboardList,
  Eye,
  ExternalLink,
  FileText,
  FlaskConical,
  HelpCircle,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Video as VideoIcon,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/components/ui/date-time-picker";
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
import { cn } from "@/lib/utils";
import {
  cleanUploadUrl,
  ingestProgramVideo,
  isMuxVideo,
  isStoredAsset,
  notifyUploadsNotConfigured,
  uploadProgramAsset,
  uploadProgramVideo,
  createProgramLessonPreview,
} from "@/lib/uploads";
import type { ProgramRow } from "./PlatformPrograms";

type ConfirmState =
  | { kind: "publish" }
  | { kind: "unpublish" }
  | { kind: "delete-item"; index: number; title: string }
  | {
      kind: "delete-lesson";
      itemIndex: number;
      lessonIndex: number;
      title: string;
    };

type ProgramStatus = "draft" | "published" | "archived";
/** Stored as skill | professional; UI shows Certification | Professional */
type ProgramCategory = "skill" | "professional";
type ItemKind = "module" | "assignment" | "quiz" | "lab";

type LessonLink = { label: string; url: string };

type LessonForm = {
  title: string;
  description: string;
  videoUrl: string;
  resourceUrl: string;
  duration: string;
  links: LessonLink[];
};

type QuizQuestionForm = {
  prompt: string;
  optionsText: string; // one option per line
  correctAnswer: string;
};

function newItemId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return newKey();
}

type CurriculumItem = {
  id: string;
  key: string;
  kind: ItemKind;
  title: string;
  lessons: LessonForm[];
  open: boolean;
  /** Assignment / quiz content */
  description: string;
  instructions: string;
  resourceUrl: string;
  videoUrl: string;
  duration: string;
  dueDate: string;
  timeLimit: string;
  passingScore: string;
  maxAttempts: string;
  maxMarks: string;
  links: LessonLink[];
  questions: QuizQuestionForm[];
  labId: string;
  labLanguage: "PYTHON" | "SQL";
  starterCode: string;
  datasetText: string;
  checksText: string;
  difficulty: string;
  required: boolean;
  points: string;
};

function emptyLesson(title = "Lecture 1"): LessonForm {
  return {
    title,
    description: "",
    videoUrl: "",
    resourceUrl: "",
    duration: "",
    links: [],
  };
}

function emptyQuestion(prompt = ""): QuizQuestionForm {
  return { prompt, optionsText: "", correctAnswer: "" };
}

function emptyItemContent() {
  return {
    description: "",
    instructions: "",
    resourceUrl: "",
    videoUrl: "",
    duration: "",
    dueDate: "",
    timeLimit: "",
    passingScore: "",
    maxAttempts: "",
    maxMarks: "",
    links: [] as LessonLink[],
    questions: [] as QuizQuestionForm[],
    labId: "",
    labLanguage: "PYTHON" as const,
    starterCode: "",
    datasetText: "",
    checksText: "",
    difficulty: "beginner",
    required: false,
    points: "100",
  };
}

function normalizeLinks(raw: unknown): LessonLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((link) => {
      if (!link || typeof link !== "object") {
        if (typeof link === "string" && link.trim()) {
          return { label: "", url: link.trim() };
        }
        return null;
      }
      const lr = link as Record<string, unknown>;
      return {
        label: String(lr.label || ""),
        url: String(lr.url || ""),
      };
    })
    .filter(Boolean) as LessonLink[];
}

function normalizeQuestions(raw: unknown): QuizQuestionForm[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q) => {
      if (typeof q === "string") {
        return emptyQuestion(q.trim());
      }
      if (!q || typeof q !== "object") return null;
      const row = q as Record<string, unknown>;
      const prompt = String(row.prompt || row.question || "").trim();
      if (!prompt) return null;
      const options = Array.isArray(row.options)
        ? row.options.map((o) => String(o || "").trim()).filter(Boolean)
        : [];
      return {
        prompt,
        optionsText: options.join("\n"),
        correctAnswer: String(row.correctAnswer || ""),
      };
    })
    .filter(Boolean) as QuizQuestionForm[];
}

function normalizeLesson(raw: unknown): LessonForm {
  if (typeof raw === "string") {
    return emptyLesson(raw.trim() || "Lecture");
  }
  if (!raw || typeof raw !== "object") return emptyLesson("Lecture");
  const row = raw as Record<string, unknown>;
  return {
    title: String(row.title || "").trim() || "Lecture",
    description: String(row.description || ""),
    videoUrl: String(row.videoUrl || ""),
    resourceUrl: cleanUploadUrl(row.resourceUrl),
    duration: String(row.duration || ""),
    links: normalizeLinks(row.links),
  };
}

function moduleCountOf(items: CurriculumItem[]) {
  // Treat missing kind as module (legacy curriculum)
  return items.filter((i) => !i.kind || i.kind === "module").length;
}

type FormState = {
  title: string;
  slug: string;
  shortDesc: string;
  description: string;
  icon: string;
  duration: string;
  projects: string;
  skills: string[];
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
    showOnCatalog: boolean;
    includedItemIds: string[];
  }[];
  certTitle: string;
  certDescription: string;
  certHighlightsText: string;
  brochureUrl: string;
  templateUrl: string;
};

const AUTO_SAVE_DELAY_MS = 1_200;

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

function numberOrUndefined(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function jsonOrUndefined(value: string) {
  if (!value.trim()) return undefined;
  try { return JSON.parse(value); } catch { return undefined; }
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
    skills: [],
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
  const items = (program.curriculum || []).map((m) => {
    const row = m as Record<string, unknown>;
    const id =
      typeof row.id === "string" && row.id.trim() ? row.id.trim() : newItemId();
    return {
      id,
      key: id,
      kind: (m.kind as ItemKind) || "module",
      title: m.title,
      lessons: (m.lessons || []).map(normalizeLesson),
      open: true,
      description: String(row.description || ""),
      instructions: String(row.instructions || ""),
      resourceUrl: cleanUploadUrl(row.resourceUrl),
      videoUrl: String(row.videoUrl || ""),
      duration: String(row.duration || ""),
      dueDate: String(row.dueDate || ""),
      timeLimit: String(row.timeLimit ?? row.duration ?? ""),
      passingScore: String(row.passingScore ?? ""),
      maxAttempts: String(row.maxAttempts ?? ""),
      maxMarks:
        row.maxMarks != null && row.maxMarks !== ""
          ? String(row.maxMarks)
          : "",
      links: normalizeLinks(row.links),
      questions: normalizeQuestions(row.questions),
      labId: String(row.labId || ""),
      labLanguage: (row.labLanguage === "SQL" ? "SQL" : "PYTHON") as "PYTHON" | "SQL",
      starterCode: String(row.starterCode || ""),
      datasetText: row.datasetDefinition ? JSON.stringify(row.datasetDefinition, null, 2) : "",
      checksText: row.visibleChecks ? JSON.stringify(row.visibleChecks, null, 2) : "",
      difficulty: String(row.difficulty || "beginner"),
      required: Boolean(row.required),
      points: String(row.points ?? "100"),
    };
  });
  const allItemIds = items.map((item) => item.id);
  return {
    title: program.title,
    slug: program.slug,
    shortDesc: program.shortDesc || "",
    description: program.description || "",
    icon: program.icon || "BookOpen",
    duration: program.duration || "",
    projects: program.projects || "",
    skills: [...(program.skills || [])],
    status: program.status,
    category: program.category,
    thumbnailUrl: program.thumbnailUrl || "",
    startingPrice:
      typeof program.startingPrice === "number"
        ? String(program.startingPrice)
        : "",
    sortOrder: String(program.sortOrder ?? 0),
    highlightsText: (program.highlights || []).join("\n"),
    items,
    plans: (() => {
      const plans = (program.pricingPlans || []).map((p) => ({
        planName: p.planName,
        price: String(p.price ?? ""),
        originalPrice: p.originalPrice == null ? "" : String(p.originalPrice),
        featuresText: (p.features || []).join("\n"),
        isPopular: Boolean(p.isPopular),
        showOnCatalog: Boolean(p.showOnCatalog),
        includedItemIds: Array.isArray(p.includedItemIds)
          ? p.includedItemIds.filter((id) => allItemIds.includes(id))
          : [...allItemIds],
      }));
      if (plans.length > 0 && !plans.some((plan) => plan.showOnCatalog)) {
        const popularIndex = plans.findIndex((plan) => plan.isPopular);
        const catalogIndex = popularIndex >= 0 ? popularIndex : 0;
        return plans.map((plan, index) => ({
          ...plan,
          showOnCatalog: index === catalogIndex,
        }));
      }
      return plans;
    })(),
    certTitle: program.certificate?.title || "",
    certDescription: program.certificate?.description || "",
    certHighlightsText: (program.certificate?.highlights || []).join("\n"),
    brochureUrl: cleanUploadUrl(program.certificate?.brochureUrl),
    templateUrl: cleanUploadUrl(program.certificate?.templateUrl),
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
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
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
  const setupSteps = useMemo(
    () => [
      {
        label: "Program details",
        helper: "Title and description",
        complete: Boolean(form.title.trim() && form.shortDesc.trim()),
      },
      {
        label: "Curriculum",
        helper: `${moduleCount} modules · ${lessonCount} lessons`,
        complete: moduleCount > 0 && lessonCount > 0,
      },
      {
        label: "Pricing",
        helper: `${form.plans.filter((plan) => plan.planName.trim()).length} plans`,
        complete: form.plans.some((plan) => plan.planName.trim()),
      },
    ],
    [form.plans, form.shortDesc, form.title, lessonCount, moduleCount]
  );
  const setupPercentage = Math.round(
    (setupSteps.filter((step) => step.complete).length / setupSteps.length) * 100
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
      setEditingItemIndex(null);
      setRenameDraft("");
      // allow auto-save after first paint
      requestAnimationFrame(() => {
        hydrated.current = true;
      });
    } catch (error: unknown) {
      const message =
        error && typeof error === "object" && "response" in error
          ? (error as { response?: { data?: { message?: string } } }).response
              ?.data?.message
          : undefined;
      toast.error(message || "Failed to load program");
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
      slug: state.slug.trim() || slugify(state.title) || `program-${Date.now().toString(36)}`,
      shortDesc: state.shortDesc.trim() || null,
      description: state.description.trim() || null,
      icon: state.icon.trim() || "BookOpen",
      duration: state.duration.trim() || null,
      projects: state.projects.trim() || null, // kept in API for legacy; not shown in admin UI
      skills: state.skills.map((s) => s.trim()).filter(Boolean),
      status: state.status,
      category: state.category,
      // Only send a real http(s) URL; incomplete text while typing is stored as null
      thumbnailUrl: (() => {
        const t = state.thumbnailUrl.trim();
        if (!t) return null;
        if (/^https?:\/\//i.test(t)) return t;
        return null;
      })(),
      // Catalogue “from” price = cheapest pricing plan (no separate price field)
      startingPrice: (() => {
        const prices = state.plans
          .filter((p) => p.planName.trim())
          .map((p) => Number(p.price))
          .filter((n) => Number.isFinite(n) && n >= 0);
        return prices.length ? Math.min(...prices) : null;
      })(),
      sortOrder: Number(state.sortOrder) || 0,
      highlights: state.highlightsText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean),
      curriculum: state.items
        .map((item) => {
          const links = item.links
            .map((link) => ({
              label: link.label.trim() || undefined,
              url: link.url.trim(),
            }))
            .filter((link) => link.url);
          const base = {
            id: item.id,
            title: item.title.trim(),
            kind: item.kind,
            lessons:
              item.kind === "module"
                ? item.lessons
                    .map((l) => ({
                      title: l.title.trim(),
                      description: l.description.trim() || undefined,
                      videoUrl: l.videoUrl.trim() || undefined,
                      resourceUrl: cleanUploadUrl(l.resourceUrl) || undefined,
                      duration: l.duration.trim() || undefined,
                      links: l.links
                        .map((link) => ({
                          label: link.label.trim() || undefined,
                          url: link.url.trim(),
                        }))
                        .filter((link) => link.url),
                    }))
                    .filter((l) => l.title)
                : [],
          };
          if (item.kind === "module") return base;
          return {
            ...base,
            description: item.description.trim() || undefined,
            instructions: item.instructions.trim() || undefined,
            resourceUrl: cleanUploadUrl(item.resourceUrl) || undefined,
            videoUrl: item.videoUrl.trim() || undefined,
            duration:
              item.kind === "assignment"
                ? item.duration.trim() || undefined
                : item.kind === "quiz"
                  ? item.timeLimit.trim() || undefined
                  : undefined,
            dueDate:
              item.kind === "assignment"
                ? item.dueDate.trim() || undefined
                : undefined,
            timeLimit:
              item.kind === "quiz"
                ? numberOrUndefined(item.timeLimit)
                : undefined,
            passingScore:
              item.kind === "quiz"
                ? numberOrUndefined(item.passingScore)
                : undefined,
            maxAttempts:
              item.kind === "quiz"
                ? numberOrUndefined(item.maxAttempts)
                : undefined,
            maxMarks:
              item.maxMarks.trim() === ""
                ? undefined
                : Number(item.maxMarks) || 0,
            labId: item.kind === "lab" && item.labId.trim() ? item.labId.trim() : undefined,
            labLanguage: item.kind === "lab" ? item.labLanguage : undefined,
            starterCode: item.kind === "lab" ? item.starterCode : undefined,
            datasetDefinition: item.kind === "lab" ? jsonOrUndefined(item.datasetText) : undefined,
            visibleChecks: item.kind === "lab" ? jsonOrUndefined(item.checksText) : undefined,
            difficulty: item.kind === "lab" ? item.difficulty.trim() || "beginner" : undefined,
            required: item.kind === "lab" ? item.required : undefined,
            points: item.kind === "lab" ? numberOrUndefined(item.points) : undefined,
            links: links.length ? links : undefined,
            questions:
              item.kind === "quiz"
                ? item.questions
                    .map((q) => ({
                      prompt: q.prompt.trim(),
                      options: q.optionsText
                        .split("\n")
                        .map((o) => o.trim())
                        .filter(Boolean),
                      correctAnswer: q.correctAnswer.trim() || undefined,
                    }))
                    .filter((q) => q.prompt)
                : undefined,
          };
        })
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
          showOnCatalog: p.showOnCatalog,
          includedItemIds: p.includedItemIds.filter((id) =>
            state.items.some((item) => item.id === id)
          ),
        }))
        .filter((p) => p.planName),
      certificate: {
        title: state.certTitle.trim() || undefined,
        description: state.certDescription.trim() || undefined,
        highlights: state.certHighlightsText
          .split("\n")
          .map((h) => h.trim())
          .filter(Boolean),
        brochureUrl: cleanUploadUrl(state.brochureUrl) || null,
        templateUrl: cleanUploadUrl(state.templateUrl) || null,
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
      if (state.items.some((item) => !item.title.trim())) {
        if (!opts?.silent) {
          toast.error("Every module, assignment, quiz, and lab needs a title");
        }
        return;
      }
      const invalidQuiz = state.items.find(
        (item) =>
          item.kind === "quiz" &&
          item.questions.some((question) => {
            const options = question.optionsText
              .split("\n")
              .map((option) => option.trim())
              .filter(Boolean);
            return (
              question.prompt.trim() &&
              (options.length !== 4 || !question.correctAnswer.trim() || !options.includes(question.correctAnswer.trim()))
            );
          })
      );
      if (invalidQuiz) {
        if (!opts?.silent) {
          toast.error(`${invalidQuiz.title}: every MCQ needs exactly four options and a valid correct answer`);
        }
        return;
      }
      const invalidLab = state.items.find(
        (item) => item.kind === "lab" && (!item.starterCode.trim() || !item.instructions.trim() || !jsonOrUndefined(item.checksText) && item.checksText.trim() || !jsonOrUndefined(item.datasetText) && item.datasetText.trim())
      );
      if (invalidLab) {
        if (!opts?.silent) toast.error(`${invalidLab.title}: add starter code and valid JSON for optional dataset/checks`);
        return;
      }
      const validPlans = state.plans.filter((p) => p.planName.trim());
      if (state.status === "published") {
        if (moduleCountOf(state.items) === 0) {
          if (!opts?.silent) {
            toast.error("Add at least one module before publishing");
          }
          if (opts?.silent) setForm((c) => ({ ...c, status: "draft" }));
          return;
        }
        if (validPlans.length === 0) {
          if (!opts?.silent) {
            toast.error("Add at least one pricing plan before publishing");
          }
          if (opts?.silent) setForm((c) => ({ ...c, status: "draft" }));
          return;
        }
      }
      setSaving(true);
      try {
        await api.patch(`/admin/programs/${id}`, buildPayload(state));
        if (!opts?.silent) toast.success("Program saved");
        await queryClient.invalidateQueries({ queryKey: ["courses"] });
      } catch (error: unknown) {
        const data =
          error && typeof error === "object" && "response" in error
            ? (
                error as {
                  response?: { data?: { details?: unknown; message?: string } };
                }
              ).response?.data
            : undefined;
        const details = data?.details;
        let detailMsg = "";
        if (Array.isArray(details) && details.length) {
          detailMsg = details
            .map((d) => {
              if (d && typeof d === "object") {
                const row = d as { message?: string; path?: string[] };
                return row.message || row.path?.join(".") || String(d);
              }
              return String(d);
            })
            .filter(Boolean)
            .slice(0, 3)
            .join("; ");
        } else if (details && typeof details === "object") {
          detailMsg = JSON.stringify(details).slice(0, 180);
        }
        toast.error(
          detailMsg
            ? `${data?.message || "Validation failed"}: ${detailMsg}`
            : data?.message || "Save failed"
        );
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
    }, AUTO_SAVE_DELAY_MS);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [form, id, save]);

  const addItem = (kind: ItemKind) => {
    const defaults: Record<ItemKind, string> = {
      module: `Module ${moduleCount + 1}`,
      assignment: `Assignment ${form.items.filter((i) => i.kind === "assignment").length + 1}`,
      quiz: `Quiz ${form.items.filter((i) => i.kind === "quiz").length + 1}`,
      lab: `Virtual Lab ${form.items.filter((i) => i.kind === "lab").length + 1}`,
    };
    const id = newItemId();
    const next: CurriculumItem = {
      id,
      key: id,
      kind,
      title: defaults[kind],
      lessons: [],
      open: true,
      ...emptyItemContent(),
      questions: kind === "quiz" ? [emptyQuestion("Question 1")] : [],
    };
    setForm((c) => ({
      ...c,
      items: [...c.items, next],
      plans: c.plans.map((plan) => ({
        ...plan,
        includedItemIds: plan.includedItemIds.includes(id)
          ? plan.includedItemIds
          : [...plan.includedItemIds, id],
      })),
    }));
    setSelection({ type: "item", index: form.items.length });
  };

  const startInlineRename = (index: number) => {
    if (form.items[index]?.kind !== "module") return;
    setEditingItemIndex(index);
    setRenameDraft(form.items[index].title);
  };

  const cancelInlineRename = () => {
    setEditingItemIndex(null);
    setRenameDraft("");
  };

  const commitInlineRename = () => {
    if (editingItemIndex === null) return;
    const index = editingItemIndex;
    const title = renameDraft.trim();
    if (!title) {
      toast.error("Module title cannot be empty");
      cancelInlineRename();
      return;
    }
    setForm((current) => {
      if (!current.items[index]) return current;
      const items = [...current.items];
      items[index] = { ...items[index], title };
      return { ...current, items };
    });
    cancelInlineRename();
  };

  const addLecture = (itemIndex: number) => {
    setForm((c) => {
      const items = [...c.items];
      const item = { ...items[itemIndex] };
      const n = item.lessons.length + 1;
      item.lessons = [...item.lessons, emptyLesson(`Lecture ${n}`)];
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
    setForm((c) => {
      const removedId = c.items[index]?.id;
      return {
        ...c,
        items: c.items.filter((_, i) => i !== index),
        plans: c.plans.map((plan) => ({
          ...plan,
          includedItemIds: removedId
            ? plan.includedItemIds.filter((id) => id !== removedId)
            : plan.includedItemIds,
        })),
      };
    });
    if (editingItemIndex === index) cancelInlineRename();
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
    setSelection({ type: "settings" });
  };

  const requestStatusChange = (next: ProgramStatus) => {
    if (next === form.status) return;
    if (next === "published") {
      if (moduleCountOf(form.items) === 0) {
        toast.error("Add at least one module before publishing");
        return;
      }
      if (form.plans.filter((p) => p.planName.trim()).length === 0) {
        toast.error("Add at least one pricing plan before publishing");
        return;
      }
      setConfirm({ kind: "publish" });
      return;
    }
    if (form.status === "published" && next === "draft") {
      setConfirm({ kind: "unpublish" });
      return;
    }
    setForm((c) => ({ ...c, status: next }));
  };

  const runConfirmedAction = () => {
    if (!confirm) return;
    if (confirm.kind === "publish") {
      setForm((c) => ({ ...c, status: "published" }));
    } else if (confirm.kind === "unpublish") {
      setForm((c) => ({ ...c, status: "draft" }));
    } else if (confirm.kind === "delete-item") {
      removeItem(confirm.index);
    } else if (confirm.kind === "delete-lesson") {
      removeLesson(confirm.itemIndex, confirm.lessonIndex);
    }
    setConfirm(null);
  };

  const breadcrumb = useMemo(() => {
    if (selection.type === "settings") return form.title || "Program";
    if (selection.type === "item") {
      const item = form.items[selection.index];
      return `${form.title || "Program"} › ${item?.title || "Item"}`;
    }
    const item = form.items[selection.itemIndex];
    const lesson = item?.lessons[selection.lessonIndex];
    return `${form.title || "Program"} › ${item?.title || "Module"} › ${lesson?.title || "Lecture"}`;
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
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card/60 px-3 py-3 backdrop-blur sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" asChild>
            <Link to="/platform/programs" aria-label="Back to all programs">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
              Program builder
            </p>
            <p className="truncate text-sm font-semibold text-foreground">
              {breadcrumb || "Untitled program"}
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
          {form.slug ? (
            <Button variant="outline" size="sm" className="hidden gap-1.5 sm:inline-flex" asChild>
              <Link to={`/courses/${form.slug}`} target="_blank">
                <Eye className="h-4 w-4" /> Preview
              </Link>
            </Button>
          ) : null}
          <Button size="sm" onClick={() => save()} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Left curriculum rail */}
        <aside className="flex max-h-[34vh] w-full shrink-0 flex-col border-b border-border/70 bg-card/40 md:h-auto md:max-h-none md:w-[280px] md:border-b-0 md:border-r lg:w-[300px]">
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

            <div className="mt-4 rounded-2xl border border-border/60 bg-background/55 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">Setup progress</span>
                <span className="font-semibold tabular-nums text-primary">
                  {setupPercentage}%
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${setupPercentage}%` }}
                />
              </div>
              <div className="mt-3 space-y-2">
                {setupSteps.map((step) => (
                  <button
                    key={step.label}
                    type="button"
                    onClick={() => setSelection({ type: "settings" })}
                    className="flex w-full items-start gap-2 rounded-lg text-left"
                  >
                    {step.complete ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="min-w-0">
                      <span className="block text-xs font-medium">{step.label}</span>
                      <span className="block truncate text-[10px] text-muted-foreground">
                        {step.helper}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3 h-9 w-full justify-start gap-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add curriculum content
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
                <DropdownMenuItem onClick={() => addItem("lab")}>
                  <FlaskConical className="mr-2 h-4 w-4" /> Virtual Lab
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
                    : item.kind === "lab"
                      ? FlaskConical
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
                    {editingItemIndex === index ? (
                      <input
                        autoFocus
                        value={renameDraft}
                        onChange={(event) => setRenameDraft(event.target.value)}
                        onClick={(event) => event.stopPropagation()}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            commitInlineRename();
                          } else if (event.key === "Escape") {
                            event.preventDefault();
                            cancelInlineRename();
                          }
                        }}
                        onBlur={commitInlineRename}
                        aria-label="Rename module"
                        className="min-w-0 flex-1 bg-transparent px-1 font-medium outline-none ring-1 ring-primary/50"
                      />
                    ) : (
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left font-medium"
                        onClick={() => setSelection({ type: "item", index })}
                        onDoubleClick={() => startInlineRename(index)}
                      >
                        {item.title || "Untitled"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="shrink-0 rounded p-1 opacity-0 text-muted-foreground hover:text-destructive group-hover:opacity-100"
                      onClick={() =>
                        setConfirm({
                          kind: "delete-item",
                          index,
                          title: item.title || "this item",
                        })
                      }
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
                              className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-left"
                              onClick={() =>
                                setSelection({
                                  type: "lesson",
                                  itemIndex: index,
                                  lessonIndex: li,
                                })
                              }
                            >
                              <BookOpen className="h-3 w-3 shrink-0 text-sky-400/80" />
                              <span className="truncate">
                                {lesson.title || `Lecture ${li + 1}`}
                              </span>
                            </button>
                            <button
                              type="button"
                              className="opacity-0 group-hover/lesson:opacity-100"
                              onClick={() =>
                                setConfirm({
                                  kind: "delete-lesson",
                                  itemIndex: index,
                                  lessonIndex: li,
                                  title: lesson.title || "Untitled",
                                })
                              }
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
                programId={id || ""}
                form={form}
                setForm={setForm}
                onStatusChange={requestStatusChange}
              />
            )}

            {selection.type === "item" && form.items[selection.index] && (
              <ItemEditor
                programId={id || ""}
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
                onRemove={() =>
                  setConfirm({
                    kind: "delete-item",
                    index: selection.index,
                    title: form.items[selection.index]?.title || "this item",
                  })
                }
              />
            )}

            {selection.type === "lesson" &&
              form.items[selection.itemIndex]?.lessons[
                selection.lessonIndex
              ] && (
                <LessonEditor
                  programId={id || ""}
                  lesson={
                    form.items[selection.itemIndex].lessons[
                      selection.lessonIndex
                    ]
                  }
                  moduleTitle={form.items[selection.itemIndex].title}
                  onChange={(patch) =>
                    setForm((c) => {
                      const items = [...c.items];
                      const item = { ...items[selection.itemIndex] };
                      const lessons = [...item.lessons];
                      lessons[selection.lessonIndex] = {
                        ...lessons[selection.lessonIndex],
                        ...patch,
                      };
                      item.lessons = lessons;
                      items[selection.itemIndex] = item;
                      return { ...c, items };
                    })
                  }
                  onRemove={() =>
                    setConfirm({
                      kind: "delete-lesson",
                      itemIndex: selection.itemIndex,
                      lessonIndex: selection.lessonIndex,
                      title:
                        form.items[selection.itemIndex]?.lessons[
                          selection.lessonIndex
                        ]?.title || "Untitled",
                    })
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

      <AlertDialog
        open={!!confirm}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <AlertDialogContent className="border-border bg-card text-foreground sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">
              {confirm?.kind === "publish" && "Publish this program?"}
              {confirm?.kind === "unpublish" && "Unpublish this program?"}
              {confirm?.kind === "delete-item" && "Delete from curriculum?"}
              {confirm?.kind === "delete-lesson" && "Delete this lecture?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              {confirm?.kind === "publish" && (
                <>
                  <span className="font-medium text-foreground">
                    {form.title || "This program"}
                  </span>{" "}
                  will appear on the public /programs page for visitors.
                </>
              )}
              {confirm?.kind === "unpublish" && (
                <>
                  <span className="font-medium text-foreground">
                    {form.title || "This program"}
                  </span>{" "}
                  will be hidden from the public catalogue. You can publish it
                  again later.
                </>
              )}
              {confirm?.kind === "delete-item" && (
                <>
                  Delete{" "}
                  <span className="font-medium text-foreground">
                    “{confirm.title}”
                  </span>
                  ? Lectures inside will be removed too. Auto-save will apply
                  this change.
                </>
              )}
              {confirm?.kind === "delete-lesson" && (
                <>
                  Delete lecture{" "}
                  <span className="font-medium text-foreground">
                    “{confirm.title}”
                  </span>
                  ? Auto-save will apply this change.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-border">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className={cn(
                confirm?.kind === "publish" &&
                  "bg-[#ff6545] text-white hover:bg-[#ed5638]",
                (confirm?.kind === "delete-item" ||
                  confirm?.kind === "delete-lesson") &&
                  "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              )}
              onClick={(e) => {
                e.preventDefault();
                runConfirmedAction();
              }}
            >
              {confirm?.kind === "publish" && "Yes, publish"}
              {confirm?.kind === "unpublish" && "Yes, unpublish"}
              {(confirm?.kind === "delete-item" ||
                confirm?.kind === "delete-lesson") &&
                "Yes, delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
  programId,
  form,
  setForm,
  onStatusChange,
}: {
  programId: string;
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  onStatusChange: (next: ProgramStatus) => void;
}) {
  const [uploading, setUploading] = useState<string | null>(null);

  const uploadSettingAsset = async (file: File, field: "brochureUrl" | "templateUrl") => {
    if (!programId) {
      toast.error("Save the program before uploading files");
      return;
    }
    try {
      setUploading(field);
      const storageKey = await uploadProgramAsset(programId, file);
      setForm((current) => ({ ...current, [field]: storageKey }));
      toast.success("File uploaded");
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message || (error instanceof Error ? error.message : "Upload failed"));
    } finally {
      setUploading(null);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-5 pb-8">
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
            maxLength={180}
            onChange={(e) => {
              const title = e.target.value;
              setForm((c) => ({
                ...c,
                title,
                // URL slug is auto-generated (not shown) — public path is /courses/{slug}
                slug:
                  !c.slug ||
                  c.slug.startsWith("program-") ||
                  c.slug === slugify(c.title)
                    ? slugify(title) || c.slug
                    : c.slug,
              }));
            }}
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
              <SelectItem value="skill">Certification</SelectItem>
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
        <Field label="Status">
          <Select
            value={form.status}
            onValueChange={(v) => onStatusChange(v as ProgramStatus)}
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
          {(moduleCountOf(form.items) === 0 ||
            form.plans.filter((p) => p.planName.trim()).length === 0) && (
            <p className="text-xs text-amber-500">
              Publishing requires modules and at least one pricing plan (below).
            </p>
          )}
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

      <Field label="Skills">
        <SkillsChipInput
          skills={form.skills}
          onChange={(skills) => setForm((c) => ({ ...c, skills }))}
        />
      </Field>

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
          accept="application/pdf"
          uploading={uploading === "brochureUrl"}
          onUpload={(file) => void uploadSettingAsset(file, "brochureUrl")}
          onClear={() => setForm((c) => ({ ...c, brochureUrl: "" }))}
        />
        <UploadZone
          label="Certificate Template"
          url={form.templateUrl}
          accept="application/pdf,image/png,image/jpeg,image/webp"
          uploading={uploading === "templateUrl"}
          onUpload={(file) => void uploadSettingAsset(file, "templateUrl")}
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
            placeholder="https://…"
          />
          <p className="text-xs text-muted-foreground">
            Use a full image URL starting with https:// (saved only when valid).
          </p>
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
            Required before publish. All plans appear on the public program page.
            Choose one plan to show on the programs catalogue, and mark any plan
            as Popular to badge it there.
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
                  showOnCatalog: c.plans.length === 0,
                  includedItemIds: c.items.map((item) => item.id),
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
                setForm((c) => {
                  const plans = c.plans.filter((_, i) => i !== index);
                  if (
                    plans.length > 0 &&
                    !plans.some((item) => item.showOnCatalog)
                  ) {
                    plans[0] = { ...plans[0], showOnCatalog: true };
                  }
                  return { ...c, plans };
                })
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
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="catalog-plan"
                checked={plan.showOnCatalog}
                onChange={() =>
                  setForm((c) => ({
                    ...c,
                    plans: c.plans.map((item, i) => ({
                      ...item,
                      showOnCatalog: i === index,
                    })),
                  }))
                }
              />
              Show on programs page
            </label>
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
          <div className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium">Access included in this plan</p>
                <p className="text-xs text-muted-foreground">
                  Unchecked items stay visible on the public page but stay locked
                  after this plan is purchased.
                </p>
              </div>
              {form.items.length > 0 ? (
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      setForm((c) => {
                        const plans = [...c.plans];
                        plans[index] = {
                          ...plans[index],
                          includedItemIds: c.items.map((item) => item.id),
                        };
                        return { ...c, plans };
                      })
                    }
                  >
                    All
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() =>
                      setForm((c) => {
                        const plans = [...c.plans];
                        plans[index] = {
                          ...plans[index],
                          includedItemIds: [],
                        };
                        return { ...c, plans };
                      })
                    }
                  >
                    None
                  </Button>
                </div>
              ) : null}
            </div>
            {form.items.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Add modules, quizzes, or assignments first, then choose what this
                plan includes.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {form.items.map((item) => {
                  const checked = plan.includedItemIds.includes(item.id);
                  const kindLabel =
                    item.kind === "assignment"
                      ? "Assignment"
                      : item.kind === "quiz"
                        ? "Quiz"
                        : "Module";
                  return (
                    <li key={item.id}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-1 text-sm hover:bg-background/80">
                        <input
                          type="checkbox"
                          className="mt-0.5"
                          checked={checked}
                          onChange={() =>
                            setForm((c) => {
                              const plans = [...c.plans];
                              const current = plans[index].includedItemIds;
                              plans[index] = {
                                ...plans[index],
                                includedItemIds: current.includes(item.id)
                                  ? current.filter((id) => id !== item.id)
                                  : [...current, item.id],
                              };
                              return { ...c, plans };
                            })
                          }
                        />
                        <span>
                          <span className="text-muted-foreground">{kindLabel} · </span>
                          {item.title || "Untitled"}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
            {form.items.length > 0 && plan.includedItemIds.length === 0 ? (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                This plan currently includes no curriculum access.
              </p>
            ) : null}
          </div>
        </div>
      ))}
    </section>
  );
}

function ItemEditor({
  programId,
  item,
  onChange,
  onAddLecture,
  onRemove,
}: {
  programId: string;
  item: CurriculumItem;
  onChange: (patch: Partial<CurriculumItem>) => void;
  onAddLecture: () => void;
  onRemove: () => void;
}) {
  const [assignmentUploading, setAssignmentUploading] = useState(false);
  const [quizPrompt, setQuizPrompt] = useState("");
  const [quizCount, setQuizCount] = useState("5");
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const kindLabel =
    item.kind === "assignment"
      ? "Assignment"
      : item.kind === "quiz"
        ? "Quiz"
        : item.kind === "lab"
          ? "Virtual Lab"
          : "Module";

  return (
    <section className="space-y-6">
      <div className="rounded-2xl border border-border/70 bg-card/30 p-5 sm:p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {kindLabel} settings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {item.kind === "module"
              ? "Rename the module and manage lectures from the left panel."
              : item.kind === "assignment"
                ? "Title, instructions, files, and marks for this assignment."
                : item.kind === "quiz"
                  ? "Title, questions, and optional resources for this quiz."
                  : "A browser-run Python or SQL workspace for learners."}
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

      {item.kind === "assignment" ? (
        <UploadZone
          label="Assignment file"
          url={item.resourceUrl}
          accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.png,.jpg,.jpeg,.webp"
          uploading={assignmentUploading}
          onUpload={async (file) => {
            if (!programId) {
              toast.error("Save the program before uploading assignment files");
              return;
            }
            try {
              setAssignmentUploading(true);
              const storageKey = await uploadProgramAsset(programId, file);
              onChange({ resourceUrl: storageKey });
              toast.success("Assignment uploaded");
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Assignment upload failed");
            } finally {
              setAssignmentUploading(false);
            }
          }}
          onClear={() => onChange({ resourceUrl: "" })}
        />
      ) : null}

      {item.kind === "assignment" && programId ? (
        <AssignmentSubmissions programId={programId} moduleId={item.id} />
      ) : null}

      <Field label={`${kindLabel} title`}>
        <Input
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          onBlur={() => {
            if (!item.title.trim()) {
              toast.error(kindLabel + " title is required");
              onChange({ title: kindLabel + " title" });
            }
          }}
          placeholder={`${kindLabel} title`}
          className="h-11"
        />
      </Field>

      {item.kind === "module" && (
        <div className="rounded-xl border border-border p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">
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
                  className="rounded-lg border border-border/50 px-3 py-2 text-sm text-foreground"
                >
                  {l.title || `Lecture ${i + 1}`}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {item.kind === "lab" && (
        <div className="space-y-5 rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Language">
              <Select value={item.labLanguage} onValueChange={(value) => onChange({ labLanguage: value as "PYTHON" | "SQL" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="PYTHON">Python</SelectItem><SelectItem value="SQL">SQL</SelectItem></SelectContent>
              </Select>
            </Field>
            <Field label="Difficulty">
              <Input value={item.difficulty} onChange={(e) => onChange({ difficulty: e.target.value })} placeholder="beginner" />
            </Field>
          </div>
          <Field label="Lab instructions">
            <Textarea rows={5} value={item.instructions} onChange={(e) => onChange({ instructions: e.target.value })} placeholder="Explain what the learner should build or query…" />
          </Field>
          <Field label="Starter code">
            <Textarea rows={10} value={item.starterCode} onChange={(e) => onChange({ starterCode: e.target.value })} className="font-mono text-sm" placeholder={item.labLanguage === "PYTHON" ? "print('Hello Skylent')" : "SELECT * FROM learners;"} />
          </Field>
          {item.labLanguage === "SQL" && <Field label="Dataset JSON (optional)"><Textarea rows={8} value={item.datasetText} onChange={(e) => onChange({ datasetText: e.target.value })} className="font-mono text-sm" placeholder={'{"tables":{"learners":{"columns":["id INTEGER","name TEXT"],"rows":[[1,"Asha"]]}}}'} /></Field>}
          <Field label="Visible checks JSON (optional)">
            <Textarea rows={4} value={item.checksText} onChange={(e) => onChange({ checksText: e.target.value })} className="font-mono text-sm" placeholder={'[{"type":"contains","value":"Hello"}]'} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Points"><Input type="number" min={0} value={item.points} onChange={(e) => onChange({ points: e.target.value })} /></Field>
            <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" checked={item.required} onChange={(e) => onChange({ required: e.target.checked })} /> Required for program completion</label>
          </div>
        </div>
      )}

      {(item.kind === "assignment" || item.kind === "quiz") && (
        <>
          <Field label="Short description">
            <Textarea
              rows={3}
              value={item.description}
              onChange={(e) => onChange({ description: e.target.value })}
              placeholder={
                item.kind === "assignment"
                  ? "What this assignment covers…"
                  : "What this quiz assesses…"
              }
            />
          </Field>

          <Field
            label={
              item.kind === "assignment"
                ? "Instructions"
                : "Instructions for learners"
            }
          >
            <Textarea
              rows={5}
              value={item.instructions}
              onChange={(e) => onChange({ instructions: e.target.value })}
              placeholder={
                item.kind === "assignment"
                  ? "Steps, submission format, rubrics…"
                  : "Time limit, rules, how to attempt…"
              }
            />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {item.kind === "quiz" ? (
              <Field label="Time limit (minutes)">
                <Input
                  type="number"
                  min={1}
                  value={item.timeLimit}
                  onChange={(e) => onChange({ timeLimit: e.target.value })}
                  placeholder="20"
                />
              </Field>
            ) : (
              <Field label="Duration / deadline note">
                <Input
                  value={item.duration}
                  onChange={(e) => onChange({ duration: e.target.value })}
                  placeholder="Due in 7 days"
                />
              </Field>
            )}
            <Field label="Max marks (optional)">
              <Input
                type="number"
                min={0}
                value={item.maxMarks}
                onChange={(e) => onChange({ maxMarks: e.target.value })}
                placeholder="100"
              />
            </Field>
            {item.kind === "assignment" && (
              <Field label="Due date">
                <DatePicker
                  value={item.dueDate}
                  onChange={(dueDate) => onChange({ dueDate })}
                  placeholder="Pick due date"
                />
              </Field>
            )}
            {item.kind === "quiz" && (
              <>
                <Field label="Passing score (%)">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={item.passingScore}
                    onChange={(e) =>
                      onChange({ passingScore: e.target.value })
                    }
                    placeholder="60"
                  />
                </Field>
                <Field label="Max attempts">
                  <Input
                    type="number"
                    min={1}
                    value={item.maxAttempts}
                    onChange={(e) =>
                      onChange({ maxAttempts: e.target.value })
                    }
                    placeholder="3"
                  />
                </Field>
              </>
            )}
          </div>

          <Field label="Reference video URL (optional)">
            <Input
              value={item.videoUrl}
              onChange={(e) => onChange({ videoUrl: e.target.value })}
              placeholder="https://youtube.com/watch?v=..."
            />
          </Field>

          {item.kind === "quiz" ? (
            <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <p className="text-sm font-semibold text-foreground">Generate MCQs with Groq</p>
                  <p className="text-xs text-muted-foreground">
                    Describe the topic and Groq will create four-option questions. You can edit every question before saving.
                  </p>
                </div>
              </div>
              <Textarea
                rows={3}
                value={quizPrompt}
                onChange={(event) => setQuizPrompt(event.target.value)}
                placeholder="Example: React hooks for intermediate frontend developers…"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <Field label="Questions">
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={quizCount}
                    onChange={(event) => setQuizCount(event.target.value)}
                    className="w-28"
                  />
                </Field>
                <Button
                  type="button"
                  className="gap-2 sm:mb-0.5"
                  disabled={generatingQuiz || !programId || quizPrompt.trim().length < 10}
                  onClick={async () => {
                    try {
                      setGeneratingQuiz(true);
                      const { data } = await api.post(`/admin/programs/${programId}/quiz/generate`, {
                        prompt: quizPrompt.trim(),
                        questionCount: Number(quizCount) || 1,
                      });
                      const generated = Array.isArray(data?.questions) ? data.questions : [];
                      if (!generated.length) throw new Error("Groq returned no questions");
                      onChange({
                        questions: generated.map((question: { prompt?: string; options?: string[]; correctAnswer?: string }) => ({
                          prompt: String(question.prompt || ""),
                          optionsText: Array.isArray(question.options) ? question.options.join("\n") : "",
                          correctAnswer: String(question.correctAnswer || ""),
                        })),
                      });
                      toast.success(`${generated.length} MCQs generated`);
                    } catch (error) {
                      const response = (error as { response?: { data?: { message?: string } } }).response;
                      toast.error(response?.data?.message || (error instanceof Error ? error.message : "Quiz generation failed"));
                    } finally {
                      setGeneratingQuiz(false);
                    }
                  }}
                >
                  {generatingQuiz ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {generatingQuiz ? "Generating…" : "Generate MCQs"}
                </Button>
              </div>
              {!programId ? <p className="text-xs text-amber-600">Save the program before using Groq generation.</p> : null}
            </div>
          ) : null}

          {item.kind === "quiz" && (
          <div className="space-y-1.5">
            <Label className="text-muted-foreground">
              Attachment / PDF / brief
            </Label>
            {item.resourceUrl ? (
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted/15 p-4 sm:flex-row sm:items-center sm:justify-between">
                <a
                  href={item.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="truncate text-sm text-primary underline"
                >
                  {item.resourceUrl}
                </a>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={notifyUploadsNotConfigured}
                  >
                    <Upload className="mr-1 h-3.5 w-3.5" />
                    Replace unavailable
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => onChange({ resourceUrl: "" })}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={notifyUploadsNotConfigured}
                className="flex min-h-[110px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-4 py-6 text-sm text-muted-foreground hover:border-amber-500/70 hover:bg-amber-500/10"
              >
                <Upload className="h-6 w-6 text-amber-500" />
                <span className="font-medium text-foreground">
                  Uploads are not configured yet
                </span>
                <span className="text-xs">File storage will be enabled later.</span>
              </button>
            )}
            <Input
              value={item.resourceUrl}
              onChange={(e) => onChange({ resourceUrl: e.target.value })}
              placeholder="Or paste a document URL…"
              className="h-10 text-sm"
            />
          </div>
          )}

          {item.kind === "quiz" && (
            <div className="space-y-3 rounded-xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Questions
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Every question must have exactly four options and one correct answer.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    onChange({
                      questions: [
                        ...item.questions,
                        emptyQuestion(
                          `Question ${item.questions.length + 1}`
                        ),
                      ],
                    })
                  }
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Question
                </Button>
              </div>
              {item.questions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No questions yet. Click + Question to add one.
                </p>
              )}
              {item.questions.map((q, qi) => (
                <div
                  key={qi}
                  className="space-y-2 rounded-lg border border-border/70 bg-muted/10 p-3"
                >
                  <div className="flex items-center justify-between">
                    <Label className="text-foreground">
                      Question {qi + 1}
                    </Label>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() =>
                        onChange({
                          questions: item.questions.filter((_, i) => i !== qi),
                        })
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  <Textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) => {
                      const questions = [...item.questions];
                      questions[qi] = {
                        ...questions[qi],
                        prompt: e.target.value,
                      };
                      onChange({ questions });
                    }}
                    placeholder="Question text…"
                  />
                  <Textarea
                    rows={3}
                    value={q.optionsText}
                    onChange={(e) => {
                      const questions = [...item.questions];
                      questions[qi] = {
                        ...questions[qi],
                        optionsText: e.target.value,
                      };
                      onChange({ questions });
                    }}
                    placeholder={"Option A\nOption B\nOption C\nOption D"}
                  />
                  <Input
                    value={q.correctAnswer}
                    onChange={(e) => {
                      const questions = [...item.questions];
                      questions[qi] = {
                        ...questions[qi],
                        correctAnswer: e.target.value,
                      };
                      onChange({ questions });
                    }}
                    placeholder="Correct answer — copy one of the four options"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Extra links
                </p>
                <p className="text-xs text-muted-foreground">
                  Docs, repos, samples
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  onChange({
                    links: [...item.links, { label: "", url: "" }],
                  })
                }
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Link
              </Button>
            </div>
            {item.links.map((link, index) => (
              <div
                key={index}
                className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
              >
                <Input
                  placeholder="Label"
                  value={link.label}
                  onChange={(e) => {
                    const links = [...item.links];
                    links[index] = { ...links[index], label: e.target.value };
                    onChange({ links });
                  }}
                />
                <Input
                  placeholder="https://…"
                  value={link.url}
                  onChange={(e) => {
                    const links = [...item.links];
                    links[index] = { ...links[index], url: e.target.value };
                    onChange({ links });
                  }}
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() =>
                    onChange({
                      links: item.links.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

type AssignmentSubmissionRow = {
  id: string;
  fileUrl: string;
  note?: string | null;
  submittedAt: string;
  updatedAt: string;
  user: { id: string; name: string; email: string; enrollmentNo?: string | null };
};

function AssignmentSubmissions({ programId, moduleId }: { programId: string; moduleId: string }) {
  const [rows, setRows] = useState<AssignmentSubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/admin/programs/${programId}/assignments/${moduleId}/submissions`);
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (error) {
        if (!cancelled) {
          const response = (error as { response?: { data?: { message?: string } } }).response;
          toast.error(response?.data?.message || "Could not load assignment submissions");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [moduleId, programId]);

  const openSubmission = async (submissionId: string) => {
    try {
      const { data } = await api.get(
        `/admin/programs/${programId}/assignments/${moduleId}/submissions/${submissionId}/download`
      );
      const url = String(data?.url || "");
      if (!url) throw new Error("Download link unavailable");
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (error) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message || (error instanceof Error ? error.message : "Could not open submission"));
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-foreground">Student submissions</p>
          <p className="text-xs text-muted-foreground">Files submitted for this assignment.</p>
        </div>
        <Badge variant="outline">{loading ? "…" : rows.length}</Badge>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading submissions…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No student submissions yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/10 p-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{row.user.name || row.user.email}</p>
                <p className="truncate text-xs text-muted-foreground">{row.user.email} · {new Date(row.submittedAt).toLocaleString("en-IN")}</p>
                {row.note ? <p className="mt-1 text-xs text-muted-foreground">{row.note}</p> : null}
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => void openSubmission(row.id)}>
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open file
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LessonEditor({
  programId,
  lesson,
  moduleTitle,
  onChange,
  onRemove,
}: {
  programId: string;
  lesson: LessonForm;
  moduleTitle: string;
  onChange: (patch: Partial<LessonForm>) => void;
  onRemove: () => void;
}) {
  const [uploading, setUploading] = useState<"video" | "pdf" | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  const uploadAsset = async (file: File, kind: "video" | "pdf") => {
    if (!programId) {
      toast.error("Save the program before uploading files");
      return;
    }
    try {
      setUploading(kind);
      if (kind === "video") {
        const videoRef = await uploadProgramVideo(programId, file);
        onChange({ videoUrl: videoRef });
        toast.success(
          videoRef.startsWith("mux://")
            ? "Video uploaded. Mux is preparing secure playback."
            : "Video uploaded to storage and is ready to play."
        );
      } else {
        const storageKey = await uploadProgramAsset(programId, file);
        onChange({ resourceUrl: storageKey });
        toast.success("PDF uploaded");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed";
      toast.error(message);
    } finally {
      setUploading(null);
    }
  };

  const migrateLegacyVideo = async () => {
    if (!programId || !isStoredAsset(lesson.videoUrl)) return;
    try {
      setUploading("video");
      const videoRef = await ingestProgramVideo(
        programId,
        lesson.videoUrl,
        `${lesson.title || "lecture"}.mp4`
      );
      onChange({ videoUrl: videoRef });
      toast.success("Secure playback is being prepared. Original file is stored.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Mux migration failed");
    } finally {
      setUploading(null);
    }
  };

  const makePreview = async () => {
    if (!programId || !isMuxVideo(lesson.videoUrl)) return;
    try {
      setUploading("video");
      await createProgramLessonPreview(programId, lesson.videoUrl, lesson.title);
      toast.success("10-second public preview created. Mux may take a moment to prepare it.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Preview creation failed");
    } finally {
      setUploading(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/30 px-2.5 py-1 text-xs font-medium text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
              Lecture
            </span>
            {moduleTitle && (
              <span className="text-xs text-muted-foreground">
                in {moduleTitle}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <Label
              htmlFor="lecture-title"
              className="text-sm font-medium text-foreground"
            >
              Lecture title
            </Label>
            <Input
              id="lecture-title"
              value={lesson.title}
              onChange={(e) => onChange({ title: e.target.value })}
              onBlur={() => {
                if (!lesson.title.trim()) {
                  toast.error("Lecture title is required");
                  onChange({ title: "Lecture" });
                }
              }}
              placeholder="e.g. Introduction to React Hooks"
              className="h-12 text-base font-semibold sm:text-lg"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              This name appears in the curriculum sidebar and on the public
              course page.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onRemove}
          title="Delete lecture"
        >
          <Trash2 className="mr-1.5 h-4 w-4" />
          Delete
        </Button>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card/20 p-5 sm:p-6">
        <div className="mb-5">
          <Label className="text-base font-semibold text-foreground">Video lesson</Label>
          <p className="mt-1 text-sm text-muted-foreground">Upload once. Learners get secure playback from this file.</p>
        </div>
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/ogg"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void uploadAsset(file, "video");
          }}
        />
        {!lesson.videoUrl ? (
          <button
            type="button"
            disabled={uploading !== null}
            onClick={() => videoInputRef.current?.click()}
            className="group flex min-h-[170px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-primary/35 bg-primary/[0.04] px-6 py-8 text-center transition-all hover:border-primary/60 hover:bg-primary/[0.08] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-transform group-hover:-translate-y-0.5">
              {uploading === "video" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </span>
            <span className="mt-3 text-sm font-semibold text-foreground">
              {uploading === "video" ? "Uploading and preparing video…" : "Choose a lesson video"}
            </span>
            <span className="mt-1 max-w-sm text-xs leading-5 text-muted-foreground">
              MP4, WebM or OGG. Saved privately and prepared for playback automatically.
            </span>
          </button>
        ) : (
          <div className="rounded-2xl border border-border/70 bg-muted/15 p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3">
                <span className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  isMuxVideo(lesson.videoUrl)
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-amber-500/10 text-amber-500"
                )}>
                  {isMuxVideo(lesson.videoUrl) ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <VideoIcon className="h-5 w-5" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">
                    {isMuxVideo(lesson.videoUrl) ? "Secure video ready" : "Video attached"}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {isMuxVideo(lesson.videoUrl)
                      ? "Secure streaming connected"
                      : "Migrate this legacy upload for protected playback"}
                  </span>
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading !== null}
                  onClick={() => videoInputRef.current?.click()}
                >
                  {uploading === "video" ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Replace
                </Button>
                {isMuxVideo(lesson.videoUrl) ? (
                  <Button type="button" variant="secondary" size="sm" disabled={uploading !== null} onClick={() => void makePreview()}>
                    Create 10-sec preview
                  </Button>
                ) : isStoredAsset(lesson.videoUrl) ? (
                  <Button type="button" size="sm" disabled={uploading !== null} onClick={() => void migrateLegacyVideo()}>
                    Migrate to Mux
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Learner progress completes automatically after <span className="font-medium text-foreground">90%</span> watched.
        </p>
      </div>

      <div className="rounded-2xl border border-border/70 bg-card/20 p-5 sm:p-6">
        <div className="mb-5">
          <Label className="text-base font-semibold text-foreground">Lesson resource</Label>
          <p className="mt-1 text-sm text-muted-foreground">Attach private notes or a PDF for enrolled learners.</p>
        </div>
        {lesson.resourceUrl ? (
          <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/15 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium">Document attached</p>
              {isStoredAsset(lesson.resourceUrl) ? (
                <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-emerald-600 dark:text-emerald-400">
                  Document attached
                </p>
              ) : (
                <a
                  href={lesson.resourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 flex items-center gap-1 truncate text-xs text-primary underline"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  {lesson.resourceUrl}
                </a>
              )}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploading !== null}
                onClick={() => pdfInputRef.current?.click()}
              >
                {uploading === "pdf" ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Upload className="mr-1 h-3.5 w-3.5" />}
                {uploading === "pdf" ? "Uploading…" : "Replace PDF"}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => onChange({ resourceUrl: "" })}
              >
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => pdfInputRef.current?.click()}
            className="flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-4 py-8 text-center transition-colors hover:border-amber-500/70 hover:bg-amber-500/10"
          >
            <Upload className="h-7 w-7 text-amber-500" />
            <span className="text-sm font-medium text-foreground">
              Upload PDF
            </span>
            <span className="text-xs text-muted-foreground">
              Private course material for purchased learners.
            </span>
          </button>
        )}
        <input
          ref={pdfInputRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void uploadAsset(file, "pdf");
          }}
        />
        {/* Optional paste URL if upload is not preferred */}
        <Input
          value={isStoredAsset(lesson.resourceUrl) ? "" : lesson.resourceUrl}
          onChange={(e) => onChange({ resourceUrl: e.target.value })}
          placeholder="Or paste a document URL…"
          className={cn("h-10 text-sm", isStoredAsset(lesson.resourceUrl) && "hidden")}
        />
      </div>

      <div className="rounded-2xl border border-border/70 bg-card/20 p-5 sm:p-6">
        <Label className="text-base font-semibold text-foreground">Text notes</Label>
        <p className="mt-1 text-sm text-muted-foreground">Add supporting context learners can read below the video.</p>
        <Textarea
          rows={5}
          value={lesson.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Additional notes for this lecture..."
          className="mt-4 min-h-[140px] resize-y"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium text-muted-foreground">
          Duration (optional)
        </Label>
        <Input
          value={lesson.duration}
          onChange={(e) => onChange({ duration: e.target.value })}
          placeholder="e.g. 12 min"
          className="h-10 max-w-xs"
        />
      </div>

      <div className="space-y-3 rounded-xl border border-border/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold">Extra links</p>
            <p className="text-xs text-muted-foreground">
              Docs, repos, labs, or reading lists
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() =>
              onChange({
                links: [...lesson.links, { label: "", url: "" }],
              })
            }
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> Link
          </Button>
        </div>
        {lesson.links.length === 0 && (
          <p className="text-sm text-muted-foreground">No extra links yet.</p>
        )}
        {lesson.links.map((link, index) => (
          <div
            key={index}
            className="grid gap-2 rounded-lg border border-border/50 p-3 sm:grid-cols-[1fr_1.4fr_auto]"
          >
            <Input
              placeholder="Label (e.g. GitHub)"
              value={link.label}
              onChange={(e) => {
                const links = [...lesson.links];
                links[index] = { ...links[index], label: e.target.value };
                onChange({ links });
              }}
            />
            <Input
              placeholder="https://…"
              value={link.url}
              onChange={(e) => {
                const links = [...lesson.links];
                links[index] = { ...links[index], url: e.target.value };
                onChange({ links });
              }}
            />
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-destructive"
              onClick={() =>
                onChange({
                  links: lesson.links.filter((_, i) => i !== index),
                })
              }
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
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

/** Type a skill → OK / Enter → chip below with × to remove */
function SkillsChipInput({
  skills,
  onChange,
}: {
  skills: string[];
  onChange: (skills: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addSkill = () => {
    const next = draft.trim();
    if (!next) return;
    const exists = skills.some(
      (s) => s.toLowerCase() === next.toLowerCase()
    );
    if (exists) {
      toast.error("That skill is already added");
      return;
    }
    onChange([...skills, next]);
    setDraft("");
  };

  const removeSkill = (index: number) => {
    onChange(skills.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a skill (e.g. React)"
          className="h-10"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addSkill();
            }
          }}
        />
        <Button
          type="button"
          className="h-10 shrink-0 px-4"
          onClick={addSkill}
          disabled={!draft.trim()}
        >
          OK
        </Button>
      </div>

      {skills.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {skills.map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 py-1 pl-3 pr-1.5 text-sm"
            >
              <span className="truncate">{skill}</span>
              <button
                type="button"
                onClick={() => removeSkill(index)}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                aria-label={`Remove ${skill}`}
                title="Remove"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          No skills yet. Type one and press OK or Enter.
        </p>
      )}
    </div>
  );
}

function UploadZone({
  label,
  url,
  accept,
  uploading,
  onUpload,
  onClear,
}: {
  label: string;
  url: string;
  accept: string;
  uploading: boolean;
  onUpload: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-1.5">
      <Label className="text-muted-foreground">{label}</Label>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className={cn(
          "flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 px-4 py-6 text-center transition-colors hover:border-amber-500/70 hover:bg-amber-500/10",
          url && "border-solid border-border/80 bg-muted/10"
        )}
      >
        <Upload className="h-6 w-6 text-amber-500" />
        <span className="text-sm font-medium text-foreground">
          {uploading ? "Uploading…" : url ? "Replace file" : "Upload file"}
        </span>
        <span className="text-xs text-muted-foreground">
          Private file storage for this program.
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
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onUpload(file);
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
