import type { ReactNode } from "react";
import type { DBCourse } from "@/hooks/useCourses";
import {
  formatPlanPrice,
  getCatalogPlan,
  getCoursePriceLabel,
  getSortedPricingPlans,
} from "@/lib/publicCourses";

export default function ProgramCardPricing({
  course,
  action,
}: {
  course: DBCourse;
  action: ReactNode;
}) {
  const plans = getSortedPricingPlans(course);
  const plan = getCatalogPlan(course);
  const extraPlanCount = Math.max(0, plans.length - 1);

  return (
    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
      <div className="min-w-0">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">
          {plan?.is_popular ? "Popular plan" : "Fee"}
        </p>
        <p className="mt-0.5 text-sm font-semibold text-white">
          {plan ? formatPlanPrice(plan.price) : getCoursePriceLabel(course)}
        </p>
        {plan?.plan_name ? (
          <p className="mt-0.5 truncate text-[11px] text-white/45">
            {plan.plan_name}
            {extraPlanCount > 0 ? ` · ${extraPlanCount} more plan${extraPlanCount === 1 ? "" : "s"}` : ""}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
