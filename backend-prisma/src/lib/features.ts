export const ORG_FEATURES = [
  { key: "academic_setup", label: "Academic setup", paths: ["/academics/setup"] },
  { key: "course_offerings", label: "Course offerings", paths: ["/course-offerings"] },
  { key: "course_edit", label: "Edit courses", paths: ["/lms/my-courses"] },
  { key: "classes", label: "Classes", paths: ["/classes"] },
  { key: "subjects", label: "Subjects", paths: ["/subjects"] },
  { key: "users", label: "People (students, teachers, parents, admins)", paths: ["/users"] },
  { key: "timetable", label: "Timetable", paths: ["/timetable"] },
  { key: "attendance", label: "Attendance", paths: ["/attendance"] },
  { key: "assignments", label: "Assignments", paths: ["/lms/assignments"] },
  { key: "exams", label: "Exams", paths: ["/lms/exams"] },
  { key: "marks", label: "Marks", paths: ["/lms/marks"] },
  { key: "materials", label: "Study materials", paths: ["/lms/materials"] },
  { key: "feedback", label: "Feedback", paths: ["/lms/feedback"] },
  { key: "certificates", label: "Certificate courses", paths: ["/lms/certificate-courses"] },
  { key: "fees", label: "Fee collection", paths: ["/finance/fees"] },
  { key: "placements", label: "Placements", paths: ["/placements"] },
  { key: "settings", label: "School settings", paths: ["/settings"] },
  { key: "activity", label: "Activity logs", paths: ["/activity-logs"] },
] as const;

export type OrgFeatureKey = (typeof ORG_FEATURES)[number]["key"];

export const ORG_FEATURE_KEYS = ORG_FEATURES.map((feature) => feature.key);

export function isOrgFeatureKey(value: string): value is OrgFeatureKey {
  return (ORG_FEATURE_KEYS as string[]).includes(value);
}

export function featureAllowsPath(features: string[] | null | undefined, path: string) {
  if (!features) return true;
  return ORG_FEATURES.some(
    (feature) =>
      features.includes(feature.key) &&
      feature.paths.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
  );
}
