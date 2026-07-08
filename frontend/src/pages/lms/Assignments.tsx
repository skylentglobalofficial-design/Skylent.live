import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Download, ExternalLink, FileUp } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

export default function Assignments() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [courseOfferingId, setCourseOfferingId] = useState("");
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

  useEffect(() => {
    fetchAssignments();
    if (canManage) fetchCourseOfferings();
  }, [canManage]);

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
      toast.error(error.response?.data?.message || error.message || "Failed to submit assignment");
    }
  };

  const openGrading = async (assignmentId: string) => {
    try {
      setGradingId(assignmentId);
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
      openGrading(assignmentId);
      fetchAssignments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to grade submission");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
        <p className="text-muted-foreground">
          Create, submit files of any supported format, review, and grade assignment work.
        </p>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Create Assignment</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Course Offering</Label>
              <Select value={courseOfferingId} onValueChange={setCourseOfferingId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  {courseOfferings.map((course) => {
                    const id = getId(course);
                    return (
                      <SelectItem key={id} value={id}>
                        {course.title}
                        {course.batch?.name ? ` - ${course.batch.name}` : ""}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Due Date</Label>
              <Input
                type="datetime-local"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Marks</Label>
              <Input
                type="number"
                min={1}
                value={maxMarks}
                onChange={(event) => setMaxMarks(Number(event.target.value))}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Button onClick={createAssignment}>Create & Publish</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {loading ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Loading assignments...
            </CardContent>
          </Card>
        ) : assignments.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              No assignments found.
            </CardContent>
          </Card>
        ) : (
          assignments.map((assignment) => {
            const id = getId(assignment);
            const submitted = assignment.submissions?.[0];
            return (
              <Card key={id}>
                <CardHeader>
                  <CardTitle className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <span>{assignment.title}</span>
                    <Badge>{assignment.status}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2 text-sm text-muted-foreground md:grid-cols-3">
                    <div>{assignment.courseOffering?.title || "Course"}</div>
                    <div>Due {new Date(assignment.dueDate).toLocaleString()}</div>
                    <div>{assignment.maxMarks} marks</div>
                  </div>
                  {assignment.description && <p>{assignment.description}</p>}

                  {canManage ? (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">
                          {assignment._count?.submissions || 0} submissions
                        </Badge>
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
                          Review & grade
                        </Button>
                      </div>

                      {gradingId === id && (
                        <div className="space-y-3 rounded-xl border bg-slate-50/70 p-4">
                          <p className="text-sm font-medium">Submissions</p>
                          {submissions.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No submissions yet.</p>
                          ) : (
                            submissions.map((row) => {
                              const studentId = row.studentId || getId(row.student);
                              return (
                                <div
                                  key={studentId}
                                  className="space-y-2 rounded-lg border bg-white p-3"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                      <p className="font-medium">
                                        {row.student?.name || "Student"}
                                      </p>
                                      <p className="text-xs text-muted-foreground">
                                        {row.student?.enrollmentNo || row.student?.email}
                                      </p>
                                    </div>
                                    {row.fileUrl && (
                                      <a
                                        href={row.fileUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-sm text-blue-600"
                                      >
                                        <Download className="h-3.5 w-3.5" /> File
                                      </a>
                                    )}
                                  </div>
                                  {row.textContent && (
                                    <p className="rounded-md bg-slate-50 p-2 text-sm">
                                      {row.textContent}
                                    </p>
                                  )}
                                  <div className="grid gap-2 md:grid-cols-3">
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
                                    <Button onClick={() => gradeSubmission(id, studentId)}>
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
                  ) : (
                    <div className="space-y-3">
                      {submitted ? (
                        <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
                          <Badge variant="secondary">
                            Submitted
                            {submitted.marksObtained != null
                              ? ` — ${submitted.marksObtained}/${assignment.maxMarks}`
                              : " — awaiting grade"}
                          </Badge>
                          {submitted.textContent && (
                            <p className="text-sm">{submitted.textContent}</p>
                          )}
                          {submitted.fileUrl && (
                            <a
                              href={submitted.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-sm font-medium text-blue-600"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> View submitted file
                            </a>
                          )}
                          {submitted.feedback && (
                            <p className="text-sm text-muted-foreground">
                              Feedback: {submitted.feedback}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <Textarea
                            placeholder="Write notes for your submission (optional if uploading a file)"
                            value={submissionText[id] || ""}
                            onChange={(event) =>
                              setSubmissionText((current) => ({
                                ...current,
                                [id]: event.target.value,
                              }))
                            }
                          />
                          <div className="space-y-2">
                            <Label className="flex items-center gap-2">
                              <FileUp className="h-4 w-4" /> Upload file (PDF, DOC, ZIP, images…)
                            </Label>
                            <Input
                              type="file"
                              onChange={(event) =>
                                setSubmissionFiles((current) => ({
                                  ...current,
                                  [id]: event.target.files?.[0] || null,
                                }))
                              }
                            />
                            {submissionFiles[id] && (
                              <p className="text-xs text-muted-foreground">
                                Selected: {submissionFiles[id]?.name}
                              </p>
                            )}
                          </div>
                          <Button onClick={() => submitAssignment(id)}>Submit assignment</Button>
                        </>
                      )}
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
