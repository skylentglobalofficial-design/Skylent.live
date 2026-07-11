import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Award, BookOpen, PlayCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

type Offering = {
  id?: string;
  _id?: string;
  title: string;
  mode?: string;
  isCertificateEnabled?: boolean;
  subject?: { name?: string; code?: string };
  batch?: { name?: string };
  semester?: { name?: string };
  teachingAssignments?: Array<{ faculty?: { name?: string } }>;
  enrollments?: Array<{ progressPct?: number; status?: string }>;
  _count?: { contentSections?: number };
};

function getId(item?: { id?: string; _id?: string } | null) {
  return item?._id || item?.id || "";
}

export default function CertificateCourses() {
  const { user } = useAuth();
  const [offerings, setOfferings] = useState<Offering[]>([]);
  const [loading, setLoading] = useState(true);
  const isStudent = user?.role === "student";
  const isTeacher = user?.role === "teacher" || user?.role === "admin";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ mode: "CERTIFICATE" });
        if (isStudent) {
          const studentId = user?._id || (user as any)?.id;
          if (studentId) params.set("studentId", studentId);
        }
        if (user?.role === "teacher") {
          const facultyId = user?._id || (user as any)?.id;
          if (facultyId) params.set("facultyId", facultyId);
        }
        const { data } = await api.get(`/course-offerings?${params.toString()}`);
        setOfferings(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error(error);
        toast.error("Failed to load certificate courses");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, isStudent]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Certificate Courses</h1>
          <p className="text-muted-foreground">
            Self-paced video playlists. Complete every required item to unlock your certificate.
          </p>
        </div>
        {isStudent && (
          <Button asChild variant="outline">
            <Link to="/lms/my-certificates">
              <Award className="mr-2 h-4 w-4" /> My certificates
            </Link>
          </Button>
        )}
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading certificate courses…
          </CardContent>
        </Card>
      ) : offerings.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            {isTeacher
              ? "No certificate courses yet. Create one from Course Offerings with mode “Certificate”."
              : "You are not enrolled in any certificate courses yet."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {offerings.map((offering) => {
            const id = getId(offering);
            const progressPct = offering.enrollments?.[0]?.progressPct ?? 0;
            const teacher = offering.teachingAssignments?.[0]?.faculty?.name;

            return (
              <Card key={id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-lg leading-snug">
                      {offering.subject?.name || offering.title}
                    </CardTitle>
                    <Badge className="shrink-0" variant="secondary">
                      Certificate
                    </Badge>
                  </div>
                  <CardDescription>
                    {offering.title}
                    {teacher ? ` · ${teacher}` : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto space-y-4">
                  {isStudent && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-medium">{Math.round(progressPct)}%</span>
                      </div>
                      <Progress value={Math.min(100, progressPct)} />
                      {progressPct >= 100 && (
                        <p className="text-xs text-emerald-600 dark:text-emerald-400">
                          Ready for certificate
                        </p>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Button asChild className="flex-1">
                      <Link to={`/lms/courses/${id}/learn`}>
                        <PlayCircle className="mr-2 h-4 w-4" />
                        {isStudent ? "Continue learning" : "Open course"}
                      </Link>
                    </Button>
                    {isTeacher && (
                      <Button asChild variant="outline">
                        <Link to="/lms/materials">
                          <BookOpen className="mr-2 h-4 w-4" /> Materials
                        </Link>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
