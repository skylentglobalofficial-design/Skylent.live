import { randomUUID } from "node:crypto";
import {
  OrganizationSubscriptionStatus,
  PaymentStatus,
  PaymentTransactionStatus,
  Prisma,
  SubscriptionPlanInterval,
  SubscriptionStatus,
} from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

function invoiceNo() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `INV-${date}-${randomUUID().slice(0, 8).toUpperCase()}`;
}

function toOrganizationSubscriptionStatus(status: OrganizationSubscriptionStatus) {
  switch (status) {
    case OrganizationSubscriptionStatus.ACTIVE:
      return SubscriptionStatus.ACTIVE;
    case OrganizationSubscriptionStatus.CANCELLED:
      return SubscriptionStatus.CANCELLED;
    case OrganizationSubscriptionStatus.EXPIRED:
    case OrganizationSubscriptionStatus.PAST_DUE:
      return SubscriptionStatus.EXPIRED;
    case OrganizationSubscriptionStatus.TRIAL:
    default:
      return SubscriptionStatus.TRIAL;
  }
}

function decimal(value: number | string | Prisma.Decimal) {
  return new Prisma.Decimal(value);
}

export function listSubscriptionPlans(includeInactive = false) {
  return prisma.subscriptionPlan.findMany({
    where: includeInactive ? undefined : { isActive: true },
    orderBy: [{ price: "asc" }, { name: "asc" }],
  });
}

export async function createSubscriptionPlan(input: {
  name: string;
  code: string;
  description?: string;
  price: number;
  currency?: string;
  interval?: SubscriptionPlanInterval;
  maxUsers?: number;
  maxStorageGb?: number;
  isActive?: boolean;
}) {
  const existing = await prisma.subscriptionPlan.findUnique({
    where: { code: input.code },
  });

  if (existing) {
    throw ApiError.conflict("Plan code already exists", { field: "code" });
  }

  return prisma.subscriptionPlan.create({
    data: {
      name: input.name,
      code: input.code,
      description: input.description,
      price: decimal(input.price),
      currency: input.currency ?? "INR",
      interval: input.interval ?? SubscriptionPlanInterval.YEARLY,
      maxUsers: input.maxUsers,
      maxStorageGb: input.maxStorageGb,
      isActive: input.isActive ?? true,
    },
  });
}

export async function updateSubscriptionPlan(input: {
  planId: string;
  name?: string;
  description?: string;
  price?: number;
  currency?: string;
  interval?: SubscriptionPlanInterval;
  maxUsers?: number | null;
  maxStorageGb?: number | null;
  isActive?: boolean;
}) {
  const { planId, price, ...updates } = input;

  return prisma.subscriptionPlan.update({
    where: { id: planId },
    data: {
      ...updates,
      ...(price === undefined ? {} : { price: decimal(price) }),
    },
  });
}

export async function assignOrganizationSubscription(input: {
  organizationId: string;
  planId: string;
  status?: OrganizationSubscriptionStatus;
  startsAt?: Date;
  endsAt?: Date;
  trialEndsAt?: Date;
}) {
  const [organization, plan] = await Promise.all([
    prisma.organization.findUnique({ where: { id: input.organizationId } }),
    prisma.subscriptionPlan.findUnique({ where: { id: input.planId } }),
  ]);

  if (!organization) {
    throw ApiError.notFound("Organization not found");
  }
  if (!plan || !plan.isActive) {
    throw ApiError.notFound("Active subscription plan not found");
  }

  const status = input.status ?? OrganizationSubscriptionStatus.ACTIVE;
  const startsAt = input.startsAt ?? new Date();

  return prisma.$transaction(async (tx) => {
    await tx.organizationSubscription.updateMany({
      where: {
        organizationId: input.organizationId,
        status: {
          in: [
            OrganizationSubscriptionStatus.TRIAL,
            OrganizationSubscriptionStatus.ACTIVE,
            OrganizationSubscriptionStatus.PAST_DUE,
          ],
        },
      },
      data: {
        status: OrganizationSubscriptionStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });

    const subscription = await tx.organizationSubscription.create({
      data: {
        organizationId: input.organizationId,
        planId: input.planId,
        status,
        startsAt,
        endsAt: input.endsAt,
        trialEndsAt: input.trialEndsAt,
      },
      include: { plan: true },
    });

    await tx.organization.update({
      where: { id: input.organizationId },
      data: {
        subscriptionStatus: toOrganizationSubscriptionStatus(status),
        subscriptionEndsAt: input.endsAt ?? input.trialEndsAt,
      },
    });

    return subscription;
  });
}

export function getOrganizationBilling(organizationId: string) {
  return prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      subscriptionStatus: true,
      subscriptionEndsAt: true,
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { plan: true },
      },
      invoices: {
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { lineItems: true, payments: true },
      },
    },
  });
}

