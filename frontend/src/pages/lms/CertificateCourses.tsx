import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Award, BookOpen } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CourseCard } from "@/components/lms/CourseCard";

type Offering = {
  id?: string;
  _id?: string;
  title: string;
  mode?: string;
  imageUrl?: string | null;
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
  const isLearner = user?.role === "student" || user?.role === "open_student";
  const isTeacher = user?.role === "teacher" || user?.role === "admin";
  const isOpenStudent = user?.role === "open_student";

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({ mode: "CERTIFICATE" });
        if (isLearner) {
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
  }, [user, isLearner]);

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Certificate Courses
          </h1>
          <p className="mt-1 text-sm text-muted-foreground sm:text-base">
            {isOpenStudent
              ? "Courses you purchased. Complete every required item to unlock your certificate."
              : "Self-paced video playlists. Complete every required item to unlock your certificate."}
          </p>
        </div>
        {isLearner && (
          <Button asChild variant="outline" className="shrink-0">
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
            {user?.role === "admin"
              ? "No certificate courses yet. Create one from Course Offerings with mode “Certificate”."
              : user?.role === "teacher"
                ? "No certificate courses assigned yet. Ask a college admin to create and assign one."
                : isOpenStudent
                  ? "No courses yet. After you enroll in a program they will show up here."
                  : "You are not enrolled in any certificate courses yet."}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {offerings.map((offering) => {
            const id = getId(offering);
            const progressPct = offering.enrollments?.[0]?.progressPct ?? 0;
            const teacher = offering.teachingAssignments?.[0]?.faculty?.name;

            return (
              <CourseCard
                key={id}
                title={offering.subject?.name || offering.title}
                subtitle={
                  teacher
                    ? `${offering.title} · ${teacher}`
                    : offering.title
                }
                imageUrl={offering.imageUrl}
                subjectName={offering.subject?.name}
                subjectCode={offering.subject?.code}
                badge="Certificate"
                badgeVariant="secondary"
                showProgress={isLearner}
                progressPct={progressPct}
                ctaLabel={isLearner ? "Continue learning" : "Open course"}
                ctaTo={`/lms/courses/${id}/learn`}
                footer={
                  isTeacher ? (
                    <Button asChild variant="outline" size="sm">
                      <Link to="/lms/materials">
                        <BookOpen className="mr-1.5 h-4 w-4" /> Materials
                      </Link>
                    </Button>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
