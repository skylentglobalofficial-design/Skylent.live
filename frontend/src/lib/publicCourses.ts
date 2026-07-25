import type { DBCourse } from "@/hooks/useCourses";

const PUBLIC_COURSE_CATEGORIES = new Set(["skill", "professional"]);
const REGULATED_DEGREE_TITLE = /\b(MBA|BBA|BCA|B\.?Tech|M\.?Tech|bachelor(?:'s)?|master(?:'s)?\s+(?:degree|of|in)|degree)\b/i;

export function isPublicCourse(course: DBCourse): boolean {
  const isAvailable = course.status === "published" || course.dynamicStatus === "live";
  const isUnverifiedDegree = REGULATED_DEGREE_TITLE.test(course.title);
  return isAvailable && PUBLIC_COURSE_CATEGORIES.has(course.category) && !isUnverifiedDegree;
}

export function getPublicCourses(courses: DBCourse[] | undefined): DBCourse[] {
  return (courses ?? []).filter(isPublicCourse);
}

export function getCoursePriceLabel(course: DBCourse): string {
  if (course.starting_price === 0) return "Free";
  if (typeof course.starting_price === "number" && course.starting_price > 0) {
    return `₹${course.starting_price.toLocaleString("en-IN")}`;
  }
  return "Enquire for pricing";
}
