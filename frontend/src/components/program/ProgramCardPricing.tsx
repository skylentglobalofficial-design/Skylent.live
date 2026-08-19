import type { ReactNode } from "react";
import type { DBCourse, DBPricingPlan } from "@/hooks/useCourses";
import {
  formatPlanPrice,
  getCoursePriceLabel,
  getSortedPricingPlans,
} from "@/lib/publicCourses";

function SinglePlanPrice({
  course,
  plan,
}: {
  course: DBCourse;
  plan?: DBPricingPlan;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">
        Fee
      </p>
      <p className="mt-0.5 text-sm font-semibold text-white">
        {plan ? formatPlanPrice(plan.price) : getCoursePriceLabel(course)}
      </p>
      {plan?.plan_name ? (
        <p className="mt-0.5 truncate text-[11px] text-white/45">{plan.plan_name}</p>
      ) : null}
    </div>
  );
}

function PlanRows({ plans }: { plans: DBPricingPlan[] }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/38">
        {plans.length} learning plans
      </p>
      <ul className="mt-2 space-y-1.5">
        {plans.map((plan) => (
          <li
            key={plan.id}
            className={`flex items-center justify-between gap-3 rounded-lg border px-2.5 py-1.5 ${
              plan.is_popular
                ? "border-[#ff6545]/30 bg-[#ff6545]/[0.08]"
                : "border-white/8 bg-white/[0.03]"
            }`}
          >
            <span className="min-w-0 truncate text-xs font-medium text-white/82">
              {plan.plan_name}
              {plan.is_popular ? (
                <span className="ml-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#ff9b86]">
                  Popular
                </span>
              ) : null}
            </span>
            <span className="shrink-0 text-xs font-semibold text-white">
              {formatPlanPrice(plan.price)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProgramCardPricing({
  course,
  action,
}: {
  course: DBCourse;
  action: ReactNode;
}) {
  const plans = getSortedPricingPlans(course);

  if (plans.length > 1) {
    return (
      <div className="mt-auto space-y-3 pt-5">
        <PlanRows plans={plans} />
        <div className="flex justify-end">{action}</div>
      </div>
    );
  }

  return (
    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
      <SinglePlanPrice course={course} plan={plans[0]} />
      {action}
    </div>
  );
}
