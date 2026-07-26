export type LabLike = {
  auto_generated?: boolean | null;
  id?: string | null;
  course_id?: string | null;
  module_id?: string | null;
  title?: string | null;
  description?: string | null;
  instructions?: string | null;
  default_code?: string | null;
  expected_output?: string | null;
  sort_order?: number | null;
  lab_type?: "guided" | "external" | "code" | null;
  launch_url?: string | null;
  launch_mode?: "none" | "direct" | "api" | null;
  provider?: "external" | "generic_api" | null;
  provider_lab_id?: string | null;
  estimated_minutes?: number | null;
  status?: "draft" | "published" | "archived" | null;
};

export type CourseLike = {
  id: string;
  modules?: Array<{ id: string; title: string }> | null;
};

export type ResolvedLab = {
  id: string;
  course_id: string;
  module_id: string | null;
  title: string;
  description: string;
  instructions: string;
  starterCode: string;
  expectedResult: string;
  sort_order: number;
  labType: "guided" | "external" | "code";
  launchUrl: string | null;
  launchMode: "none" | "direct" | "api";
  provider: "external" | "generic_api";
  providerLabId: string | null;
  estimatedMinutes: number | null;
  status: "draft" | "published" | "archived";
};

/**
 * Labs are always explicit database records. This intentionally does not
 * invent course-specific fallback labs or simulated output.
 */
export function resolveSavedLabs(course: CourseLike, labs?: LabLike[] | null): ResolvedLab[] {
  return (labs ?? [])
    .filter(
      (lab): lab is LabLike & { id: string; title: string } =>
        Boolean(lab.id && lab.title),
    )
    .map((lab, index) => ({
      id: lab.id,
      course_id: lab.course_id ?? course.id,
      module_id: lab.module_id ?? null,
      title: lab.title.trim(),
      description: lab.description?.trim() ?? "",
      instructions: lab.instructions?.trim() ?? "",
      starterCode: lab.default_code ?? "",
      expectedResult: lab.expected_output ?? "",
      sort_order: lab.sort_order ?? index,
      labType: lab.lab_type ?? (lab.launch_url ? "external" : "guided"),
      launchUrl: lab.launch_url ?? null,
      launchMode: lab.launch_mode ?? (lab.launch_url ? "direct" : "none"),
      provider: lab.provider ?? "external",
      providerLabId: lab.provider_lab_id ?? null,
      estimatedMinutes: lab.estimated_minutes ?? null,
      status: lab.status ?? "published",
    }))
    .filter((lab) => lab.status !== "archived")
    .sort((a, b) => a.sort_order - b.sort_order);
}

// Backward-compatible export used by older course screens.
export const ensureLabsForCourse = resolveSavedLabs;
