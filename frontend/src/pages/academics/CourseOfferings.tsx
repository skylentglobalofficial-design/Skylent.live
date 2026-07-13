import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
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
import {
  MultiSelect,
  MultiSelectContent,
  MultiSelectGroup,
  MultiSelectItem,
  MultiSelectTrigger,
  MultiSelectValue,
} from "@/components/ui/multi-select";

type IdName = { id?: string; _id?: string; name: string; code?: string };
type Offering = {
  id?: string;
  _id?: string;
  title: string;
  status?: string;
  mode?: string;
  isCertificateEnabled?: boolean;
  minWatchPct?: number;
  certificateTitle?: string;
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
  const [batchIds, setBatchIds] = useState<string[]>([]);
  const [semesterId, setSemesterId] = useState("");
  const [yearId, setYearId] = useState("");
  const [facultyId, setFacultyId] = useState("");
  const [enrollBatchStudents, setEnrollBatchStudents] = useState(true);
  const [mode, setMode] = useState<"ACADEMIC" | "CERTIFICATE">("ACADEMIC");
  const [isCertificateEnabled, setIsCertificateEnabled] = useState(false);
  const [minWatchPct, setMinWatchPct] = useState("90");
  const [certificateTitle, setCertificateTitle] = useState("");

  const filteredSemesters = useMemo(() => {
    if (!yearId) return semesters;
    return semesters.filter(
      (semester) =>
        (semester.academicYearId ||
          semester.academicYear?._id ||
          semester.academicYear?.id) === yearId
    );
  }, [semesters, yearId]);

  const filteredBatches = useMemo(() => {
    let list = batches;
    if (programId) {
      list = list.filter(
        (b) => getId(b.program) === programId || b.programId === programId
      );
    }
    if (yearId) {
      list = list.filter(
        (b) =>
          getId(b.academicYear) === yearId || b.academicYearId === yearId
      );
    }
    return list;
  }, [batches, programId, yearId]);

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
    if (!subjectId || title.trim()) return;
    const subject = subjects.find((item) => getId(item) === subjectId);
    if (subject) setTitle(subject.name);
  }, [subjectId, subjects, title]);

  // Drop selected batches that no longer match filters
  useEffect(() => {
    const allowed = new Set(filteredBatches.map((b) => getId(b)));
    setBatchIds((prev) => prev.filter((id) => allowed.has(id)));
  }, [filteredBatches]);

  const createOffering = async () => {
    if (!subjectId || !programId || batchIds.length === 0 || !semesterId || !yearId) {
      toast.error(
        mode === "CERTIFICATE"
          ? "Select subject, program, year, semester, and at least one class (optional enroll later)"
          : "Select subject, program, year, semester, and one or more classes"
      );
      if (batchIds.length === 0) return;
      if (!subjectId || !programId || !semesterId || !yearId) return;
    }

    try {
      setSaving(true);
      const payload = {
        title: title.trim() || undefined,
        subjectId,
        programId,
        batchIds,
        semesterId,
        academicYearId: yearId,
        facultyId: facultyId || undefined,
        enrollBatchStudents,
        status: "PUBLISHED",
        mode,
        isCertificateEnabled: mode === "CERTIFICATE" ? true : isCertificateEnabled,
        minWatchPct: Number(minWatchPct) || 90,
        certificateTitle: certificateTitle.trim() || undefined,
      };

      const { data } = await api.post("/course-offerings/bulk", payload);
      const count = data?.count ?? batchIds.length;
      toast.success(
        count === 1
          ? mode === "CERTIFICATE"
            ? "Certificate course created"
            : "Course offering created"
          : `Created ${count} offerings (one per selected class)`
      );
      setTitle("");
      setSubjectId("");
      setBatchIds([]);
      setFacultyId("");
      setCertificateTitle("");
      setMode("ACADEMIC");
      setIsCertificateEnabled(false);
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create course offering");
    } finally {
      setSaving(false);
    }
  };

  const enrollFromBatch = async (offeringId: string) => {
    try {
      const { data } = await api.post(
        `/course-offerings/${offeringId}/enrollments/from-batch`
      );
      toast.success(
        `Synced ${Array.isArray(data) ? data.length : 0} students from class`
      );
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to enroll batch students");
    }
  };

  const batchOptions = filteredBatches.map((batch) => ({
    value: getId(batch),
    label: `${batch.name}${
      batch.studentCount != null || batch._count?.students != null
        ? ` (${batch.studentCount ?? batch._count?.students})`
        : ""
    }`,
  }));

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Course Offerings</h1>
        <p className="text-muted-foreground">
          Subjects are global. An offering is that subject taught to one or more classes this term.
          Pick multiple classes (e.g. CSE + CS) and skip others (e.g. AIML).
        </p>
      </div>

      <Card className="border-blue-100 bg-blue-50/40 dark:bg-blue-950/20 dark:border-blue-900">
        <CardContent className="pt-4 text-sm text-muted-foreground space-y-1">
          <p className="font-medium text-foreground">Recommended order</p>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>
              <Link className="text-primary underline" to="/academics/setup">
                Academic setup
              </Link>{" "}
              (year, program, semester)
            </li>
            <li>
              <Link className="text-primary underline" to="/subjects">
                Subjects
              </Link>{" "}
              catalog
            </li>
            <li>
              <Link className="text-primary underline" to="/classes">
                Classes
              </Link>{" "}
              + student roster
            </li>
            <li>Create offerings here (auto-enroll class students)</li>
          </ol>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create course offering</CardTitle>
          <CardDescription>
            Academic = class LMS. Certificate = self-paced track. One subject can be assigned to
            many classes in a single action.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <div className="space-y-2">
            <Label>Course mode *</Label>
            <Select
              value={mode}
              onValueChange={(value: "ACADEMIC" | "CERTIFICATE") => {
                setMode(value);
                if (value === "CERTIFICATE") setIsCertificateEnabled(true);
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACADEMIC">Academic (class course)</SelectItem>
                <SelectItem value="CERTIFICATE">Certificate (self-paced)</SelectItem>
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
            <Label>Program / Branch *</Label>
            <Select
              value={programId}
              onValueChange={(v) => {
                setProgramId(v);
              }}
            >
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

          <div className="space-y-2 md:col-span-2 xl:col-span-3">
            <Label>Classes / batches * (multi-select)</Label>
            <MultiSelect values={batchIds} onValuesChange={setBatchIds}>
              <MultiSelectTrigger className="w-full">
                <MultiSelectValue
                  placeholder={
                    programId
                      ? "Select one or more classes for this program"
                      : "Select program first (optional filter), then classes"
                  }
                />
              </MultiSelectTrigger>
              <MultiSelectContent>
                <MultiSelectGroup>
                  {batchOptions.length === 0 ? (
                    <div className="px-2 py-3 text-sm text-muted-foreground">
                      No classes match.{" "}
                      <Link to="/classes" className="text-primary underline">
                        Create a class
                      </Link>
                    </div>
                  ) : (
                    batchOptions.map((opt) => (
                      <MultiSelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </MultiSelectItem>
                    ))
                  )}
                </MultiSelectGroup>
              </MultiSelectContent>
            </MultiSelect>
            <p className="text-xs text-muted-foreground">
              Same subject can go to CSE and CS, but not AIML — only select the classes you want.
              We create one offering per class under the hood.
            </p>
          </div>

          <div className="space-y-2 md:col-span-2 xl:col-span-2">
            <Label>Base title (optional)</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                mode === "CERTIFICATE"
                  ? "Python Basics"
                  : "Defaults to subject name; batch name appended when multi"
              }
            />
          </div>

          {mode === "CERTIFICATE" && (
            <>
              <div className="space-y-2">
                <Label>Certificate title (optional)</Label>
                <Input
                  value={certificateTitle}
                  onChange={(e) => setCertificateTitle(e.target.value)}
                  placeholder="Printed name on certificate"
                />
              </div>
              <div className="space-y-2">
                <Label>Min watch % to complete a video</Label>
                <Input
                  type="number"
                  min={1}
                  max={100}
                  value={minWatchPct}
                  onChange={(e) => setMinWatchPct(e.target.value)}
                />
              </div>
            </>
          )}

          {mode === "ACADEMIC" && (
            <div className="flex items-center gap-2 pt-7">
              <Checkbox
                id="cert-enabled"
                checked={isCertificateEnabled}
                onCheckedChange={(checked) => setIsCertificateEnabled(Boolean(checked))}
              />
              <Label htmlFor="cert-enabled" className="font-normal">
                Also allow certificate when 100% complete
              </Label>
            </div>
          )}

          <div className="flex items-center gap-2 pt-7">
            <Checkbox
              id="enroll-batch"
              checked={enrollBatchStudents}
              onCheckedChange={(checked) => setEnrollBatchStudents(Boolean(checked))}
            />
            <Label htmlFor="enroll-batch" className="font-normal">
              Auto-enroll all students in each selected class
            </Label>
          </div>

          <div className="md:col-span-2 xl:col-span-3">
            <Button onClick={createOffering} disabled={saving}>
              {saving
                ? "Creating…"
                : batchIds.length > 1
                  ? `Create ${batchIds.length} offerings`
                  : mode === "CERTIFICATE"
                    ? "Create certificate course"
                    : "Create course offering"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Active offerings</CardTitle>
          <CardDescription>
            One row per class instance. Use “Sync class enroll” if students were added after create.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Mode</TableHead>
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
                  <TableCell colSpan={7}>Loading…</TableCell>
                </TableRow>
              ) : offerings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-muted-foreground">
                    No offerings yet. Create subjects and classes first, add students to classes,
                    then create offerings above.
                  </TableCell>
                </TableRow>
              ) : (
                offerings.map((offering) => {
                  const oid = getId(offering);
                  const teacher =
                    offering.teachingAssignments?.[0]?.faculty?.name || "Unassigned";
                  return (
                    <TableRow key={oid}>
                      <TableCell>
                        <div className="font-medium">{offering.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {offering.subject?.code || offering.subject?.name} ·{" "}
                          {offering.semester?.name || "—"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            offering.mode === "CERTIFICATE" ? "default" : "outline"
                          }
                        >
                          {offering.mode === "CERTIFICATE" ? "Certificate" : "Academic"}
                        </Badge>
                      </TableCell>
                      <TableCell>{offering.batch?.name || "—"}</TableCell>
                      <TableCell>{teacher}</TableCell>
                      <TableCell>{offering._count?.enrollments || 0}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{offering.status || "—"}</Badge>
                      </TableCell>
                      <TableCell className="space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => enrollFromBatch(oid)}
                        >
                          Sync class enroll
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
