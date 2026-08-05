import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface DBWebinar {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  startsAt: string;
  durationMinutes: number;
  priceInr: number;
  currency: string;
  capacity?: number | null;
  status: "DRAFT" | "PUBLISHED" | "LIVE" | "COMPLETED" | "CANCELLED";
  minAttendanceMinutes?: number;
  speakerName?: string | null;
  speakerTitle?: string | null;
  speakerBio?: string | null;
  speakerImageUrl?: string | null;
  heroImageUrl?: string | null;
  whatYoullLearn?: any;
  whyAttend?: any;
  agenda?: any;
  faqs?: any;
}

export function usePublicWebinars() {
  return useQuery<DBWebinar[]>({
    queryKey: ["public-webinars"],
    queryFn: async (): Promise<DBWebinar[]> => {
      try {
        const res = await api.get<{ status: string; data: DBWebinar[] }>("/webinars");
        const body = res.data as any;
        if (Array.isArray(body)) return body;
        if (body && Array.isArray(body.data)) return body.data;
        return [];
      } catch (err) {
        console.error("Failed to fetch public webinars:", err);
        return [];
      }
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
}
