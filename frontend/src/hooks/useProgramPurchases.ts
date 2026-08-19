import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { toCourse, type DBCourse, type PublicProgramApi } from "@/hooks/useCourses";

export type ProgramEnrollment = {
  id: string;
  programId: string;
  userId: string;
  planName: string | null;
  amountInr: number;
  includedItemIds?: string[];
  status: "PENDING_PAYMENT" | "PAID" | "CANCELLED" | "REFUNDED";
  purchasedAt: string | null;
  createdAt: string;
  program: DBCourse;
};

export type ProgramAssignment = {
  id: string;
  title: string;
  description?: string | null;
  instructions?: string | null;
  resourceUrl?: string | null;
  dueDate?: string | null;
  maxMarks?: number | null;
  submissions: Array<{
    id: string;
    fileUrl: string;
    note?: string | null;
    submittedAt: string;
    updatedAt: string;
  }>;
};

export function useMyProgramEnrollments() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["my-programs", user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get("/programs/me");
      const rows = (Array.isArray(data) ? data : []) as Array<
        Omit<ProgramEnrollment, "program"> & { program: PublicProgramApi }
      >;
      return rows.map((row) => ({ ...row, program: toCourse(row.program) }));
    },
    enabled: Boolean(user),
    staleTime: 60_000,
  });
}

export function usePurchaseProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ slug, planName }: { slug: string; planName?: string }) => {
      const { data } = await api.post(`/programs/${slug}/purchase`, {
        ...(planName ? { planName } : {}),
      });
      return data as {
        enrollment: ProgramEnrollment;
        program: DBCourse;
        alreadyPurchased: boolean;
        upgraded?: boolean;
      };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-programs"] }),
        queryClient.invalidateQueries({ queryKey: ["purchases"] }),
        queryClient.invalidateQueries({ queryKey: ["program-learn"] }),
      ]);
    },
  });
}

/** Purchased program + full curriculum for the in-dashboard learner player */
export function useProgramLearn(slug?: string) {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["program-learn", slug, user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get(`/programs/${slug}/learn`);
      const payload = data as {
        enrollment: Omit<ProgramEnrollment, "program">;
        program: PublicProgramApi;
        assignments?: ProgramAssignment[];
      };
      return {
        enrollment: payload.enrollment,
        program: toCourse(payload.program),
        assignments: payload.assignments || [],
      };
    },
    enabled: Boolean(user && slug),
    staleTime: 30_000,
    retry: false,
  });
}
