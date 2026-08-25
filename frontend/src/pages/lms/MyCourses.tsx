import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FileText,
  GraduationCap,
  ListTree,
  PlayCircle,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CourseCard } from "@/components/lms/CourseCard";
import { resolveCourseImage } from "@/lib/course-images";

type Offering = {
  id?: string;
  _id?: string;
  title: string;
  status?: string;
  imageUrl?: string | null;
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

type ContentSection = {
  id?: string;
  _id?: string;
  title: string;
  description?: string;
  items?: Array<{
    id?: string;
    _id?: string;
    title?: string;
    type?: string;
    video?: { title?: string };
    resource?: { fileUrl?: string };
  }>;
};

type Assignment = {
  id?: string;
  _id?: string;
  title: string;
  dueDate?: string;
  status?: string;
  maxMarks?: number;
  courseOfferingId?: string;
  courseOffering?: { id?: string; _id?: string };
  _count?: { submissions?: number };
};

type Exam = {
  id?: string;
  _id?: string;
  title: string;
  isActive?: boolean;
  dueDate?: string;
  courseOfferingId?: string;
  courseOffering?: { id?: string; _id?: string };
};

type AttendanceSession = {
  id?: string;
  _id?: string;
  date: string;
  topic?: string;
  isLocked?: boolean;
};

type AssessmentComponent = {
  id?: string;
  _id?: string;
  name: string;
  type?: string;
  maxMarks?: number;
};

const TABS = [
  "syllabus",
  "students",
  "materials",
  "assignments",
  "exams",
  "attendance",
  "marks",
] as const;
type TabId = (typeof TABS)[number];

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

type SyllabusRow = {
  id: string;
  title: string;
  kind: "Video" | "Notes" | "Quiz" | "Assignment" | "Link" | "Item";
};

function itemTypeLabel(type?: string): SyllabusRow["kind"] {
  const value = String(type || "").toUpperCase();
  if (value === "VIDEO") return "Video";
  if (value === "FILE" || value === "PDF" || value === "PPT" || value === "TEXT") return "Notes";
  if (value === "QUIZ" || value === "EXAM") return "Quiz";
  if (value === "ASSIGNMENT") return "Assignment";
  if (value === "LINK") return "Link";
  return "Item";
}

function itemTypeIcon(kind: SyllabusRow["kind"]) {
  if (kind === "Video") return PlayCircle;
  if (kind === "Notes") return FileText;
  if (kind === "Quiz") return GraduationCap;
  if (kind === "Assignment") return ClipboardList;
  if (kind === "Link") return ExternalLink;
  return BookOpen;
}

function SyllabusItemRow({ item }: { item: SyllabusRow }) {
  const Icon = itemTypeIcon(item.kind);
  return (
    <li className="flex items-center gap-2 rounded-lg bg-muted/40 px-3 py-2 text-sm">
      <Icon className="h-4 w-4 shrink-0 text-[#ff6545]" />
      <span className="font-medium">{item.title}</span>
      <Badge variant="outline" className="text-[10px]">
        {item.kind}
      </Badge>
    </li>
  );
}

function isTab(value: string | null): value is TabId {
  return !!value && (TABS as readonly string[]).includes(value);
}

export default function MyCourses() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [searchParams, setSearchParams] = useSearchParams();
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [students, setStudents] = useState<Enrollment[]>([]);
  const [sections, setSections] = useState<ContentSection[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [components, setComponents] = useState<AssessmentComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTab, setLoadingTab] = useState(false);

  const selectedId = searchParams.get("course") || "";
  const activeTab: TabId = isTab(searchParams.get("tab"))
    ? (searchParams.get("tab") as TabId)
    : "syllabus";

  const selected = useMemo(
    () => offerings.find((item) => getId(item) === selectedId),
    [offerings, selectedId]
  );

  const openCourse = (id: string, tab: TabId = "syllabus") => {
    setSearchParams({ course: id, tab });
  };

  const setTab = (tab: string) => {
    if (!selectedId || !isTab(tab)) return;
    setSearchParams({ course: selectedId, tab });
  };

  const closeCourse = () => {
    setSearchParams({});
  };

  useEffect(() => {
    const load = async () => {
      const facultyId = user?._id || (user as any)?.id;
      if (!facultyId) return;
      try {
        setLoading(true);
        const path = isAdmin
          ? "/course-offerings"
          : `/course-offerings?facultyId=${facultyId}&mode=ACADEMIC`;
        const { data } = await api.get(path);
        setOfferings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load your courses");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, isAdmin]);

  // Load data for the active tab without leaving the course page
  useEffect(() => {
    if (!selectedId) {
      setStudents([]);
      setSections([]);
      setAssignments([]);
      setExams([]);
      setSessions([]);
      setComponents([]);
      return;
    }

    let cancelled = false;

    const loadTab = async () => {
      try {
        setLoadingTab(true);

        if (activeTab === "students") {
          const { data } = await api.get(
            `/course-offerings/${selectedId}/enrollments`
          );
          if (!cancelled) setStudents(Array.isArray(data) ? data : []);
          return;
        }

        if (activeTab === "syllabus") {
          const [contentRes, assignmentRes, examRes] = await Promise.all([
            api.get(`/course-offerings/${selectedId}/content`),
            api.get(`/assignments?courseOfferingId=${selectedId}`),
            api.get("/exams"),
          ]);
          if (cancelled) return;
          setSections(contentRes.data?.contentSections || []);
          setAssignments(Array.isArray(assignmentRes.data) ? assignmentRes.data : []);
          const examList = Array.isArray(examRes.data) ? examRes.data : [];
          setExams(
            examList.filter((exam: Exam) => {
              const oid = exam.courseOfferingId || getId(exam.courseOffering) || "";
              return oid === selectedId;
            })
          );
          return;
        }

        if (activeTab === "materials") {
          const { data } = await api.get(
            `/course-offerings/${selectedId}/content`
          );
          if (!cancelled) setSections(data?.contentSections || []);
          return;
        }

        if (activeTab === "assignments") {
          const { data } = await api.get(
            `/assignments?courseOfferingId=${selectedId}`
          );
          if (!cancelled) setAssignments(Array.isArray(data) ? data : []);
          return;
        }

        if (activeTab === "exams") {
          const { data } = await api.get("/exams");
          const list = Array.isArray(data) ? data : [];
          if (!cancelled) {
            setExams(
              list.filter((exam: Exam) => {
                const oid =
                  exam.courseOfferingId ||
                  getId(exam.courseOffering) ||
                  "";
                return oid === selectedId;
              })
            );
          }
          return;
        }

        if (activeTab === "attendance") {
          const { data } = await api.get(
            `/attendance/sessions?courseOfferingId=${selectedId}`
          );
          if (!cancelled) setSessions(Array.isArray(data) ? data : []);
          return;
        }

        if (activeTab === "marks") {
          const { data } = await api.get(
            `/assessment-components?courseOfferingId=${selectedId}`
          );
          if (!cancelled) setComponents(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error(error);
        toast.error("Failed to load course data");
      } finally {
        if (!cancelled) setLoadingTab(false);
      }
    };

    loadTab();
    return () => {
      cancelled = true;
    };
  }, [selectedId, activeTab]);

  if (selected) {
    const cover = resolveCourseImage({
      imageUrl: selected.imageUrl,
      title: selected.title,
      subjectName: selected.subject?.name,
      subjectCode: selected.subject?.code,
    });
    const courseName = selected.subject?.name || selected.title;
    const toolHref = (path: string) =>
      `${path}?courseOfferingId=${encodeURIComponent(selectedId)}`;

    return (
      <div className="space-y-6 p-6">
        {/* Sticky course header — stays while switching tabs */}
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="relative h-28 sm:h-36 w-full bg-muted">
            <img
              src={cover}
              alt=""
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 text-white">
              <Button
                variant="ghost"
                size="sm"
                className="-ml-2 mb-1 text-white/90 hover:bg-white/15 hover:text-white"
                onClick={closeCourse}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> All courses
              </Button>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight drop-shadow">
                {courseName}
              </h1>
              <p className="text-sm text-white/85 mt-0.5">
                {selected.batch?.name || "Class"} ·{" "}
                {selected.semester?.name || "Term"} ·{" "}
                {selected._count?.enrollments ?? students.length} students
              </p>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setTab} className="gap-4">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/80 p-1">
            <TabsTrigger value="syllabus" className="gap-1.5">
              <ListTree className="h-3.5 w-3.5" />
              Syllabus
            </TabsTrigger>
            <TabsTrigger value="students" className="gap-1.5">
              <Users className="h-3.5 w-3.5" />
              Students
            </TabsTrigger>
            <TabsTrigger value="materials" className="gap-1.5">
              <BookOpen className="h-3.5 w-3.5" />
              Materials
            </TabsTrigger>
            <TabsTrigger value="assignments" className="gap-1.5">
              <ClipboardList className="h-3.5 w-3.5" />
              Assignments
            </TabsTrigger>
            <TabsTrigger value="exams" className="gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              Exams
            </TabsTrigger>
            <TabsTrigger value="attendance" className="gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              Attendance
            </TabsTrigger>
            <TabsTrigger value="marks" className="gap-1.5">
              <GraduationCap className="h-3.5 w-3.5" />
              Marks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="syllabus" className="mt-0 space-y-4">
            <TabToolbar
              title="Syllabus"
              description="Modules in order. Video, notes, quiz and assignment sit in this list."
              actionLabel="Edit materials"
              actionTo={toolHref("/lms/materials")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">Loading syllabus…</p>
                ) : sections.length === 0 && assignments.length === 0 && exams.length === 0 ? (
                  <EmptyState
                    message="Nothing in this syllabus yet. Add a module, then video, notes, quiz or assignment."
                    ctaLabel="Add module"
                    ctaTo={toolHref("/lms/materials")}
                  />
                ) : (
                  <SyllabusList
                    sections={sections}
                    exams={exams}
                    assignments={assignments}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="students" className="mt-0">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-4 w-4" /> Enrolled students
                </CardTitle>
                <CardDescription>
                  Students enrolled in this subject for this class. Switch tabs
                  above to manage materials, assignments, and more — the course
                  stays open.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loadingTab ? (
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
                            <TableCell>
                              {enrollment.student?.enrollmentNo || "—"}
                            </TableCell>
                            <TableCell>
                              {enrollment.student?.email || "—"}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="materials" className="mt-0 space-y-4">
            <TabToolbar
              title="Study materials"
              description="Sections and items for this course only."
              actionLabel="Open full materials editor"
              actionTo={toolHref("/lms/materials")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">Loading materials…</p>
                ) : sections.length === 0 ? (
                  <EmptyState
                    message="No materials yet for this course."
                    ctaLabel="Add materials"
                    ctaTo={toolHref("/lms/materials")}
                  />
                ) : (
                  <div className="space-y-4">
                    {sections.map((section) => (
                      <div
                        key={getId(section)}
                        className="rounded-xl border p-4"
                      >
                        <p className="font-medium">{section.title}</p>
                        {section.description && (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {section.description}
                          </p>
                        )}
                        <ul className="mt-3 space-y-1.5">
                          {(section.items || []).length === 0 ? (
                            <li className="text-xs text-muted-foreground">
                              No items in this section
                            </li>
                          ) : (
                            (section.items || []).map((item) => (
                              <li
                                key={getId(item)}
                                className="flex items-center gap-2 text-sm text-muted-foreground"
                              >
                                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                                {item.title || item.video?.title || "Item"}
                                {item.type && (
                                  <Badge variant="outline" className="text-[10px]">
                                    {item.type}
                                  </Badge>
                                )}
                              </li>
                            ))
                          )}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments" className="mt-0 space-y-4">
            <TabToolbar
              title="Assignments"
              description="Assignments linked to this course."
              actionLabel="Manage assignments"
              actionTo={toolHref("/lms/assignments")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">
                    Loading assignments…
                  </p>
                ) : assignments.length === 0 ? (
                  <EmptyState
                    message="No assignments for this course yet."
                    ctaLabel="Create assignment"
                    ctaTo={toolHref("/lms/assignments")}
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Due</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Submissions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {assignments.map((a) => (
                        <TableRow key={getId(a)}>
                          <TableCell className="font-medium">{a.title}</TableCell>
                          <TableCell>
                            {a.dueDate
                              ? new Date(a.dueDate).toLocaleDateString()
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{a.status || "—"}</Badge>
                          </TableCell>
                          <TableCell>
                            {a._count?.submissions ?? "—"}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="exams" className="mt-0 space-y-4">
            <TabToolbar
              title="Exams & quizzes"
              description="Assessments for this course."
              actionLabel="Open exams"
              actionTo={toolHref("/lms/exams")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">Loading exams…</p>
                ) : exams.length === 0 ? (
                  <EmptyState
                    message="No exams for this course yet."
                    ctaLabel="Create exam"
                    ctaTo={toolHref("/lms/exams")}
                  />
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {exams.map((exam) => (
                      <div
                        key={getId(exam)}
                        className="flex items-start justify-between rounded-xl border p-4"
                      >
                        <div>
                          <p className="font-medium">{exam.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {exam.dueDate
                              ? `Due ${new Date(exam.dueDate).toLocaleDateString()}`
                              : "Scheduled"}
                          </p>
                        </div>
                        <Badge variant={exam.isActive ? "default" : "secondary"}>
                          {exam.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="attendance" className="mt-0 space-y-4">
            <TabToolbar
              title="Attendance"
              description="Sessions recorded for this course."
              actionLabel="Take attendance"
              actionTo={toolHref("/attendance")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">
                    Loading attendance…
                  </p>
                ) : sessions.length === 0 ? (
                  <EmptyState
                    message="No attendance sessions yet."
                    ctaLabel="Mark attendance"
                    ctaTo={toolHref("/attendance")}
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Topic</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessions.map((s) => (
                        <TableRow key={getId(s)}>
                          <TableCell>
                            {new Date(s.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell>{s.topic || "—"}</TableCell>
                          <TableCell>
                            <Badge variant={s.isLocked ? "secondary" : "outline"}>
                              {s.isLocked ? "Locked" : "Open"}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="marks" className="mt-0 space-y-4">
            <TabToolbar
              title="Marks"
              description="Assessment components for this course."
              actionLabel="Enter marks"
              actionTo={toolHref("/lms/marks")}
            />
            <Card>
              <CardContent className="pt-6">
                {loadingTab ? (
                  <p className="text-sm text-muted-foreground">Loading marks…</p>
                ) : components.length === 0 ? (
                  <EmptyState
                    message="No assessment components yet."
                    ctaLabel="Set up marks"
                    ctaTo={toolHref("/lms/marks")}
                  />
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Component</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Max marks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {components.map((c) => (
                        <TableRow key={getId(c)}>
                          <TableCell className="font-medium">{c.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{c.type || "—"}</Badge>
                          </TableCell>
                          <TableCell>{c.maxMarks ?? "—"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {isAdmin ? "Courses" : "My Courses"}
        </h1>
        <p className="text-muted-foreground">
          Open a course to manage materials, modules, assignments, and students.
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
            {isAdmin
              ? "No course offerings yet. Create one under Course Offerings."
              : "No teaching assignments yet. Ask an admin to create a course offering and assign you as faculty."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {offerings.map((offering) => {
            const id = getId(offering);
            return (
              <CourseCard
                key={id}
                title={offering.subject?.name || offering.title}
                subtitle={`${offering.batch?.name || "Class"} · ${offering.semester?.name || "Term"}`}
                meta={`${offering._count?.enrollments || 0} students`}
                imageUrl={offering.imageUrl}
                subjectName={offering.subject?.name}
                subjectCode={offering.subject?.code}
                badge={offering.status || "ACTIVE"}
                badgeVariant="outline"
                ctaLabel="Open syllabus"
                onClick={() => openCourse(id, "syllabus")}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function SyllabusList({
  sections,
  exams,
  assignments,
}: {
  sections: ContentSection[];
  exams: Exam[];
  assignments: Assignment[];
}) {
  const usedTitles = new Set(
    sections.flatMap((section) =>
      (section.items || []).map((item) =>
        String(item.title || item.video?.title || "")
          .trim()
          .toLowerCase()
      )
    )
  );

  const leftoverQuizzes: SyllabusRow[] = exams
    .filter((exam) => !usedTitles.has(exam.title.trim().toLowerCase()))
    .map((exam) => ({
      id: `quiz-${getId(exam)}`,
      title: exam.title,
      kind: "Quiz" as const,
    }));
  const leftoverAssignments: SyllabusRow[] = assignments
    .filter((assignment) => !usedTitles.has(assignment.title.trim().toLowerCase()))
    .map((assignment) => ({
      id: `assignment-${getId(assignment)}`,
      title: assignment.title,
      kind: "Assignment" as const,
    }));

  const modules =
    sections.length > 0
      ? sections.map((section, index) => {
          const rows: SyllabusRow[] = (section.items || []).map((item) => ({
            id: getId(item) || `${index}-${item.title}`,
            title: item.title || item.video?.title || "Item",
            kind: itemTypeLabel(item.type),
          }));
          if (index === sections.length - 1) {
            rows.push(...leftoverQuizzes, ...leftoverAssignments);
          }
          return {
            id: getId(section) || `module-${index}`,
            title: section.title,
            rows,
          };
        })
      : [
          {
            id: "module-1",
            title: "Module 1",
            rows: [...leftoverQuizzes, ...leftoverAssignments],
          },
        ];

  return (
    <ol className="space-y-5">
      {modules.map((module, index) => (
        <li key={module.id} className="rounded-xl border p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Module {index + 1}
          </p>
          <p className="mt-1 font-medium">{module.title}</p>
          <ul className="mt-3 space-y-2">
            {module.rows.length === 0 ? (
              <li className="text-sm text-muted-foreground">
                No video, notes, quiz or assignment in this module yet.
              </li>
            ) : (
              module.rows.map((item) => <SyllabusItemRow key={item.id} item={item} />)
            )}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function TabToolbar({
  title,
  description,
  actionLabel,
  actionTo,
}: {
  title: string;
  description: string;
  actionLabel: string;
  actionTo: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Button asChild variant="outline" size="sm">
        <Link to={actionTo}>
          {actionLabel}
          <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
        </Link>
      </Button>
    </div>
  );
}

function EmptyState({
  message,
  ctaLabel,
  ctaTo,
}: {
  message: string;
  ctaLabel: string;
  ctaTo: string;
}) {
  return (
    <div className="rounded-xl border border-dashed px-6 py-10 text-center">
      <p className="text-sm text-muted-foreground mb-4">{message}</p>
      <Button asChild size="sm">
        <Link to={ctaTo}>{ctaLabel}</Link>
      </Button>
    </div>
  );
}

