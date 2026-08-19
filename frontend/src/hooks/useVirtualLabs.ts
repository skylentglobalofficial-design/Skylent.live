import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";

export type VirtualLabLanguage = "PYTHON" | "SQL";
export type VirtualLabStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type VirtualLab = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  language: VirtualLabLanguage;
  instructions: string;
  starterCode: string;
  difficulty: string;
  datasetDefinition?: {
    tables?: Record<string, { columns?: string[]; rows?: unknown[][]; rowCount?: number }>;
  } | null;
  visibleChecks?: Array<{ type?: string; value?: string; count?: number }> | null;
  status: VirtualLabStatus;
  sortOrder: number;
  programs: Array<{
    id: string;
    sortOrder: number;
    required: boolean;
    points: number;
    program: { id: string; slug: string; title: string };
  }>;
  latestAttempt: VirtualLabAttempt | null;
};

export type VirtualLabAttempt = {
  id: string;
  engine?: string;
  status: "COMPLETED" | "FAILED" | "SUBMITTED";
  score: number | null;
  passed: boolean;
  output: string | null;
  error: string | null;
  durationMs: number | null;
  submittedAt: string | null;
  createdAt: string;
};

export function useVirtualLabs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["virtual-labs", user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get("/virtual-labs");
      return (Array.isArray(data) ? data : []) as VirtualLab[];
    },
    enabled: Boolean(user),
    staleTime: 60_000,
  });
}

export function useVirtualLab(slug?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["virtual-lab", slug, user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get(`/virtual-labs/${slug}`);
      return data as VirtualLab;
    },
    enabled: Boolean(user && slug),
    retry: false,
  });
}

export function useVirtualLabAttempts(labId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["virtual-lab-attempts", labId, user?.id || user?._id],
    queryFn: async () => {
      const { data } = await api.get(`/virtual-labs/${labId}/attempts`);
      return (Array.isArray(data) ? data : []) as VirtualLabAttempt[];
    },
    enabled: Boolean(user && labId),
  });
}

export function useSubmitVirtualLabAttempt(labId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      programId?: string;
      sourceCode: string;
      engine?: string;
      status?: "COMPLETED" | "FAILED" | "SUBMITTED";
      output?: string | null;
      error?: string | null;
      score?: number | null;
      passed?: boolean;
      durationMs?: number | null;
      submitted?: boolean;
    }) => {
      if (!labId) throw new Error("Lab is not selected");
      const { data } = await api.post(`/virtual-labs/${labId}/attempts`, payload);
      return data as VirtualLabAttempt;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["virtual-labs"] }),
        queryClient.invalidateQueries({ queryKey: ["virtual-lab"] }),
        queryClient.invalidateQueries({ queryKey: ["virtual-lab-attempts", labId] }),
      ]);
    },
  });
}
