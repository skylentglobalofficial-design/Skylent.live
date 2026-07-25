import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/AuthProvider";
import { api } from "@/lib/api";

export interface DBEnrollment {
  id: string;
  user_id: string;
  course_id: string;
  progress: number;
  completed_lessons: string[];
  created_at: string;
  updated_at: string;
}

export function useEnrollments() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["enrollments", (user as any)?._id || (user as any)?.id],
    queryFn: async () => {
      if (!user) return [];
      try {
        const res = await api.get("/enrollments");
        return (res.data ?? []) as DBEnrollment[];
      } catch {
        return [];
      }
    },
    enabled: !!user,
  });
}

export function useEnroll() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (courseId: string) => {
      if (!user) throw new Error("Not authenticated");
      await api.post("/enrollments", { courseId });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enrollments"] }),
  });
}

export function useMarkLessonComplete() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ enrollmentId, lessonKey }: { enrollmentId: string; lessonKey: string; totalLessons: number }) => {
      if (!user) throw new Error("Not authenticated");
      await api.post(`/enrollments/${enrollmentId}/complete-lesson`, { lessonKey });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["enrollments"] }),
  });
}
