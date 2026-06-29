import { Router } from "express";
import {
  OrganizationSubscriptionStatus,
  PaymentStatus,
  PaymentTransactionStatus,
  SubscriptionPlanInterval,
  UserRole,
} from "@prisma/client";
import { z } from "zod";
import { ApiError } from "../lib/api-error.js";
import { authenticate, requireRole, validate } from "../middleware/index.js";
import {
  assignOrganizationSubscription,
  createInvoice,
  createSubscriptionPlan,
  getBillingOverview,
  getOrganizationBilling,
  listInvoices,
  listSubscriptionPlans,
  recordInvoicePayment,
  updateSubscriptionPlan,
} from "../services/billing.service.js";

const router = Router();

const organizationParamsSchema = z.object({
  organizationId: z.string().uuid(),
});

const invoiceParamsSchema = z.object({
  invoiceId: z.string().uuid(),
});

const planParamsSchema = z.object({
  planId: z.string().uuid(),
});

const planSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1).regex(/^[A-Z0-9_-]+$/),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  currency: z.string().length(3).optional(),
  interval: z.nativeEnum(SubscriptionPlanInterval).optional(),
  maxUsers: z.coerce.number().int().min(1).optional(),
  maxStorageGb: z.coerce.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

const updatePlanSchema = planSchema.partial().omit({ code: true });

const subscriptionSchema = z.object({
  planId: z.string().uuid(),
  status: z.nativeEnum(OrganizationSubscriptionStatus).optional(),
  startsAt: z.coerce.date().optional(),
  endsAt: z.coerce.date().optional(),
  trialEndsAt: z.coerce.date().optional(),
});

const invoiceSchema = z.object({
  dueDate: z.coerce.date(),
  currency: z.string().length(3).optional(),
  description: z.string().optional(),
  lineItems: z
    .array(
      z.object({
        description: z.string().min(1),
        quantity: z.coerce.number().int().min(1).default(1),
        unitAmount: z.coerce.number().min(0),
      })
    )
    .min(1),
});

const invoiceQuerySchema = z.object({
  status: z.nativeEnum(PaymentStatus).optional(),
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

const paymentSchema = z.object({
  provider: z.string().optional(),
  providerRef: z.string().optional(),
  amount: z.coerce.number().min(0),
  currency: z.string().length(3).optional(),
  status: z.nativeEnum(PaymentTransactionStatus).optional(),
  paidAt: z.coerce.date().optional(),
});

const plansQuerySchema = z.object({
  includeInactive: z.coerce.boolean().optional(),
});

function assertBillingAccess(req: Express.Request, organizationId: string) {
  if (req.user?.role === UserRole.SUPER_ADMIN) {
    return;
  }

  if (req.user?.role === UserRole.ORG_ADMIN && req.user.organizationId === organizationId) {
    return;
  }

  throw ApiError.forbidden();
}

router.get(
  "/billing/overview",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  async (_req, res, next) => {
    try {
      res.json({ status: "success", data: await getBillingOverview() });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/billing/plans",
  authenticate,
  validate({ query: plansQuerySchema }),
  async (req, res, next) => {
    try {
      res.json({
        status: "success",
        data: await listSubscriptionPlans(req.query.includeInactive as boolean | undefined),
      });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/billing/plans",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ body: planSchema }),
  async (req, res, next) => {
    try {
      const plan = await createSubscriptionPlan(req.body);
      res.status(201).json({ status: "success", data: plan });
    } catch (error) {
      next(error);
    }
  }
);

router.patch(
  "/billing/plans/:planId",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: planParamsSchema, body: updatePlanSchema }),
  async (req, res, next) => {
    try {
      const { planId } = req.params as { planId: string };
      const plan = await updateSubscriptionPlan({ planId, ...req.body });
      res.json({ status: "success", data: plan });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/billing/organizations/:organizationId",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ params: organizationParamsSchema }),
  async (req, res, next) => {
    try {
      const { organizationId } = req.params as { organizationId: string };
      assertBillingAccess(req, organizationId);
      const billing = await getOrganizationBilling(organizationId);

      if (!billing) {
        throw ApiError.notFound("Organization not found");
      }

      res.json({ status: "success", data: billing });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/billing/organizations/:organizationId/subscription",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema, body: subscriptionSchema }),
  async (req, res, next) => {
    try {
      const { organizationId } = req.params as { organizationId: string };
      const subscription = await assignOrganizationSubscription({
        organizationId,
        ...req.body,
      });
      res.status(201).json({ status: "success", data: subscription });
    } catch (error) {
      next(error);
    }
  }
);

router.get(
  "/billing/organizations/:organizationId/invoices",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN, UserRole.ORG_ADMIN),
  validate({ params: organizationParamsSchema, query: invoiceQuerySchema }),
  async (req, res, next) => {
    try {
      const { organizationId } = req.params as { organizationId: string };
      assertBillingAccess(req, organizationId);
      const invoices = await listInvoices({
        organizationId,
        status: req.query.status as PaymentStatus | undefined,
        page: req.query.page as number | undefined,
        limit: req.query.limit as number | undefined,
      });
      res.json({ status: "success", data: invoices });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/billing/organizations/:organizationId/invoices",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: organizationParamsSchema, body: invoiceSchema }),
  async (req, res, next) => {
    try {
      const { organizationId } = req.params as { organizationId: string };
      const invoice = await createInvoice({ organizationId, ...req.body });
      res.status(201).json({ status: "success", data: invoice });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  "/billing/invoices/:invoiceId/payments",
  authenticate,
  requireRole(UserRole.SUPER_ADMIN),
  validate({ params: invoiceParamsSchema, body: paymentSchema }),
  async (req, res, next) => {
    try {
      const { invoiceId } = req.params as { invoiceId: string };
      const payment = await recordInvoicePayment({ invoiceId, ...req.body });
      res.status(201).json({ status: "success", data: payment });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
