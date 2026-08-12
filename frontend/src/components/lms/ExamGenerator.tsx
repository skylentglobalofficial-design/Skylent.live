import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { DateTimePicker } from "@/components/ui/date-time-picker";

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  batch?: { name?: string };
};

type QuestionDraft = {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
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
  const [loading, setLoading] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);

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
    setQuestions((current) =>
      current.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question
      )
    );
  };

  const updateOption = (questionIndex: number, optionIndex: number, value: string) => {
    setQuestions((current) =>
      current.map((question, index) => {
        if (index !== questionIndex) return question;

        const options = [...question.options];
        const previousOption = options[optionIndex];
        options[optionIndex] = value;

        return {
          ...question,
          options,
          correctAnswer:
            question.correctAnswer === previousOption ? value : question.correctAnswer,
        };
      })
    );
  };

  const addQuestion = () => {
    setQuestions((current) => [...current, emptyQuestion()]);
  };

  const removeQuestion = (index: number) => {
    setQuestions((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const onSubmit = async () => {
    if (!courseOfferingId) {
      toast.error("Select a course offering");
      return;
    }
    if (!title.trim()) {
      toast.error("Exam title is required");
      return;
    }
    if (!closesAt) {
      toast.error("Close time is required");
      return;
    }

    const cleanedQuestions = questions.map((question, index) => ({
      questionText: question.questionText.trim(),
      type: "MCQ",
      options: question.options.map((option) => option.trim()).filter(Boolean),
      correctAnswer: question.correctAnswer.trim(),
      points: Number(question.points) || 1,
      orderIndex: index,
    }));

    const invalidQuestion = cleanedQuestions.find(
      (question) =>
        !question.questionText ||
        question.options.length < 2 ||
        !question.correctAnswer ||
        !question.options.includes(question.correctAnswer)
    );

    if (invalidQuestion) {
      toast.error("Each question needs text, at least two options, and a valid answer");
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

      toast.success("Exam created");
      onSuccess();
      onOpenChange(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create exam");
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
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Create Exam</DialogTitle>
          <DialogDescription>
            Add MCQ questions, marks, attempt limits, and the exam time slot.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Course Offering</Label>
              <Select
                value={courseOfferingId}
                onValueChange={setCourseOfferingId}
                disabled={loadingOptions || loading}
              >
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
              <Input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Computer Networks Quiz 1"
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label>Opens At</Label>
              <DateTimePicker
                value={opensAt}
                onChange={setOpensAt}
                disabled={loading}
                placeholder="Pick open date & time"
              />
            </div>
            <div className="space-y-2">
              <Label>Closes At</Label>
              <DateTimePicker
                value={closesAt}
                onChange={setClosesAt}
                disabled={loading}
                placeholder="Pick close date & time"
              />
            </div>
            <div className="space-y-2">
              <Label>Duration Minutes</Label>
              <Input
                type="number"
                min={1}
                value={duration}
                onChange={(event) => setDuration(Number(event.target.value))}
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label>Max Attempts</Label>
              <Input
                type="number"
                min={1}
                value={maxAttempts}
                onChange={(event) => setMaxAttempts(Number(event.target.value))}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid gap-3 rounded-md border p-4 md:grid-cols-3">
            <ToggleRow
              label="Randomize"
              checked={randomizeQuestions}
              onCheckedChange={setRandomizeQuestions}
            />
            <ToggleRow
              label="Instant Score"
              checked={showScoreImmediately}
              onCheckedChange={setShowScoreImmediately}
            />
            <ToggleRow
              label="Publish Now"
              checked={publishNow}
              onCheckedChange={setPublishNow}
            />
          </div>

          <div className="space-y-4">
            {questions.map((question, questionIndex) => (
              <div key={questionIndex} className="space-y-3 rounded-md border p-4">
                <div className="flex items-center justify-between gap-3">
                  <Label>Question {questionIndex + 1}</Label>
                  {questions.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => removeQuestion(questionIndex)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
                <Textarea
                  value={question.questionText}
                  onChange={(event) =>
                    updateQuestion(questionIndex, { questionText: event.target.value })
                  }
                  placeholder="Write the question"
                  disabled={loading}
                />
                <div className="grid gap-3 md:grid-cols-2">
                  {question.options.map((option, optionIndex) => (
                    <Input
                      key={optionIndex}
                      value={option}
                      onChange={(event) =>
                        updateOption(questionIndex, optionIndex, event.target.value)
                      }
                      placeholder={`Option ${optionIndex + 1}`}
                      disabled={loading}
                    />
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Correct Answer</Label>
                    <Select
                      value={question.correctAnswer}
                      onValueChange={(value) =>
                        updateQuestion(questionIndex, { correctAnswer: value })
                      }
                      disabled={loading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select correct option" />
                      </SelectTrigger>
                      <SelectContent>
                        {question.options
                          .map((option) => option.trim())
                          .filter(Boolean)
                          .map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Marks</Label>
                    <Input
                      type="number"
                      min={1}
                      value={question.points}
                      onChange={(event) =>
                        updateQuestion(questionIndex, {
                          points: Number(event.target.value),
                        })
                      }
                      disabled={loading}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
            <Button type="button" variant="outline" onClick={addQuestion} disabled={loading}>
              <Plus className="mr-2 size-4" /> Add Question
            </Button>
            <Button type="button" onClick={onSubmit} disabled={loading}>
              {loading ? "Creating..." : "Create Exam"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

function ToggleRow({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Label>{label}</Label>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export default ExamGenerator;