export async function createInvoice(input: {
  organizationId: string;
  dueDate: Date;
  currency?: string;
  description?: string;
  lineItems: Array<{
    description: string;
    quantity: number;
    unitAmount: number;
  }>;
}) {
  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
  });

  if (!organization) {
    throw ApiError.notFound("Organization not found");
  }

  const lineItems = input.lineItems.map((item) => {
    const unitAmount = decimal(item.unitAmount);
    const totalAmount = unitAmount.mul(item.quantity);
    return {
      organizationId: input.organizationId,
      description: item.description,
      quantity: item.quantity,
      unitAmount,
      totalAmount,
    };
  });

  const amount = lineItems.reduce(
    (total, item) => total.plus(item.totalAmount),
    decimal(0)
  );

  return prisma.invoice.create({
    data: {
      invoiceNo: invoiceNo(),
      organizationId: input.organizationId,
      amount,
      currency: input.currency ?? "INR",
      dueDate: input.dueDate,
      description: input.description,
      lineItems: { create: lineItems },
    },
    include: { lineItems: true },
  });
}

export function listInvoices(input: {
  organizationId?: string;
  status?: PaymentStatus;
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, input.page ?? 1);
  const limit = Math.min(100, Math.max(1, input.limit ?? 20));

  return prisma.invoice.findMany({
    where: {
      organizationId: input.organizationId,
      status: input.status,
    },
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      lineItems: true,
      payments: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function recordInvoicePayment(input: {
  invoiceId: string;
  provider?: string;
  providerRef?: string;
  amount: number;
  currency?: string;
  status?: PaymentTransactionStatus;
  paidAt?: Date;
}) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: input.invoiceId },
    include: { payments: true },
  });

  if (!invoice) {
    throw ApiError.notFound("Invoice not found");
  }

  if (input.provider && input.providerRef) {
    const duplicate = await prisma.paymentTransaction.findFirst({
      where: {
        provider: input.provider,
        providerRef: input.providerRef,
      },
    });

    if (duplicate) {
      throw ApiError.conflict("Payment reference already exists", {
        provider: input.provider,
        providerRef: input.providerRef,
      });
    }
  }

  const status = input.status ?? PaymentTransactionStatus.SUCCESS;
  const payment = await prisma.paymentTransaction.create({
    data: {
      organizationId: invoice.organizationId,
      invoiceId: input.invoiceId,
      provider: input.provider,
      providerRef: input.providerRef,
      amount: decimal(input.amount),
      currency: input.currency ?? invoice.currency,
      status,
      paidAt: status === PaymentTransactionStatus.SUCCESS ? input.paidAt ?? new Date() : input.paidAt,
    },
  });

  if (status !== PaymentTransactionStatus.SUCCESS) {
    return payment;
  }

  const successfulPayments = await prisma.paymentTransaction.findMany({
    where: {
      invoiceId: input.invoiceId,
      status: PaymentTransactionStatus.SUCCESS,
    },
    select: { amount: true },
  });
  const paidTotal = successfulPayments.reduce(
    (total, item) => total.plus(item.amount),
    decimal(0)
  );

  if (paidTotal.greaterThanOrEqualTo(invoice.amount)) {
    await prisma.invoice.update({
      where: { id: input.invoiceId },
      data: {
        status: PaymentStatus.PAID,
        paidAt: payment.paidAt ?? new Date(),
      },
    });
  }

  return payment;
}

export async function getBillingOverview() {
  const [plans, invoicesByStatus, subscriptionsByStatus, revenue] = await Promise.all([
    prisma.subscriptionPlan.count({ where: { isActive: true } }),
    prisma.invoice.groupBy({
      by: ["status"],
      _count: { _all: true },
      _sum: { amount: true },
    }),
    prisma.organizationSubscription.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.paymentTransaction.aggregate({
      where: { status: PaymentTransactionStatus.SUCCESS },
      _sum: { amount: true },
    }),
  ]);

  return {
    activePlans: plans,
    invoicesByStatus,
    subscriptionsByStatus,
    collectedRevenue: revenue._sum.amount ?? decimal(0),
  };
}
