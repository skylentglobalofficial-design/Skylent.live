import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  Filter,
  GraduationCap,
  Inbox,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  batch?: { name?: string };
};

type Assignment = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  dueDate: string;
  maxMarks: number;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  courseOffering?: { title?: string };
  submissions?: Array<{
    textContent?: string;
    fileUrl?: string;
    marksObtained?: number | null;
    feedback?: string | null;
  }>;
  _count?: { submissions?: number };
};

type SubmissionRow = {
  _id?: string;
  id?: string;
  studentId?: string;
  textContent?: string | null;
  fileUrl?: string | null;
  marksObtained?: number | null;
  feedback?: string | null;
  submittedAt?: string;
  student?: {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    enrollmentNo?: string;
  };
};

type StudentFilter = "all" | "todo" | "submitted" | "graded";

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

function formatDue(dateStr: string) {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isOverdue(dateStr: string, submitted: boolean) {
  if (submitted) return false;
  return new Date(dateStr).getTime() < Date.now();
}

function statusBadgeVariant(status: Assignment["status"]) {
  if (status === "PUBLISHED") return "default" as const;
  if (status === "CLOSED") return "secondary" as const;
  return "outline" as const;
}

export default function Assignments() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [courseOfferingId, setCourseOfferingId] = useState(
    () => searchParams.get("courseOfferingId") || ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [maxMarks, setMaxMarks] = useState(100);
  const [submissionText, setSubmissionText] = useState<Record<string, string>>({});
  const [submissionFiles, setSubmissionFiles] = useState<Record<string, File | null>>({});
  const [loading, setLoading] = useState(false);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [marksDraft, setMarksDraft] = useState<Record<string, string>>({});
  const [feedbackDraft, setFeedbackDraft] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<StudentFilter>("all");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    fetchAssignments();
    if (canManage) fetchCourseOfferings();
  }, [canManage]);

  useEffect(() => {
    const fromUrl = searchParams.get("courseOfferingId");
    if (fromUrl) {
      setCourseOfferingId(fromUrl);
      setShowCreate(true);
    }
  }, [searchParams]);

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/assignments");
      setAssignments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load assignments");
    } finally {
      setLoading(false);
    }
  };

  const fetchCourseOfferings = async () => {
    try {
      const params =
        user?.role === "teacher"
          ? `?facultyId=${user._id || (user as any).id}`
          : "";
      const { data } = await api.get(`/course-offerings${params}`);
      setCourseOfferings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load course offerings");
    }
  };

  const createAssignment = async () => {
    if (!courseOfferingId || !title || !dueDate) {
      toast.error("Course, title, and due date are required");
      return;
    }

    try {
      await api.post("/assignments", {
        courseOfferingId,
        title,
        description: description || undefined,
        dueDate,
        maxMarks,
        status: "PUBLISHED",
      });
      toast.success("Assignment created");
      setTitle("");
      setDescription("");
      setDueDate("");
      setMaxMarks(100);
      setShowCreate(false);
      fetchAssignments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create assignment");
    }
  };

  const updateStatus = async (assignmentId: string, status: Assignment["status"]) => {
    try {
      await api.patch(`/assignments/${assignmentId}`, { status });
      toast.success("Assignment updated");
      fetchAssignments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update assignment");
    }
  };

  const submitAssignment = async (assignmentId: string) => {
    const textContent = submissionText[assignmentId]?.trim();
    const file = submissionFiles[assignmentId];

    if (!textContent && !file) {
      toast.error("Add notes and/or upload a file");
      return;
    }

    try {
      let fileUrl: string | undefined;
      if (file) {
        const formData = new FormData();
        formData.append("file", file);
        const uploadRes = await api.post("/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        fileUrl = uploadRes.data?.url || uploadRes.data?.data?.url;
        if (!fileUrl) {
          throw new Error("Upload failed");
        }
      }

      await api.post(`/assignments/${assignmentId}/submissions`, {
        textContent: textContent || undefined,
        fileUrl,
      });
      toast.success("Assignment submitted");
      setSubmissionText((current) => ({ ...current, [assignmentId]: "" }));
      setSubmissionFiles((current) => ({ ...current, [assignmentId]: null }));
      fetchAssignments();
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || error.message || "Failed to submit assignment"
      );
    }
  };

  const loadSubmissions = async (assignmentId: string) => {
    const { data } = await api.get(`/assignments/${assignmentId}/submissions`);
    const rows = Array.isArray(data) ? data : [];
    setSubmissions(rows);
    const marks: Record<string, string> = {};
    const feedback: Record<string, string> = {};
    rows.forEach((row: SubmissionRow) => {
      const studentId = row.studentId || getId(row.student);
      marks[studentId] =
        row.marksObtained != null ? String(row.marksObtained) : "";
      feedback[studentId] = row.feedback || "";
    });
    setMarksDraft(marks);
    setFeedbackDraft(feedback);
  };

  const openGrading = async (assignmentId: string) => {
    try {
      if (gradingId === assignmentId) {
        setGradingId(null);
        return;
      }
      setGradingId(assignmentId);
      await loadSubmissions(assignmentId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load submissions");
    }
  };

  const gradeSubmission = async (assignmentId: string, studentId: string) => {
    const marksObtained = Number(marksDraft[studentId]);
    if (Number.isNaN(marksObtained)) {
      toast.error("Enter valid marks");
      return;
    }
    try {
      await api.put(`/assignments/${assignmentId}/submissions/${studentId}/grade`, {
        marksObtained,
        feedback: feedbackDraft[studentId] || undefined,
      });
      toast.success("Graded successfully");
      await loadSubmissions(assignmentId);
      fetchAssignments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to grade submission");
    }
  };

  const studentStats = useMemo(() => {
    let todo = 0;
    let submitted = 0;
    let graded = 0;
    for (const a of assignments) {
      const sub = a.submissions?.[0];
      if (!sub) todo += 1;
      else if (sub.marksObtained != null) graded += 1;
      else submitted += 1;
    }
    return { todo, submitted, graded, total: assignments.length };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    if (canManage || filter === "all") return assignments;
    return assignments.filter((a) => {
      const sub = a.submissions?.[0];
      if (filter === "todo") return !sub;
      if (filter === "submitted") return Boolean(sub) && sub?.marksObtained == null;
      if (filter === "graded") return sub?.marksObtained != null;
      return true;
    });
  }, [assignments, filter, canManage]);

  return (
    <div className="space-y-6 p-6 md:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
          <p className="text-muted-foreground mt-1">
            {canManage
              ? "Create work for your courses, review submissions, and grade students."
              : "View due work, submit files, and check grades and feedback."}
          </p>
        </div>
        {canManage && (
          <Button onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? "Hide form" : "New assignment"}
          </Button>
        )}
      </div>

      {/* Student summary */}
      {!canManage && assignments.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryTile
            icon={Inbox}
            label="To do"
            value={studentStats.todo}
            tone="amber"
            active={filter === "todo"}
            onClick={() => setFilter(filter === "todo" ? "all" : "todo")}
          />
          <SummaryTile
            icon={Clock}
            label="Submitted"
            value={studentStats.submitted}
            tone="blue"
            active={filter === "submitted"}
            onClick={() => setFilter(filter === "submitted" ? "all" : "submitted")}
          />
          <SummaryTile
            icon={CheckCircle2}
            label="Graded"
            value={studentStats.graded}
            tone="green"
            active={filter === "graded"}
            onClick={() => setFilter(filter === "graded" ? "all" : "graded")}
          />
        </div>
      )}

      {/* Create form (faculty) */}
      {canManage && showCreate && (
        <Card className="border-primary/20 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Create assignment</CardTitle>
            <CardDescription>
              Published immediately so enrolled students can submit.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 md:col-span-2">
              <Label>Course *</Label>
              <Select value={courseOfferingId} onValueChange={setCourseOfferingId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select course offering" />
                </SelectTrigger>
                <SelectContent>
                  {courseOfferings.map((course) => {
                    const id = getId(course);
                    return (
                      <SelectItem key={id} value={id}>
                        {course.title}
                        {course.batch?.name ? ` — ${course.batch.name}` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Lab report 1"
              />
            </div>
            <div className="space-y-2">
              <Label>Due date *</Label>
              <Input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Max marks</Label>
              <Input
                type="number"
                min={1}
                value={maxMarks}
                onChange={(e) => setMaxMarks(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Instructions (optional)</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What students should submit…"
                rows={3}
              />
            </div>
            <div className="md:col-span-2 flex gap-2">
              <Button onClick={createAssignment}>Create & publish</Button>
              <Button variant="ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter bar (student) */}
      {!canManage && !loading && assignments.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-muted-foreground">Show:</span>
          {(
            [
              ["all", "All"],
              ["todo", "To do"],
              ["submitted", "Submitted"],
              ["graded", "Graded"],
            ] as const
          ).map(([key, label]) => (
            <Button
              key={key}
              size="sm"
              variant={filter === key ? "default" : "outline"}
              className="h-8"
              onClick={() => setFilter(key)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      {/* List */}
      <div className="space-y-4">
        {loading ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Loading assignments…
            </CardContent>
          </Card>
        ) : filteredAssignments.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-2 py-14 text-center">
              <ClipboardList className="h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">
                {assignments.length === 0
                  ? "No assignments yet"
                  : "Nothing in this filter"}
              </p>
              <p className="text-sm text-muted-foreground max-w-sm">
                {assignments.length === 0
                  ? canManage
                    ? "Create an assignment for a course offering to get started."
                    : "When faculty publish work, it will show up here."
                  : "Try another filter or view all assignments."}
              </p>
              {filter !== "all" && (
                <Button variant="outline" size="sm" onClick={() => setFilter("all")}>
                  Show all
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          filteredAssignments.map((assignment) => {
            const id = getId(assignment);
            const submitted = assignment.submissions?.[0];
            const overdue = isOverdue(assignment.dueDate, Boolean(submitted));
            const isGraded = submitted?.marksObtained != null;

            return (
              <Card
                key={id}
                className={cn(
                  "overflow-hidden shadow-sm",
                  overdue && "border-amber-300/80 dark:border-amber-800"
                )}
              >
                {/* Top meta strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant={statusBadgeVariant(assignment.status)}>
                      {assignment.status}
                    </Badge>
                    {!canManage && submitted && (
                      <Badge
                        variant="secondary"
                        className={
                          isGraded
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                            : ""
                        }
                      >
                        {isGraded
                          ? `Graded ${submitted.marksObtained}/${assignment.maxMarks}`
                          : "Submitted — awaiting grade"}
                      </Badge>
                    )}
                    {overdue && (
                      <Badge variant="outline" className="border-amber-500 text-amber-700">
                        Overdue
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <GraduationCap className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[220px]">
                      {assignment.courseOffering?.title || "Course"}
                    </span>
                  </div>
                </div>

                <CardHeader className="pb-3">
                  <CardTitle className="text-xl leading-snug">
                    {assignment.title}
                  </CardTitle>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground pt-1">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-4 w-4" />
                      Due {formatDue(assignment.dueDate)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <FileText className="h-4 w-4" />
                      {assignment.maxMarks} marks
                    </span>
                    {canManage && (
                      <span className="inline-flex items-center gap-1.5">
                        <Inbox className="h-4 w-4" />
                        {assignment._count?.submissions || 0} submission
                        {(assignment._count?.submissions || 0) === 1 ? "" : "s"}
                      </span>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-0">
                  {assignment.description && (
                    <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap rounded-lg bg-muted/30 px-3 py-2.5">
                      {assignment.description}
                    </p>
                  )}

                  <Separator />

                  {canManage ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateStatus(id, "PUBLISHED")}
                        >
                          Publish
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateStatus(id, "CLOSED")}
                        >
                          Close
                        </Button>
                        <Button size="sm" onClick={() => openGrading(id)}>
                          {gradingId === id ? "Hide submissions" : "Review & grade"}
                        </Button>
                      </div>

                      {gradingId === id && (
                        <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
                          <p className="text-sm font-semibold">Student submissions</p>
                          {submissions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              No submissions yet.
                            </p>
                          ) : (
                            submissions.map((row) => {
                              const studentId = row.studentId || getId(row.student);
                              return (
                                <div
                                  key={studentId}
                                  className="space-y-3 rounded-lg border bg-background p-4"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                      <p className="font-medium">
                                        {row.student?.name || "Student"}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {row.student?.enrollmentNo ||
                                          row.student?.email}
                                      </p>
                                    </div>
                                    {row.fileUrl && (
                                      <a
                                        href={row.fileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-sm text-primary font-medium"
                                      >
                                        <Download className="h-3.5 w-3.5" /> File
                                      </a>
                                    )}
                                  </div>
                                  {row.textContent && (
                                    <p className="rounded-md bg-muted/50 p-2.5 text-sm">
                                      {row.textContent}
                                    </p>
                                  )}
                                  <div className="grid gap-2 sm:grid-cols-[100px_1fr_auto]">
                                    <Input
                                      type="number"
                                      placeholder="Marks"
                                      value={marksDraft[studentId] || ""}
                                      onChange={(e) =>
                                        setMarksDraft((current) => ({
                                          ...current,
                                          [studentId]: e.target.value,
                                        }))
                                      }
                                    />
                                    <Input
                                      placeholder="Feedback"
                                      value={feedbackDraft[studentId] || ""}
                                      onChange={(e) =>
                                        setFeedbackDraft((current) => ({
                                          ...current,
                                          [studentId]: e.target.value,
                                        }))
                                      }
                                    />
                                    <Button
                                      onClick={() => gradeSubmission(id, studentId)}
                                    >
                                      Save grade
                                    </Button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      )}
                    </div>
                  ) : submitted ? (
                    <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        <p className="text-sm font-semibold">Your submission</p>
                      </div>
                      {submitted.textContent && (
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Notes
                          </p>
                          <p className="text-sm">{submitted.textContent}</p>
                        </div>
                      )}
                      {submitted.fileUrl && (
                        <a
                          href={submitted.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          View submitted file
                        </a>
                      )}
                      {submitted.feedback && (
                        <div className="rounded-lg border border-emerald-200/60 bg-emerald-50/50 dark:bg-emerald-950/20 dark:border-emerald-900 px-3 py-2">
                          <p className="text-xs font-medium text-muted-foreground mb-0.5">
                            Faculty feedback
                          </p>
                          <p className="text-sm">{submitted.feedback}</p>
                        </div>
                      )}
                      {isGraded && (
                        <p className="text-sm font-medium">
                          Score:{" "}
                          <span className="text-emerald-700 dark:text-emerald-400">
                            {submitted.marksObtained}/{assignment.maxMarks}
                          </span>
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed p-4 space-y-4">
                      <div>
                        <p className="text-sm font-semibold mb-1">Submit your work</p>
                        <p className="text-xs text-muted-foreground">
                          Upload a file and/or add short notes. At least one is required.
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label>Notes (optional)</Label>
                        <Textarea
                          placeholder="Anything you want faculty to know…"
                          value={submissionText[id] || ""}
                          onChange={(e) =>
                            setSubmissionText((current) => ({
                              ...current,
                              [id]: e.target.value,
                            }))
                          }
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-2">
                          <FileUp className="h-4 w-4" />
                          File (PDF, DOC, ZIP, images…)
                        </Label>
                        <Input
                          type="file"
                          onChange={(e) =>
                            setSubmissionFiles((current) => ({
                              ...current,
                              [id]: e.target.files?.[0] || null,
                            }))
                          }
                        />
                        {submissionFiles[id] && (
                          <p className="text-xs text-muted-foreground">
                            Selected: {submissionFiles[id]?.name}
                          </p>
                        )}
                      </div>
                      <Button onClick={() => submitAssignment(id)}>
                        Submit assignment
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  tone,
  active,
  onClick,
}: {
  icon: typeof Inbox;
  label: string;
  value: number;
  tone: "amber" | "blue" | "green";
  active?: boolean;
  onClick?: () => void;
}) {
  const tones = {
    amber: "border-amber-200 dark:border-amber-900",
    blue: "border-[#ff6545]/20 dark:border-[#ff6545]/40",
    green: "border-emerald-200 dark:border-emerald-900",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-xl border bg-card p-4 text-left shadow-sm transition-colors hover:bg-muted/40",
        tones[tone],
        active && "ring-2 ring-primary"
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
    </button>
  );
}
