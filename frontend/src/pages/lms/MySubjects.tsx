import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  GraduationCap,
  Play,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CourseCard } from "@/components/lms/CourseCard";
import { resolveCourseImage } from "@/lib/course-images";

type Offering = {
  id?: string;
  _id?: string;
  title: string;
  imageUrl?: string | null;
  subject?: { name?: string; code?: string };
  batch?: { name?: string };
  semester?: { name?: string };
  teachingAssignments?: Array<{ faculty?: { name?: string } }>;
  _count?: { contentSections?: number };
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
    textContent?: string;
    resource?: { fileUrl?: string; contentType?: string };
    video?: { streamUrl?: string; title?: string };
  }>;
};

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

export default function MySubjects() {
  const { user } = useAuth();
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [sections, setSections] = useState<ContentSection[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const selected = useMemo(
    () => offerings.find((item) => getId(item) === selectedId),
    [offerings, selectedId]
  );

  useEffect(() => {
    const load = async () => {
      const studentId = user?._id || (user as any)?.id;
      if (!studentId) return;
      try {
        setLoading(true);
        // Class subjects only — certificate courses live under Certificate Courses
        const { data } = await api.get(
          `/course-offerings?studentId=${studentId}&mode=ACADEMIC`
        );
        const list = Array.isArray(data) ? data : [];
        setOfferings(list);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load your subjects");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  useEffect(() => {
    const loadDetail = async () => {
      if (!selectedId) {
        setSections([]);
        setAssignments([]);
        setExams([]);
        return;
      }
      try {
        setLoadingDetail(true);
        const [contentRes, assignmentRes, examRes] = await Promise.all([
          api.get(`/course-offerings/${selectedId}/content`),
          api.get(`/assignments?courseOfferingId=${selectedId}`),
          api.get("/exams"),
        ]);
        setSections(contentRes.data?.contentSections || []);
        setAssignments(Array.isArray(assignmentRes.data) ? assignmentRes.data : []);
        const allExams = Array.isArray(examRes.data) ? examRes.data : [];
        setExams(
          allExams.filter((exam: any) => {
            const offeringId =
              exam.courseOfferingId ||
              exam.courseOffering?._id ||
              exam.courseOffering?.id;
            return offeringId === selectedId;
          })
        );
      } catch (error) {
        console.error(error);
        toast.error("Failed to load subject content");
      } finally {
        setLoadingDetail(false);
      }
    };
    loadDetail();
  }, [selectedId]);

  if (selected) {
    const teacher = selected.teachingAssignments?.[0]?.faculty?.name || "Faculty";
    const cover = resolveCourseImage({
      imageUrl: selected.imageUrl,
      title: selected.title,
      subjectName: selected.subject?.name,
      subjectCode: selected.subject?.code,
    });
    return (
      <div className="space-y-6 p-6">
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="relative aspect-[21/7] max-h-48 w-full bg-muted sm:max-h-56">
            <img
              src={cover}
              alt=""
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white">
              <Button
                variant="ghost"
                size="sm"
                className="mb-2 -ml-2 text-white/90 hover:bg-white/10 hover:text-white"
                onClick={() => setSelectedId("")}
              >
                <ArrowLeft className="mr-2 h-4 w-4" /> All subjects
              </Button>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight drop-shadow">
                {selected.subject?.name || selected.title}
              </h1>
              <p className="text-sm text-white/85 mt-1">
                {selected.subject?.code ? `${selected.subject.code} · ` : ""}
                {selected.batch?.name || "Class"} · {selected.semester?.name || "Term"} ·{" "}
                {teacher}
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <Link to={`/lms/courses/${selectedId}/learn`}>Open player</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/lms/assignments">Assignments</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/lms/exams">Exams</Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Materials</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">
              {sections.reduce((sum, section) => sum + (section.items?.length || 0), 0)}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Assignments</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{assignments.length}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Exams</CardTitle>
            </CardHeader>
            <CardContent className="text-2xl font-bold">{exams.length}</CardContent>
          </Card>
        </div>

        {loadingDetail ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Loading subject workspace…
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Study materials
                </CardTitle>
                <CardDescription>Content organized by section for this subject.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {sections.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No materials uploaded yet.</p>
                ) : (
                  sections.map((section) => (
                    <div key={getId(section)} className="rounded-xl border p-4">
                      <p className="font-medium">{section.title}</p>
                      {section.description && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          {section.description}
                        </p>
                      )}
                      <div className="mt-3 space-y-2">
                        {(section.items || []).map((item) => {
                          const fileUrl = item.resource?.fileUrl || item.video?.streamUrl;
                          return (
                            <div
                              key={getId(item)}
                              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                            >
                              <div className="flex items-center gap-2">
                                {item.video ? (
                                  <Play className="h-3.5 w-3.5 text-[#ff8068]" />
                                ) : (
                                  <FileText className="h-3.5 w-3.5 text-slate-500" />
                                )}
                                <span>{item.title || item.video?.title || "Item"}</span>
                              </div>
                              {fileUrl && (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#ff8068]"
                                >
                                  <Download className="h-3.5 w-3.5" /> Open
                                </a>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4" /> Assignments
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {assignments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No assignments.</p>
                  ) : (
                    assignments.map((assignment) => (
                      <div
                        key={getId(assignment)}
                        className="flex items-center justify-between rounded-lg border px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">{assignment.title}</p>
                          <p className="text-xs text-muted-foreground">
                            Due {new Date(assignment.dueDate).toLocaleString()}
                          </p>
                        </div>
                        <Badge variant="outline">{assignment.status}</Badge>
                      </div>
                    ))
                  )}
                  <Button asChild variant="outline" className="w-full">
                    <Link to="/lms/assignments">Open assignments</Link>
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" /> Exams
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {exams.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No exams for this subject.</p>
                  ) : (
                    exams.map((exam) => (
                      <div
                        key={getId(exam)}
                        className="flex items-center justify-between rounded-lg border px-3 py-2"
                      >
                        <div>
                          <p className="text-sm font-medium">{exam.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {exam.dueDate
                              ? `Due ${new Date(exam.dueDate).toLocaleDateString()}`
                              : "Scheduled"}
                          </p>
                        </div>
                        <Button asChild size="sm" variant="outline">
                          <Link to={`/lms/exams/${getId(exam)}`}>Open</Link>
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">My Subjects</h1>
        <p className="text-muted-foreground">
          Your enrolled courses this term. Open a subject to view materials, assignments, and exams.
        </p>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading subjects…
          </CardContent>
        </Card>
      ) : offerings.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            You are not enrolled in any course offerings yet. Ask your admin to create offerings
            and enroll your batch.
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
                subtitle={`${offering.subject?.code || "Subject"} · ${offering.batch?.name || "Class"}`}
                meta={`${offering.teachingAssignments?.[0]?.faculty?.name || "Faculty"} · ${offering.semester?.name || "Term"}`}
                imageUrl={offering.imageUrl}
                subjectName={offering.subject?.name}
                subjectCode={offering.subject?.code}
                badge="Class"
                badgeVariant="outline"
                onClick={() => setSelectedId(id)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
