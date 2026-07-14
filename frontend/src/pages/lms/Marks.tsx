import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  batch?: { name?: string };
};

type Enrollment = {
  student: {
    _id?: string;
    id?: string;
    name: string;
    enrollmentNo?: string;
  };
};

type Component = {
  _id?: string;
  id?: string;
  name: string;
  type: string;
  maxMarks: number;
  courseOffering?: { title?: string };
  marks?: Array<{
    studentId: string;
    marks?: number;
    grade?: string;
    remarks?: string;
  }>;
};

const componentTypes = [
  "INTERNAL",
  "PRACTICAL",
  "VIVA",
  "MID_SEM",
  "END_SEM",
  "ASSIGNMENT",
  "QUIZ",
  "PROJECT",
  "OTHER",
];

export default function Marks() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const canManage = user?.role === "admin" || user?.role === "teacher";
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(
    () => searchParams.get("courseOfferingId") || ""
  );
  const [components, setComponents] = useState<Component[]>([]);
  const [selectedComponentId, setSelectedComponentId] = useState("");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [componentName, setComponentName] = useState("");
  const [componentType, setComponentType] = useState("INTERNAL");
  const [maxMarks, setMaxMarks] = useState(30);
  const [scoreReport, setScoreReport] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedComponent = useMemo(
    () => components.find((component) => (component._id || component.id) === selectedComponentId),
    [components, selectedComponentId]
  );

  useEffect(() => {
    if (canManage) {
      fetchCourseOfferings();
    } else {
      fetchScoreReport();
    }
  }, [canManage]);

  useEffect(() => {
    const fromUrl = searchParams.get("courseOfferingId");
    if (fromUrl && fromUrl !== selectedCourseId) {
      setSelectedCourseId(fromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!selectedCourseId || !canManage) return;
    fetchComponents(selectedCourseId);
    fetchEnrollments(selectedCourseId);
  }, [selectedCourseId, canManage]);

  useEffect(() => {
    const existingMarks: Record<string, string> = {};
    for (const enrollment of enrollments) {
      const studentId = enrollment.student._id || enrollment.student.id || "";
      const row = selectedComponent?.marks?.find((mark) => mark.studentId === studentId);
      existingMarks[studentId] = row?.marks == null ? "" : String(row.marks);
    }
    setMarks(existingMarks);
  }, [enrollments, selectedComponent]);

  const fetchCourseOfferings = async () => {
    try {
      const { data } = await api.get("/course-offerings");
      setCourseOfferings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load course offerings");
    }
  };

  const fetchComponents = async (courseOfferingId: string) => {
    try {
      const { data } = await api.get(`/assessment-components?courseOfferingId=${courseOfferingId}`);
      setComponents(Array.isArray(data) ? data : []);
      setSelectedComponentId("");
    } catch (error) {
      console.log(error);
      toast.error("Failed to load assessment components");
    }
  };

  const fetchEnrollments = async (courseOfferingId: string) => {
    try {
      const { data } = await api.get(`/course-offerings/${courseOfferingId}/enrollments`);
      setEnrollments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load enrolled students");
    }
  };

  const fetchScoreReport = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/score-report/me");
      setScoreReport(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load score report");
    } finally {
      setLoading(false);
    }
  };

  const createComponent = async () => {
    if (!selectedCourseId || !componentName || !maxMarks) {
      toast.error("Course, component name, and max marks are required");
      return;
    }

    try {
      await api.post("/assessment-components", {
        courseOfferingId: selectedCourseId,
        name: componentName,
        type: componentType,
        maxMarks,
      });
      toast.success("Assessment component created");
      setComponentName("");
      setMaxMarks(30);
      fetchComponents(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create component");
    }
  };

  const saveMarks = async () => {
    if (!selectedComponentId) {
      toast.error("Select an assessment component");
      return;
    }

    const rows = Object.entries(marks)
      .filter(([, value]) => value !== "")
      .map(([studentId, value]) => ({
        studentId,
        marks: Number(value),
      }));

    if (rows.length === 0) {
      toast.error("Enter marks for at least one student");
      return;
    }

    try {
      await api.put(`/assessment-components/${selectedComponentId}/marks`, { marks: rows });
      toast.success("Marks saved");
      fetchComponents(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save marks");
    }
  };

  const publishResult = async () => {
    if (!selectedComponentId || !selectedCourseId || !selectedComponent) {
      toast.error("Select a component first");
      return;
    }

    try {
      const { data } = await api.post("/result-declarations", {
        title: `${selectedComponent.name} Result`,
        scope: "COURSE_OFFERING",
        courseOfferingId: selectedCourseId,
        componentIds: [selectedComponentId],
      });
      await api.post(`/result-declarations/${data._id || data.id}/publish`);
      toast.success("Result published");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to publish result");
    }
  };

  if (!canManage) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Score Report</h1>
          <p className="text-muted-foreground">Published results and component marks.</p>
        </div>

        {loading ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Loading score report...
            </CardContent>
          </Card>
        ) : scoreReport.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              No published result available yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {scoreReport.map((result: any) => (
              <Card key={result._id || result.id}>
                <CardHeader>
                  <CardTitle>{result.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {result.courseOffering?.title}
                  </p>
                </CardHeader>
                <CardContent className="space-y-2">
                  {result.marks?.map((mark: any) => (
                    <div
                      key={mark._id || mark.id}
                      className="flex items-center justify-between rounded-md border p-3"
                    >
                      <div>
                        <div className="font-medium">{mark.component?.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {mark.grade || mark.remarks || "-"}
                        </div>
                      </div>
                      <Badge>{mark.marks ?? "-"} marks</Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Marks</h1>
        <p className="text-muted-foreground">
          Create internal/practical components, upload marks, and publish results.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Course</CardTitle>
        </CardHeader>
        <CardContent className="max-w-xl">
          <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
            <SelectTrigger>
              <SelectValue placeholder="Select course offering" />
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
        </CardContent>
      </Card>

      {selectedCourseId && (
        <Card>
          <CardHeader>
            <CardTitle>Create Component</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={componentName}
                onChange={(event) => setComponentName(event.target.value)}
                placeholder="Internal 1"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={componentType} onValueChange={setComponentType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {componentTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
            <div className="flex items-end">
              <Button onClick={createComponent}>Create</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Upload Marks</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-md space-y-2">
            <Label>Assessment Component</Label>
            <Select value={selectedComponentId} onValueChange={setSelectedComponentId}>
              <SelectTrigger>
                <SelectValue placeholder="Select component" />
              </SelectTrigger>
              <SelectContent>
                {components.map((component) => {
                  const id = component._id || component.id || "";
                  return (
                    <SelectItem key={id} value={id}>
                      {component.name} ({component.maxMarks})
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Enrollment</TableHead>
                <TableHead>Marks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {enrollments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                    Select a course with enrolled students.
                  </TableCell>
                </TableRow>
              ) : (
                enrollments.map((enrollment) => {
                  const studentId = enrollment.student._id || enrollment.student.id || "";
                  return (
                    <TableRow key={studentId}>
                      <TableCell>{enrollment.student.name}</TableCell>
                      <TableCell>{enrollment.student.enrollmentNo || "-"}</TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min={0}
                          max={selectedComponent?.maxMarks || undefined}
                          value={marks[studentId] || ""}
                          onChange={(event) =>
                            setMarks((current) => ({
                              ...current,
                              [studentId]: event.target.value,
                            }))
                          }
                          className="max-w-32"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <div className="flex flex-wrap gap-2">
            <Button onClick={saveMarks} disabled={!selectedComponentId}>
              Save Marks
            </Button>
            <Button variant="outline" onClick={publishResult} disabled={!selectedComponentId}>
              Publish Result
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
