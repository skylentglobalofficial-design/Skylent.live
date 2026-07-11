import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, Users } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Offering = {
  id?: string;
  _id?: string;
  title: string;
  status?: string;
  subject?: { name?: string; code?: string };
  batch?: { name?: string };
  semester?: { name?: string };
  _count?: { enrollments?: number; contentSections?: number };
};

type Enrollment = {
  id?: string;
  _id?: string;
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

export default function MyCourses() {
  const { user } = useAuth();
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [students, setStudents] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);

  const selected = useMemo(
    () => offerings.find((item) => getId(item) === selectedId),
    [offerings, selectedId]
  );

  useEffect(() => {
    const load = async () => {
      const facultyId = user?._id || (user as any)?.id;
      if (!facultyId) return;
      try {
        setLoading(true);
        // Teacher class courses (academic). Certificate courses have their own nav entry.
        const { data } = await api.get(
          `/course-offerings?facultyId=${facultyId}&mode=ACADEMIC`
        );
        setOfferings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load your courses");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    const loadStudents = async () => {
      if (!selectedId) {
        setStudents([]);
        return;
      }
      try {
        setLoadingStudents(true);
        const { data } = await api.get(`/course-offerings/${selectedId}/enrollments`);
        setStudents(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load enrolled students");
      } finally {
        setLoadingStudents(false);
      }
    };
    loadStudents();
  }, [selectedId]);

  if (selected) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <Button variant="ghost" className="mb-2 -ml-2" onClick={() => setSelectedId("")}>
            <ArrowLeft className="mr-2 h-4 w-4" /> All courses
          </Button>
          <h1 className="text-3xl font-bold tracking-tight">
            {selected.subject?.name || selected.title}
          </h1>
          <p className="text-muted-foreground">
            {selected.batch?.name || "Class"} · {selected.semester?.name || "Term"} ·{" "}
            {selected._count?.enrollments || students.length} students
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to="/lms/materials">Manage materials</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/lms/assignments">Assignments</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/lms/exams">Exams</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/attendance">Attendance</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/lms/marks">Marks</Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4" /> Enrolled students
            </CardTitle>
            <CardDescription>
              Students enrolled in this subject for the selected class.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingStudents ? (
              <p className="text-sm text-muted-foreground">Loading students…</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Enrollment No</TableHead>
                    <TableHead>Email</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground">
                        No students enrolled yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    students.map((enrollment) => (
                      <TableRow key={getId(enrollment)}>
                        <TableCell className="font-medium">
                          {enrollment.student?.name || "—"}
                        </TableCell>
                        <TableCell>{enrollment.student?.enrollmentNo || "—"}</TableCell>
                        <TableCell>{enrollment.student?.email || "—"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Courses</h1>
        <p className="text-muted-foreground">
          Courses assigned to you. Open a course to see students and jump into teaching tools.
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading courses…
          </CardContent>
        </Card>
      ) : offerings.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No teaching assignments yet. Ask an admin to create a course offering and assign you
            as faculty.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {offerings.map((offering) => {
            const id = getId(offering);
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-blue-200 hover:shadow-md"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                    <BookOpen className="h-5 w-5 text-slate-700" />
                  </div>
                  <Badge variant="outline">{offering.status || "ACTIVE"}</Badge>
                </div>
                <h2 className="text-lg font-semibold">
                  {offering.subject?.name || offering.title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {offering.batch?.name || "Class"} · {offering.semester?.name || "Term"}
                </p>
                <p className="mt-4 text-sm font-medium text-slate-700">
                  {offering._count?.enrollments || 0} students
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
