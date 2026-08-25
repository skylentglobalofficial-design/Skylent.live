import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  shortName?: string | null;
  subject?: { name?: string; code?: string } | null;
  batch?: { name?: string } | null;
};

type QuestionDraft = {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
};

type GeneratedQuestion = {
  prompt?: unknown;
  questionText?: unknown;
  options?: unknown;
  correctAnswer?: unknown;
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const emptyQuestion = (): QuestionDraft => ({
  questionText: "",
  options: ["", "", "", ""],
  correctAnswer: "",
  points: 1,
});

function shuffle<T>(items: T[]) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

/** Defensive client-side normalization for older backends and mocked responses. */
function normalizeGeneratedQuestions(rows: unknown): QuestionDraft[] {
  if (!Array.isArray(rows)) return [];

  return rows.flatMap((row, questionIndex) => {
    if (!row || typeof row !== "object") return [];
    const source = row as GeneratedQuestion;
    const prompt = String(source.prompt ?? source.questionText ?? "").trim();
    const options = Array.isArray(source.options)
      ? source.options.map((option) => String(option ?? "").trim()).filter(Boolean)
      : [];
    const distinctOptions = [...new Map(options.map((option) => [option.toLocaleLowerCase(), option])).values()];
    const rawAnswer = String(source.correctAnswer ?? "").trim();
    const matchingAnswer = distinctOptions.find(
      (option) => option.toLocaleLowerCase() === rawAnswer.toLocaleLowerCase()
    );
    const answerIndex = /^[A-D]$/i.test(rawAnswer)
      ? rawAnswer.toUpperCase().charCodeAt(0) - "A".charCodeAt(0)
      : -1;
    const correctAnswer = matchingAnswer || distinctOptions[answerIndex] || "";

    if (!prompt || distinctOptions.length !== 4 || !correctAnswer) return [];

    // Reorder every generated question before it reaches the form. This keeps
    // a model that prefers option A from making every answer look like A.
    const distractors = shuffle(distinctOptions.filter((option) => option !== correctAnswer));
    const targetIndex = (questionIndex + 1) % distinctOptions.length;
    const reordered = [
      ...distractors.slice(0, targetIndex),
      correctAnswer,
      ...distractors.slice(targetIndex),
    ];

    return [{ questionText: prompt, options: reordered, correctAnswer, points: 1 }];
  });
}

const ExamGenerator = ({ open, onOpenChange, onSuccess }: Props) => {
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [courseOfferingId, setCourseOfferingId] = useState("");
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState(30);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [opensAt, setOpensAt] = useState("");
  const [closesAt, setClosesAt] = useState("");
  const [randomizeQuestions, setRandomizeQuestions] = useState(true);
  const [showScoreImmediately, setShowScoreImmediately] = useState(false);
  const [publishNow, setPublishNow] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const [generationMode, setGenerationMode] = useState<"manual" | "ai">("manual");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiQuestionCount, setAiQuestionCount] = useState("5");
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const busy = loading || generating;
  const selectedCourse = useMemo(
    () => courseOfferings.find((course) => (course._id || course.id) === courseOfferingId),
    [courseOfferings, courseOfferingId]
  );

  useEffect(() => {
    if (!open) return;
    const fetchCourseOfferings = async () => {
      try {
        setLoadingOptions(true);
        const { data } = await api.get("/course-offerings");
        setCourseOfferings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.log(error);
        toast.error("Failed to load course offerings");
      } finally {
        setLoadingOptions(false);
      }
    };
    fetchCourseOfferings();
  }, [open]);

  const updateQuestion = (index: number, patch: Partial<QuestionDraft>) => {
    setQuestions((current) => current.map((question, questionIndex) => (
      questionIndex === index ? { ...question, ...patch } : question
    )));
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    setQuestions((current) => current.map((question, index) => {
      if (index !== questionIndex) return question;
      const options = [...question.options];
      const previousOption = options[optionIndex];
      options[optionIndex] = value;
      return {
        ...question,
        options,
        correctAnswer: question.correctAnswer === previousOption ? value : question.correctAnswer,
      };
    }));
  };

  const generateQuestions = async () => {
    if (aiPrompt.trim().length < 10) {
      toast.error("Describe the topic in at least 10 characters");
      return;
    }
    try {
      setGenerating(true);
      const { data } = await api.post("/exams/generate", {
        prompt: aiPrompt.trim(),
        questionCount: Number(aiQuestionCount) || 5,
      });
      const generated = normalizeGeneratedQuestions(data?.questions);
      if (!generated.length) throw new Error("Groq returned no valid questions");
      setQuestions(generated);
      setGenerationMode("manual");
      toast.success(`${generated.length} questions generated. Review the answers before publishing.`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || (error instanceof Error ? error.message : "Quiz generation failed"));
    } finally {
      setGenerating(false);
    }
  };

  const addQuestion = () => setQuestions((current) => [...current, emptyQuestion()]);
  const removeQuestion = (index: number) => setQuestions((current) => current.filter((_, itemIndex) => itemIndex !== index));

  const onSubmit = async () => {
    if (!courseOfferingId) return toast.error("Select a course offering");
    if (!title.trim()) return toast.error("Quiz title is required");
    if (!closesAt) return toast.error("Close time is required");

    const cleanedQuestions = questions.map((question, index) => ({
      questionText: question.questionText.trim(),
      type: "MCQ",
      options: question.options.map((option) => option.trim()).filter(Boolean),
      correctAnswer: question.correctAnswer.trim(),
      points: Number(question.points) || 1,
      orderIndex: index,
    }));
    const invalidQuestion = cleanedQuestions.find((question) => {
      const distinct = new Set(question.options.map((option) => option.toLocaleLowerCase()));
      return (
        !question.questionText ||
        question.options.length < 2 ||
        distinct.size !== question.options.length ||
        !question.correctAnswer ||
        !question.options.some((option) => option.toLocaleLowerCase() === question.correctAnswer.toLocaleLowerCase())
      );
    });
    if (invalidQuestion) {
      toast.error("Each question needs distinct options and one valid correct answer");
      return;
    }

    try {
      setLoading(true);
      await api.post("/exams", {
        courseOfferingId,
        title: title.trim(),
        kind: "QUIZ",
        duration,
        opensAt: opensAt || undefined,
        closesAt,
        dueDate: closesAt,
        maxAttempts,
        randomizeQuestions,
        showScoreImmediately,
        status: publishNow ? "PUBLISHED" : "DRAFT",
        questions: cleanedQuestions,
      });
      toast.success("Quiz created");
      onSuccess();
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create quiz");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCourseOfferingId("");
    setTitle("");
    setDuration(30);
    setMaxAttempts(1);
    setOpensAt("");
    setClosesAt("");
    setRandomizeQuestions(true);
    setShowScoreImmediately(false);
    setPublishNow(true);
    setQuestions([emptyQuestion()]);
    setGenerationMode("manual");
    setAiPrompt("");
    setAiQuestionCount("5");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <DialogHeader className="shrink-0 border-b px-6 py-5 pr-14">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><CheckCircle2 className="size-5" /></div>
            <div>
              <DialogTitle className="text-xl">Create quiz</DialogTitle>
              <DialogDescription className="mt-1">Build a clean MCQ assessment manually or let Groq draft it for you.</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="space-y-6 p-6">
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div><p className="text-sm font-semibold">Quiz details</p><p className="text-xs text-muted-foreground">Set the course, schedule, and learner limits.</p></div>
                {selectedCourse ? <Badge variant="secondary" className="hidden max-w-[45%] truncate sm:inline-flex">{selectedCourse.subject?.code || selectedCourse.shortName || selectedCourse.title}</Badge> : null}
              </div>
              <div className="grid min-w-0 gap-4 md:grid-cols-2">
                <Field label="Course offering" className="min-w-0">
                  <Select value={courseOfferingId} onValueChange={setCourseOfferingId} disabled={loadingOptions || busy}>
                    <SelectTrigger className="min-w-0"><SelectValue placeholder="Select a course" className="truncate" /></SelectTrigger>
                    <SelectContent>
                      {courseOfferings.map((course) => {
                        const id = course._id || course.id || "";
                        return <SelectItem key={id} value={id}><span className="block max-w-[30rem] truncate">{course.title}{course.batch?.name ? ` · ${course.batch.name}` : ""}</span></SelectItem>;
                      })}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Quiz title" className="min-w-0"><Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Computer Networks · Quiz 1" disabled={busy} /></Field>
                <Field label="Opens at" className="min-w-0"><DateTimePicker value={opensAt} onChange={setOpensAt} disabled={busy} placeholder="Choose opening date & time" /></Field>
                <Field label="Closes at" className="min-w-0"><DateTimePicker value={closesAt} onChange={setClosesAt} disabled={busy} placeholder="Choose closing date & time" /></Field>
                <Field label="Duration (minutes)"><Input type="number" min={1} value={duration} onChange={(event) => setDuration(Math.max(1, Number(event.target.value) || 1))} disabled={busy} /></Field>
                <Field label="Maximum attempts"><Input type="number" min={1} value={maxAttempts} onChange={(event) => setMaxAttempts(Math.max(1, Number(event.target.value) || 1))} disabled={busy} /></Field>
              </div>
              <div className="grid gap-2 rounded-xl border bg-muted/20 p-4 md:grid-cols-3">
                <ToggleRow label="Randomize questions" checked={randomizeQuestions} onCheckedChange={setRandomizeQuestions} />
                <ToggleRow label="Instant score" checked={showScoreImmediately} onCheckedChange={setShowScoreImmediately} />
                <ToggleRow label="Publish now" checked={publishNow} onCheckedChange={setPublishNow} />
              </div>
            </section>

            <section className="space-y-4 rounded-2xl border bg-card p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="text-sm font-semibold">Questions</p><p className="text-xs text-muted-foreground">Every question needs distinct options and one correct answer.</p></div>
                <div className="flex rounded-lg border bg-muted/30 p-1">
                  <button type="button" onClick={() => setGenerationMode("manual")} className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${generationMode === "manual" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Write manually</button>
                  <button type="button" onClick={() => setGenerationMode("ai")} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${generationMode === "ai" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}><Sparkles className="size-3.5" /> Generate with AI</button>
                </div>
              </div>

              {generationMode === "ai" ? (
                <div className="space-y-4 rounded-xl border border-primary/20 bg-primary/[0.04] p-4">
                  <div className="flex gap-3"><Sparkles className="mt-0.5 size-5 shrink-0 text-primary" /><div><p className="text-sm font-semibold">Create a first draft with Groq</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Describe the topic, level, or source material. Groq will return four-option MCQs with one validated answer per question.</p></div></div>
                  <Textarea value={aiPrompt} onChange={(event) => setAiPrompt(event.target.value)} placeholder="e.g. Generate an intermediate quiz on TCP/IP, routing, and common network troubleshooting scenarios." disabled={busy} className="min-h-24 bg-background" />
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <Field label="Number of questions" className="w-full sm:w-44"><Input type="number" min={1} max={30} value={aiQuestionCount} onChange={(event) => setAiQuestionCount(event.target.value)} disabled={busy} /></Field>
                    <Button type="button" onClick={generateQuestions} disabled={busy || aiPrompt.trim().length < 10}>{generating ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Sparkles className="mr-2 size-4" />}{generating ? "Generating…" : "Generate questions"}</Button>
                  </div>
                </div>
              ) : null}

              <div className="space-y-4">
                {questions.map((question, questionIndex) => <QuestionCard key={questionIndex} question={question} index={questionIndex} total={questions.length} disabled={busy} onUpdate={(patch) => updateQuestion(questionIndex, patch)} onOptionChange={(optionIndex, value) => updateOption(questionIndex, optionIndex, value)} onRemove={() => removeQuestion(questionIndex)} />)}
              </div>
              <Button type="button" variant="outline" onClick={addQuestion} disabled={busy} className="w-full border-dashed"><Plus className="mr-2 size-4" /> Add another question</Button>
            </section>
          </div>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t bg-background px-6 py-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-muted-foreground">You can edit every AI-generated question before saving.</p><Button type="button" onClick={onSubmit} disabled={busy}>{loading ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}{loading ? "Creating…" : "Create quiz"}</Button></div>
      </DialogContent>
    </Dialog>
  );
};

function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <div className={`space-y-2 ${className}`}><Label>{label}</Label>{children}</div>;
}

function QuestionCard({ question, index, total, disabled, onUpdate, onOptionChange, onRemove }: { question: QuestionDraft; index: number; total: number; disabled: boolean; onUpdate: (patch: Partial<QuestionDraft>) => void; onOptionChange: (index: number, value: string) => void; onRemove: () => void }) {
  const hasAnswer = Boolean(question.correctAnswer && question.options.includes(question.correctAnswer));
  return (
    <div className="space-y-4 rounded-xl border bg-background p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{index + 1}</span><div><p className="text-sm font-semibold">Question {index + 1}</p>{hasAnswer ? <p className="text-xs text-emerald-600">One correct answer selected</p> : <p className="text-xs text-muted-foreground">Choose the correct answer below</p>}</div></div>{total > 1 ? <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} disabled={disabled} aria-label={`Remove question ${index + 1}`}><Trash2 className="size-4 text-muted-foreground" /></Button> : null}</div>
      <Textarea value={question.questionText} onChange={(event) => onUpdate({ questionText: event.target.value })} placeholder="Write the question prompt" disabled={disabled} className="min-h-24" />
      <div className="grid gap-3 sm:grid-cols-2">{question.options.map((option, optionIndex) => <div key={optionIndex} className="relative"><Input value={option} onChange={(event) => onOptionChange(optionIndex, event.target.value)} placeholder={`Option ${String.fromCharCode(65 + optionIndex)}`} disabled={disabled} className="pr-12" /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">{String.fromCharCode(65 + optionIndex)}</span></div>)}</div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_9rem]"><Field label="Correct answer"><Select value={question.correctAnswer} onValueChange={(value) => onUpdate({ correctAnswer: value })} disabled={disabled}><SelectTrigger className="min-w-0"><SelectValue placeholder="Select the correct option" className="truncate" /></SelectTrigger><SelectContent>{question.options.map((option, optionIndex) => option.trim() ? <SelectItem key={`${optionIndex}-${option}`} value={option.trim()}><span className="truncate">{String.fromCharCode(65 + optionIndex)} · {option.trim()}</span></SelectItem> : null)}</SelectContent></Select></Field><Field label="Marks"><Input type="number" min={1} value={question.points} onChange={(event) => onUpdate({ points: Math.max(1, Number(event.target.value) || 1) })} disabled={disabled} /></Field></div>
      {!hasAnswer && question.options.some(Boolean) ? <p className="flex items-center gap-1.5 text-xs text-amber-600"><AlertCircle className="size-3.5" /> Select one of the options as the correct answer.</p> : null}
    </div>
  );
}

function ToggleRow({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }) {
  return <div className="flex items-center justify-between gap-3 rounded-lg px-2 py-1"><Label className="text-sm">{label}</Label><Switch checked={checked} onCheckedChange={onCheckedChange} /></div>;
}

export default ExamGenerator;
