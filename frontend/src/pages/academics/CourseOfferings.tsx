import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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

type IdName = { id?: string; _id?: string; name: string; code?: string };
type Offering = {
  id?: string;
  _id?: string;
  title: string;
  status?: string;
  subject?: IdName;
  batch?: IdName;
  program?: IdName;
  semester?: IdName;
  academicYear?: IdName;
  teachingAssignments?: Array<{
    faculty?: { id?: string; _id?: string; name?: string; email?: string };
  }>;
  _count?: { enrollments?: number; contentSections?: number };
};

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

export default function CourseOfferings() {
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [years, setYears] = useState<IdName[]>([]);
  const [programs, setPrograms] = useState<IdName[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [semesters, setSemesters] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<IdName[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [programId, setProgramId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [semesterId, setSemesterId] = useState("");
  const [yearId, setYearId] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [enrollBatchStudents, setEnrollBatchStudents] = useState(true);

  const filteredSemesters = useMemo(() => {
    if (!yearId) return semesters;
    return semesters.filter(
      (semester) => (semester.academicYearId || semester.academicYear?._id || semester.academicYear?.id) === yearId
    );
  }, [semesters, yearId]);

  const selectedBatch = useMemo(
    () => batches.find((batch) => getId(batch) === batchId),
    [batches, batchId]
  );

  const load = async () => {
    try {
      setLoading(true);
      const [
        offeringsRes,
        yearsRes,
        programsRes,
        batchesRes,
        semestersRes,
        subjectsRes,
        teachersRes,
      ] = await Promise.all([
        api.get("/course-offerings"),
        api.get("/academic-years"),
        api.get("/programs"),
        api.get("/classes"),
        api.get("/semesters"),
        api.get("/subjects"),
        api.get("/users?role=teacher&limit=100"),
      ]);

      setOfferings(Array.isArray(offeringsRes.data) ? offeringsRes.data : []);
      setYears(yearsRes.data.years || yearsRes.data || []);
      setPrograms(Array.isArray(programsRes.data) ? programsRes.data : []);
      setBatches(batchesRes.data.classes || batchesRes.data || []);
      setSemesters(Array.isArray(semestersRes.data) ? semestersRes.data : []);
      setSubjects(subjectsRes.data.subjects || subjectsRes.data || []);
      setTeachers(teachersRes.data.users || teachersRes.data || []);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load course offerings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedBatch) return;
    if (selectedBatch.program?._id || selectedBatch.program?.id) {
      setProgramId(getId(selectedBatch.program));
    }
    if (selectedBatch.academicYear?._id || selectedBatch.academicYear?.id) {
      setYearId(getId(selectedBatch.academicYear));
    }
    if (selectedBatch.currentSemester?._id || selectedBatch.currentSemester?.id) {
      setSemesterId(getId(selectedBatch.currentSemester));
    }
  }, [selectedBatch]);

  useEffect(() => {
    if (!subjectId || title.trim()) return;
    const subject = subjects.find((item) => getId(item) === subjectId);
    if (subject) {
      const batchName = selectedBatch?.name ? ` — ${selectedBatch.name}` : "";
      setTitle(`${subject.name}${batchName}`);
    }
  }, [subjectId, subjects, selectedBatch, title]);

  const createOffering = async () => {
    if (!title || !subjectId || !programId || !batchId || !semesterId || !yearId) {
      toast.error("Fill all required course offering fields");
      return;
    }

    try {
      setSaving(true);
      await api.post("/course-offerings", {
        title,
        subjectId,
        programId,
        batchId,
        semesterId,
        academicYearId: yearId,
        facultyId: facultyId || undefined,
        enrollBatchStudents,
        status: "PUBLISHED",
      });
      toast.success("Course offering created");
      setTitle("");
      setSubjectId("");
      setFacultyId("");
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create course offering");
    } finally {
      setSaving(false);
    }
  };

  const enrollFromBatch = async (offeringId: string) => {
    try {
      const { data } = await api.post(`/course-offerings/${offeringId}/enrollments/from-batch`);
      toast.success(`Enrolled ${Array.isArray(data) ? data.length : 0} students from batch`);
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to enroll batch students");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Course Offerings</h1>
        <p className="text-muted-foreground">
          Connect a subject to a class/batch for a term, assign a teacher, and enroll students.
          This unlocks materials, assignments, exams, attendance, and marks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create course offering</CardTitle>
          <CardDescription>
            One-click setup: subject + class + semester + teacher + auto-enroll batch.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-2">
            <Label>Class / Batch *</Label>
            <Select value={batchId} onValueChange={setBatchId}>
              <SelectTrigger>
                <SelectValue placeholder="Select class" />
              </SelectTrigger>
              <SelectContent>
                {batches.map((batch) => (
                  <SelectItem key={getId(batch)} value={getId(batch)}>
                    {batch.name}
                    {batch.studentCount != null || batch._count?.students != null
                      ? ` (${batch.studentCount ?? batch._count?.students} students)`
                      : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Subject *</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger>
                <SelectValue placeholder="Select subject" />
              </SelectTrigger>
              <SelectContent>
                {subjects.map((subject) => (
                  <SelectItem key={getId(subject)} value={getId(subject)}>
                    {subject.code ? `${subject.code} — ` : ""}
                    {subject.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Teacher</Label>
            <Select value={facultyId} onValueChange={setFacultyId}>
              <SelectTrigger>
                <SelectValue placeholder="Assign teacher" />
              </SelectTrigger>
              <SelectContent>
                {teachers.map((teacher) => (
                  <SelectItem key={getId(teacher)} value={getId(teacher)}>
                    {teacher.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Program / Branch *</Label>
            <Select value={programId} onValueChange={setProgramId}>
              <SelectTrigger>
                <SelectValue placeholder="Select program" />
              </SelectTrigger>
              <SelectContent>
                {programs.map((program) => (
                  <SelectItem key={getId(program)} value={getId(program)}>
                    {program.code ? `${program.code} — ` : ""}
                    {program.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Academic Year *</Label>
            <Select value={yearId} onValueChange={setYearId}>
              <SelectTrigger>
                <SelectValue placeholder="Select year" />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={getId(year)} value={getId(year)}>
                    {year.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Semester *</Label>
            <Select value={semesterId} onValueChange={setSemesterId}>
              <SelectTrigger>
                <SelectValue placeholder="Select semester" />
              </SelectTrigger>
              <SelectContent>
                {filteredSemesters.map((semester) => (
                  <SelectItem key={getId(semester)} value={getId(semester)}>
                    {semester.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 md:col-span-2 xl:col-span-2">
            <Label>Offering title *</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="DBMS — CSE 2024 Section A"
            />
          </div>

          <div className="flex items-center gap-2 pt-7">
            <Checkbox
              id="enroll-batch"
              checked={enrollBatchStudents}
              onCheckedChange={(checked) => setEnrollBatchStudents(Boolean(checked))}
            />
            <Label htmlFor="enroll-batch" className="font-normal">
              Auto-enroll all students in this batch
            </Label>
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <Button onClick={createOffering} disabled={saving}>
              {saving ? "Creating…" : "Create course offering"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active offerings</CardTitle>
          <CardDescription>
            Teachers and enrollment counts for each subject-class mapping.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Teacher</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6}>Loading…</TableCell>
                </TableRow>
              ) : offerings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground">
                    No course offerings yet. Create one above to unlock LMS modules.
                  </TableCell>
                </TableRow>
              ) : (
                offerings.map((offering) => {
                  const id = getId(offering);
                  const teacher =
                    offering.teachingAssignments?.[0]?.faculty?.name || "Unassigned";
                  return (
                    <TableRow key={id}>
                      <TableCell>
                        <div className="font-medium">{offering.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {offering.subject?.code || offering.subject?.name} ·{" "}
                          {offering.semester?.name || "—"}
                        </div>
                      </TableCell>
                      <TableCell>{offering.batch?.name || "—"}</TableCell>
                      <TableCell>{teacher}</TableCell>
                      <TableCell>{offering._count?.enrollments || 0}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{offering.status || "—"}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => enrollFromBatch(id)}
                        >
                          Enroll batch
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
