import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Badge } from "@/components/ui/badge";
import { DatePicker, toDateValue } from "@/components/ui/date-time-picker";

type CourseOffering = {
  _id?: string;
  id?: string;
  title: string;
  batch?: { name?: string };
};

type AttendanceSession = {
  _id?: string;
  id?: string;
  date: string;
  topic?: string;
  isLocked?: boolean;
  courseOffering?: { title?: string };
  records?: AttendanceRecord[];
};

type AttendanceRecord = {
  studentId: string;
  status: string;
  student?: { name?: string; enrollmentNo?: string };
};

type Enrollment = {
  student: {
    _id?: string;
    id?: string;
    name: string;
    enrollmentNo?: string;
  };
};

const statuses = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];

export default function Attendance() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isStudent = user?.role === "student";
  const [courseOfferings, setCourseOfferings] = useState<CourseOffering[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState(
    () => searchParams.get("courseOfferingId") || ""
  );
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState("");
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [records, setRecords] = useState<Record<string, string>>({});
  const [date, setDate] = useState(() => toDateValue(new Date()));
  const [topic, setTopic] = useState("");
  const [studentSummary, setStudentSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const selectedSession = useMemo(
    () => sessions.find((session) => (session._id || session.id) === selectedSessionId),
    [sessions, selectedSessionId]
  );

  useEffect(() => {
    if (isStudent) {
      fetchStudentSummary();
      return;
    }

    fetchCourseOfferings();
  }, [isStudent]);

  useEffect(() => {
    const fromUrl = searchParams.get("courseOfferingId");
    if (fromUrl && fromUrl !== selectedCourseId) {
      setSelectedCourseId(fromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!selectedCourseId || isStudent) return;
    fetchSessions(selectedCourseId);
    fetchEnrollments(selectedCourseId);
  }, [selectedCourseId, isStudent]);

  useEffect(() => {
    const nextRecords: Record<string, string> = {};
    for (const enrollment of enrollments) {
      const studentId = enrollment.student._id || enrollment.student.id || "";
      const existing = selectedSession?.records?.find((record) => record.studentId === studentId);
      nextRecords[studentId] = existing?.status || "PRESENT";
    }
    setRecords(nextRecords);
  }, [enrollments, selectedSession]);

  const fetchCourseOfferings = async () => {
    try {
      const { data } = await api.get("/course-offerings");
      setCourseOfferings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load course offerings");
    }
  };

  const fetchSessions = async (courseOfferingId: string) => {
    try {
      const { data } = await api.get(`/attendance/sessions?courseOfferingId=${courseOfferingId}`);
      setSessions(Array.isArray(data) ? data : []);
      setSelectedSessionId("");
    } catch (error) {
      console.log(error);
      toast.error("Failed to load attendance sessions");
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

  const fetchStudentSummary = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/attendance/me");
      setStudentSummary(Array.isArray(data) ? data : []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load attendance summary");
    } finally {
      setLoading(false);
    }
  };

  const createSession = async () => {
    if (!selectedCourseId) {
      toast.error("Select a course offering first");
      return;
    }

    try {
      setLoading(true);
      const { data } = await api.post("/attendance/sessions", {
        courseOfferingId: selectedCourseId,
        date,
        topic: topic || undefined,
      });
      toast.success("Attendance session created");
      await fetchSessions(selectedCourseId);
      setSelectedSessionId(data._id || data.id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create session");
    } finally {
      setLoading(false);
    }
  };

  const saveAttendance = async () => {
    if (!selectedSessionId) {
      toast.error("Select or create a session first");
      return;
    }

    try {
      setLoading(true);
      await api.put(`/attendance/sessions/${selectedSessionId}/records`, {
        records: Object.entries(records).map(([studentId, status]) => ({
          studentId,
          status,
        })),
      });
      toast.success("Attendance saved");
      await fetchSessions(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save attendance");
    } finally {
      setLoading(false);
    }
  };

  const lockSession = async () => {
    if (!selectedSessionId) return;
    try {
      await api.post(`/attendance/sessions/${selectedSessionId}/lock`);
      toast.success("Session locked");
      await fetchSessions(selectedCourseId);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to lock session");
    }
  };

  if (isStudent) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
          <p className="text-muted-foreground">Your course-wise attendance summary.</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            {loading ? (
              <div className="py-10 text-center text-muted-foreground">Loading...</div>
            ) : studentSummary.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">
                No attendance records available yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {studentSummary.map((item: any) => (
                  <Card key={item.courseOfferingId || item.courseOffering?.id}>
                    <CardHeader>
                      <CardTitle>{item.courseOffering?.title || "Course"}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold">{item.percentage || 0}%</div>
                      <p className="text-sm text-muted-foreground">
                        {item.present || 0} present out of {item.total || 0} sessions
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
        <p className="text-muted-foreground">Create class sessions and mark attendance.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Session Setup</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-2 xl:col-span-2">
            <Label>Course Offering</Label>
            <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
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
            <Label>Date</Label>
            <DatePicker value={date} onChange={setDate} placeholder="Pick date" />
          </div>
          <div className="space-y-2">
            <Label>Topic</Label>
            <Input value={topic} onChange={(event) => setTopic(event.target.value)} />
          </div>
          <div className="xl:col-span-4">
            <Button onClick={createSession} disabled={loading || !selectedCourseId}>
              Create Session
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mark Attendance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-md space-y-2">
            <Label>Session</Label>
            <Select value={selectedSessionId} onValueChange={setSelectedSessionId}>
              <SelectTrigger>
                <SelectValue placeholder="Select session" />
              </SelectTrigger>
              <SelectContent>
                {sessions.map((session) => {
                  const id = session._id || session.id || "";
                  return (
                    <SelectItem key={id} value={id}>
                      {new Date(session.date).toLocaleDateString()}
                      {session.topic ? ` - ${session.topic}` : ""}
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {selectedSession?.isLocked && <Badge>Locked</Badge>}

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Enrollment</TableHead>
                <TableHead>Status</TableHead>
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
                        <Select
                          value={records[studentId] || "PRESENT"}
                          onValueChange={(status) =>
                            setRecords((current) => ({ ...current, [studentId]: status }))
                          }
                          disabled={selectedSession?.isLocked}
                        >
                          <SelectTrigger className="w-36">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {statuses.map((status) => (
                              <SelectItem key={status} value={status}>
                                {status}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <div className="flex gap-2">
            <Button
              onClick={saveAttendance}
              disabled={loading || !selectedSessionId || selectedSession?.isLocked}
            >
              Save Attendance
            </Button>
            <Button
              variant="outline"
              onClick={lockSession}
              disabled={!selectedSessionId || selectedSession?.isLocked}
            >
              Lock Session
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
