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
  status: "PENDING_PAYMENT" | "PAID" | "CANCELLED" | "REFUNDED";
  purchasedAt: string | null;
  createdAt: string;
  program: DBCourse;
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
      };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["my-programs"] }),
        queryClient.invalidateQueries({ queryKey: ["purchases"] }),
      ]);
    },
  });
}
