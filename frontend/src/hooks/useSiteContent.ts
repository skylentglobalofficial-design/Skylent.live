import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { siteContent } from "@/data/siteContent";

type SectionKey = keyof typeof siteContent;

export function useSiteContent<T = any>(sectionKey: SectionKey) {
  return useQuery({
    queryKey: ["site_content", sectionKey],
    queryFn: async (): Promise<T> => {
      return siteContent[sectionKey] as T;
    },
    staleTime: 5 * 60 * 1000,
  });
}

export function useAllSiteContent() {
  return useQuery({
    queryKey: ["site_content", "all"],
    queryFn: async () => {
      return Object.entries(siteContent).map(([key, content]) => ({
        section_key: key,
        content,
        updated_at: new Date().toISOString(),
      }));
    },
  });
}

export function useUpdateSiteContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ sectionKey }: { sectionKey: string; content: any }) => {
      return { sectionKey };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["site_content", variables.sectionKey] });
      queryClient.invalidateQueries({ queryKey: ["site_content", "all"] });
    },
  });
}
