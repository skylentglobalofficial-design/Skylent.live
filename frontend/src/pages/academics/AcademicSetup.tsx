import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DatePicker } from "@/components/ui/date-time-picker";

type Year = { id?: string; _id?: string; name: string; status?: string };
type Program = { id?: string; _id?: string; name: string; code: string; durationYears?: number };
type Semester = {
  id?: string;
  _id?: string;
  name: string;
  academicYearId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
};

function getId(item?: { id?: string; _id?: string }) {
  return item?._id || item?.id || "";
}

export default function AcademicSetup() {
  const [years, setYears] = useState<Year[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);

  const [programName, setProgramName] = useState("");
  const [programCode, setProgramCode] = useState("");
  const [durationYears, setDurationYears] = useState(4);

  const [semesterName, setSemesterName] = useState("");
  const [semesterYearId, setSemesterYearId] = useState("");
  const [semesterFrom, setSemesterFrom] = useState("");
  const [semesterTo, setSemesterTo] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [yearsRes, programsRes, semestersRes] = await Promise.all([
        api.get("/academic-years"),
        api.get("/programs"),
        api.get("/semesters"),
      ]);
      setYears(yearsRes.data.years || yearsRes.data || []);
      setPrograms(Array.isArray(programsRes.data) ? programsRes.data : []);
      setSemesters(Array.isArray(semestersRes.data) ? semestersRes.data : []);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load academic setup");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createProgram = async () => {
    if (!programName.trim() || !programCode.trim()) {
      toast.error("Program name and code are required");
      return;
    }
    try {
      await api.post("/programs", {
        name: programName.trim(),
        code: programCode.trim().toUpperCase(),
        durationYears,
        visibility: "PUBLIC",
      });
      toast.success("Program / branch created");
      setProgramName("");
      setProgramCode("");
      setDurationYears(4);
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create program");
    }
  };

  const createSemester = async () => {
    if (!semesterName.trim() || !semesterYearId || !semesterFrom || !semesterTo) {
      toast.error("Semester name, year, and dates are required");
      return;
    }
    try {
      await api.post("/semesters", {
        name: semesterName.trim(),
        academicYearId: semesterYearId,
        fromDate: new Date(semesterFrom).toISOString(),
        toDate: new Date(semesterTo).toISOString(),
        status: "ACTIVE",
      });
      toast.success("Semester created");
      setSemesterName("");
      setSemesterFrom("");
      setSemesterTo("");
      load();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create semester");
    }
  };

  const yearName = (yearId?: string) =>
    years.find((year) => getId(year) === yearId)?.name || "—";

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Academic Setup</h1>
        <p className="text-muted-foreground">
          Configure year → branch/program → semester. Then create classes/batches and
          course offerings.
        </p>
      </div>

      <div className="grid gap-3 rounded-xl border border-[#ff6545]/20 bg-[#ff6545]/5 p-4 text-sm text-slate-700 dark:text-slate-200 dark:bg-[#ff6545]/10 dark:border-[#ff6545]/25 md:grid-cols-2 xl:grid-cols-3">
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">1. Academic Year</p>
          <p className="text-muted-foreground">Settings → Academic Years</p>
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">2. Program / Branch</p>
          <p className="text-muted-foreground">CSE, CS, AIML… (this page)</p>
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">3. Semester</p>
          <p className="text-muted-foreground">Sem I–VIII under a year (this page)</p>
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">4. Subjects</p>
          <p className="text-muted-foreground">
            Global catalog —{" "}
            <Link className="text-primary underline" to="/subjects">
              Subjects
            </Link>
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">5. Classes + students</p>
          <p className="text-muted-foreground">
            <Link className="text-primary underline" to="/classes">
              Classes
            </Link>{" "}
            → open roster → add students
          </p>
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">6. Course offerings</p>
          <p className="text-muted-foreground">
            <Link className="text-primary underline" to="/course-offerings">
              Subject × selected classes
            </Link>{" "}
            → auto-enroll
          </p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Programs / Branches</CardTitle>
            <CardDescription>
              Create degree programs or branches under the institute.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-2 md:col-span-1">
                <Label>Name</Label>
                <Input
                  placeholder="B.Tech Computer Science"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Code</Label>
                <Input
                  placeholder="CSE"
                  value={programCode}
                  onChange={(e) => setProgramCode(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Duration (years)</Label>
                <Input
                  type="number"
                  min={1}
                  value={durationYears}
                  onChange={(e) => setDurationYears(Number(e.target.value))}
                />
              </div>
            </div>
            <Button onClick={createProgram}>Add Program</Button>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Duration</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={3}>Loading…</TableCell>
                  </TableRow>
                ) : programs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground">
                      No programs yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  programs.map((program) => (
                    <TableRow key={getId(program)}>
                      <TableCell className="font-medium">{program.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{program.code}</Badge>
                      </TableCell>
                      <TableCell>{program.durationYears || 4} yrs</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Semesters</CardTitle>
            <CardDescription>
              Attach semesters to an academic year for batch progression.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  placeholder="Semester 3"
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Academic Year</Label>
                <Select value={semesterYearId} onValueChange={setSemesterYearId}>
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
                <Label>From</Label>
                <DatePicker
                  value={semesterFrom}
                  onChange={setSemesterFrom}
                  placeholder="Start date"
                />
              </div>
              <div className="space-y-2">
                <Label>To</Label>
                <DatePicker
                  value={semesterTo}
                  onChange={setSemesterTo}
                  placeholder="End date"
                />
              </div>
            </div>
            <Button onClick={createSemester}>Add Semester</Button>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Semester</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={3}>Loading…</TableCell>
                  </TableRow>
                ) : semesters.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-muted-foreground">
                      No semesters yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  semesters.map((semester) => (
                    <TableRow key={getId(semester)}>
                      <TableCell className="font-medium">{semester.name}</TableCell>
                      <TableCell>{yearName(semester.academicYearId)}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{semester.status || "—"}</Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
