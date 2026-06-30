import { useEffect, useState } from "react";
import { toast } from "sonner";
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
  submissions?: { textContent?: string; marksObtained?: number | null }[];
  _count?: { submissions?: number };
};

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
  const [loading, setLoading] = useState(false);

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
      const { data } = await api.get("/course-offerings");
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
    if (!textContent) {
      toast.error("Submission text is required");
      return;
    }

    try {
      await api.post(`/assignments/${assignmentId}/submissions`, { textContent });
      toast.success("Assignment submitted");
      setSubmissionText((current) => ({ ...current, [assignmentId]: "" }));
      fetchAssignments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to submit assignment");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assignments</h1>
        <p className="text-muted-foreground">
          Create, publish, submit, and track assignment work.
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
                    const id = course._id || course.id || "";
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
              <Button onClick={createAssignment}>Create Assignment</Button>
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
            const id = assignment._id || assignment.id || "";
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
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {submitted ? (
                        <Badge variant="secondary">
                          Submitted
                          {submitted.marksObtained != null
                            ? ` - ${submitted.marksObtained}/${assignment.maxMarks}`
                            : ""}
                        </Badge>
                      ) : (
                        <>
                          <Textarea
                            placeholder="Write your answer or paste submission notes"
                            value={submissionText[id] || ""}
                            onChange={(event) =>
                              setSubmissionText((current) => ({
                                ...current,
                                [id]: event.target.value,
                              }))
                            }
                          />
                          <Button onClick={() => submitAssignment(id)}>Submit</Button>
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
