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
};

type FeedbackQuestion = {
  _id?: string;
  id?: string;
  prompt: string;
  type: "RATING" | "TEXT" | "YES_NO" | "SINGLE_CHOICE" | "MULTI_CHOICE";
  options?: string[];
  maxRating?: number;
};

type FeedbackForm = {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status: string;
  audience?: string;
  courseOffering?: { title?: string };
  questions?: FeedbackQuestion[];
  _count?: { questions?: number; responses?: number };
};

export default function Feedback() {
  const { user } = useAuth();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [forms, setForms] = useState<FeedbackForm[]>([]);
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [selectedForm, setSelectedForm] = useState<FeedbackForm | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [audience, setAudience] = useState("ALL");
  const [courseOfferingId, setCourseOfferingId] = useState("");
  const [questionPrompt, setQuestionPrompt] = useState("");
  const [questionType, setQuestionType] = useState<FeedbackQuestion["type"]>("RATING");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchForms();
    if (canManage) fetchCourseOfferings();
  }, [canManage]);

  const fetchForms = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/feedback/forms");
      setForms(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load feedback forms");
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

  const openForm = async (formId: string) => {
    try {
      const { data } = await api.get(`/feedback/forms/${formId}`);
      setSelectedForm(data);
      setAnswers({});
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to open form");
    }
  };

  const createForm = async () => {
    if (!title.trim() || !questionPrompt.trim()) {
      toast.error("Title and at least one question are required");
      return;
    }

    try {
      await api.post("/feedback/forms", {
        title: title.trim(),
        description: description || undefined,
        audience,
        courseOfferingId: audience === "COURSE_OFFERING" ? courseOfferingId : undefined,
        status: "PUBLISHED",
        questions: [
          {
            prompt: questionPrompt.trim(),
            type: questionType,
            maxRating: questionType === "RATING" ? 5 : undefined,
            options:
              questionType === "YES_NO"
                ? ["Yes", "No"]
                : questionType === "SINGLE_CHOICE"
                  ? ["Option 1", "Option 2"]
                  : undefined,
          },
        ],
      });
      toast.success("Feedback form published");
      setTitle("");
      setDescription("");
      setQuestionPrompt("");
      fetchForms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create feedback form");
    }
  };

  const submitResponse = async () => {
    if (!selectedForm) return;

    const payload = (selectedForm.questions || []).map((question) => {
      const id = question._id || question.id || "";
      const value = answers[id];
      return {
        questionId: id,
        ...(question.type === "RATING" ? { rating: Number(value) } : {}),
        ...(question.type === "TEXT" ? { textValue: value } : {}),
        ...(question.type === "YES_NO" || question.type === "SINGLE_CHOICE"
          ? { values: [value] }
          : {}),
      };
    });

    if (payload.some((answer) => !("rating" in answer) && !("textValue" in answer) && !("values" in answer))) {
      toast.error("Answer every question before submitting");
      return;
    }

    try {
      await api.post(`/feedback/forms/${selectedForm._id || selectedForm.id}/responses`, {
        answers: payload,
      });
      toast.success("Feedback submitted");
      setSelectedForm(null);
      fetchForms();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to submit feedback");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Feedback</h1>
        <p className="text-muted-foreground">
          Publish feedback forms and collect structured responses.
        </p>
      </div>

      {canManage && (
        <Card>
          <CardHeader>
            <CardTitle>Create Feedback Form</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All</SelectItem>
                  <SelectItem value="STUDENTS">Students</SelectItem>
                  <SelectItem value="FACULTY">Faculty</SelectItem>
                  <SelectItem value="COURSE_OFFERING">Course Offering</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {audience === "COURSE_OFFERING" && (
              <div className="space-y-2 md:col-span-2">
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
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-2 md:col-span-2">
              <Label>Description</Label>
              <Textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Question</Label>
              <Input
                value={questionPrompt}
                onChange={(event) => setQuestionPrompt(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Question Type</Label>
              <Select
                value={questionType}
                onValueChange={(value) => setQuestionType(value as FeedbackQuestion["type"])}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="RATING">Rating</SelectItem>
                  <SelectItem value="TEXT">Text</SelectItem>
                  <SelectItem value="YES_NO">Yes/No</SelectItem>
                  <SelectItem value="SINGLE_CHOICE">Choice</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Button onClick={createForm}>Publish Form</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Forms</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="py-10 text-center text-muted-foreground">Loading forms...</div>
            ) : forms.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">No feedback forms yet.</div>
            ) : (
              forms.map((form) => {
                const id = form._id || form.id || "";
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => openForm(id)}
                    className="w-full rounded-md border p-4 text-left hover:bg-muted/60"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="font-medium">{form.title}</div>
                        <div className="text-sm text-muted-foreground">
                          {form.courseOffering?.title || form.audience || "General"}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Badge>{form.status}</Badge>
                        <Badge variant="outline">{form._count?.responses || 0} responses</Badge>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{selectedForm ? selectedForm.title : "Response"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!selectedForm ? (
              <div className="py-10 text-center text-muted-foreground">
                Select a form to answer or inspect.
              </div>
            ) : (
              <>
                {selectedForm.description && <p>{selectedForm.description}</p>}
                {(selectedForm.questions || []).map((question) => {
                  const id = question._id || question.id || "";
                  return (
                    <div key={id} className="space-y-2 rounded-md border p-3">
                      <Label>{question.prompt}</Label>
                      {question.type === "TEXT" ? (
                        <Textarea
                          value={answers[id] || ""}
                          onChange={(event) =>
                            setAnswers((current) => ({
                              ...current,
                              [id]: event.target.value,
                            }))
                          }
                        />
                      ) : (
                        <Select
                          value={answers[id] || ""}
                          onValueChange={(value) =>
                            setAnswers((current) => ({ ...current, [id]: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select answer" />
                          </SelectTrigger>
                          <SelectContent>
                            {question.type === "RATING"
                              ? Array.from({ length: question.maxRating || 5 }, (_, index) => (
                                  <SelectItem key={index + 1} value={String(index + 1)}>
                                    {index + 1}
                                  </SelectItem>
                                ))
                              : (question.options || ["Yes", "No"]).map((option) => (
                                  <SelectItem key={option} value={option}>
                                    {option}
                                  </SelectItem>
                                ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  );
                })}
                <Button onClick={submitResponse}>Submit Response</Button>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
