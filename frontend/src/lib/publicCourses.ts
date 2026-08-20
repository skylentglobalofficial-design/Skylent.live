import type { DBCourse, DBPricingPlan } from "@/hooks/useCourses";
import { formatPrice } from "@/hooks/useCourses";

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
    return formatPrice(course.starting_price);
  }
  return "Enquire for pricing";
}

export function getSortedPricingPlans(course: DBCourse): DBPricingPlan[] {
  return [...(course.pricing_plans ?? [])].sort((a, b) => {
    if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
    return a.price - b.price;
  });
}

export function getCatalogPlan(course: DBCourse): DBPricingPlan | undefined {
  const plans = getSortedPricingPlans(course);
  if (plans.length === 0) return undefined;
  return (
    plans.find((plan) => plan.show_on_catalog) ??
    plans.find((plan) => plan.is_popular) ??
    plans[0]
  );
}

export function formatPlanPrice(amount: number): string {
  return amount === 0 ? "Free" : formatPrice(amount);
}
