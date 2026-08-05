import crypto from "crypto";
import { WebinarPaymentStatus, WebinarRegistrationStatus } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";
import { fulfillWebinarPayment } from "./webinar.service.js";

function razorpayConfigured() {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() && process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

function instamojoConfigured() {
  return Boolean(
    process.env.INSTAMOJO_API_KEY?.trim() && process.env.INSTAMOJO_AUTH_TOKEN?.trim()
  );
}

function webinarPaymentsEnabled() {
  return process.env.WEBINAR_PAYMENTS_ENABLED?.trim().toLowerCase() === "true";
}

/** Real payment providers stay disabled until explicitly enabled. */
export function getPaymentMode(): "instamojo" | "razorpay" | "mock" {
  if (!webinarPaymentsEnabled()) return "mock";

  const forced = process.env.PAYMENT_PROVIDER?.trim().toLowerCase();
  if (forced === "mock") return "mock";
  if (forced === "instamojo" && instamojoConfigured()) return "instamojo";
  if (forced === "razorpay" && razorpayConfigured()) return "razorpay";
  if (instamojoConfigured()) return "instamojo";
  if (razorpayConfigured()) return "razorpay";
  return "mock";
}

function publicAppBaseUrl() {
  return (
    process.env.PUBLIC_APP_URL?.trim() ||
    process.env.CLIENT_URL?.trim()?.split(",")[0] ||
    process.env.CLIENT_URLS?.trim()?.split(",")[0] ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
}

function instamojoApiBase() {
  // test.instamojo.com for sandbox; www.instamojo.com for live
  const base =
    process.env.INSTAMOJO_API_BASE?.trim() ||
    (process.env.INSTAMOJO_ENV?.trim() === "test"
      ? "https://test.instamojo.com/api/1.1"
      : "https://www.instamojo.com/api/1.1");
  return base.replace(/\/$/, "");
}

function instamojoHeaders() {
  return {
    "X-Api-Key": process.env.INSTAMOJO_API_KEY!.trim(),
    "X-Auth-Token": process.env.INSTAMOJO_AUTH_TOKEN!.trim(),
    "Content-Type": "application/x-www-form-urlencoded",
  };
}

async function createInstamojoPaymentRequest(input: {
  amountInr: number;
  purpose: string;
  buyerName: string;
  email: string;
  phone: string;
  registrationId: string;
}) {
  const redirectUrl = `${publicAppBaseUrl()}/webinars/payment/return?registrationId=${encodeURIComponent(input.registrationId)}`;
  const webhookUrl =
    process.env.INSTAMOJO_WEBHOOK_URL?.trim() ||
    `${process.env.PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:5001"}/api/webinars/payments/instamojo-webhook`;

  const body = new URLSearchParams({
    purpose: input.purpose.slice(0, 30),
    amount: String(input.amountInr),
    buyer_name: input.buyerName.slice(0, 100),
    email: input.email,
    phone: input.phone.length === 10 ? input.phone : input.phone.replace(/\D/g, "").slice(-10),
    redirect_url: redirectUrl,
    webhook: webhookUrl,
    send_email: "False",
    send_sms: "False",
    allow_repeated_payments: "False",
  });

  const res = await fetch(`${instamojoApiBase()}/payment-requests/`, {
    method: "POST",
    headers: instamojoHeaders(),
    body,
  });

  const text = await res.text();
  let json: {
    success?: boolean;
    message?: string | Record<string, string[]>;
    payment_request?: {
      id: string;
      longurl: string;
      amount: string;
      status: string;
    };
  };
  try {
    json = JSON.parse(text);
  } catch {
    console.error("[Instamojo] non-JSON response", res.status, text);
    throw ApiError.badRequest("Instamojo payment create failed");
  }

  if (!res.ok || !json.success || !json.payment_request?.id || !json.payment_request?.longurl) {
    console.error("[Instamojo] create payment request failed", res.status, json);
    let msg =
      typeof json.message === "string"
        ? json.message
        : json.message
          ? JSON.stringify(json.message)
          : "Unable to create Instamojo payment";
    if (
      res.status === 403 ||
      /permission/i.test(msg)
    ) {
      msg =
        "Instamojo denied creating a payment request (403). " +
        "Your API keys work for read, but this account cannot CREATE payment requests. " +
        "In Instamojo dashboard: complete KYC, enable Payment Requests / API access for this app, " +
        "and confirm you are using Private API Key + Auth Token from the same live/test mode. " +
        "Original: " +
        msg;
    }
    throw ApiError.badRequest(msg);
  }

  return json.payment_request;
}

async function fetchInstamojoPaymentRequest(paymentRequestId: string) {
  const res = await fetch(
    `${instamojoApiBase()}/payment-requests/${encodeURIComponent(paymentRequestId)}/`,
    {
      method: "GET",
      headers: {
        "X-Api-Key": process.env.INSTAMOJO_API_KEY!.trim(),
        "X-Auth-Token": process.env.INSTAMOJO_AUTH_TOKEN!.trim(),
      },
    }
  );
  const text = await res.text();
  let json: {
    success?: boolean;
    payment_request?: {
      id: string;
      status: string;
      amount: string;
      payments?: Array<{
        payment_id: string;
        status: string;
        amount: string;
      }>;
    };
  };
  try {
    json = JSON.parse(text);
  } catch {
    throw ApiError.badRequest("Invalid Instamojo response");
  }
  if (!res.ok || !json.success || !json.payment_request) {
    console.error("[Instamojo] fetch payment request failed", res.status, text);
    throw ApiError.badRequest("Could not verify Instamojo payment");
  }
  return json.payment_request;
}

async function createRazorpayOrder(input: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const keyId = process.env.RAZORPAY_KEY_ID!.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET!.trim();
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: input.amountInr * 100,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    console.error("[Razorpay] order create failed", res.status, text);
    throw ApiError.badRequest("Unable to create payment order. Try again.");
  }

  return (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
    status: string;
  };
}

export async function createWebinarPaymentOrder(registrationId: string) {
  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: registrationId },
    include: { webinar: true },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }
  if (
    registration.status !== WebinarRegistrationStatus.PENDING_PAYMENT &&
    registration.status !== WebinarRegistrationStatus.OTP_VERIFIED
  ) {
    if (
      registration.status === WebinarRegistrationStatus.PAID ||
      registration.status === WebinarRegistrationStatus.ATTENDED ||
      registration.status === WebinarRegistrationStatus.CREDITS_UNLOCKED
    ) {
      throw ApiError.conflict("Payment already completed", {
        registrationCode: registration.registrationCode,
      });
    }
    throw ApiError.badRequest("Registration is not ready for payment");
  }

  const mode = getPaymentMode();
  const amountInr = registration.amountInr || registration.webinar.priceInr;

  if (mode === "mock") {
    const mockOrderId = `order_mock_${registration.id.slice(0, 8)}_${Date.now()}`;
    const payment = await prisma.webinarPayment.create({
      data: {
        registrationId: registration.id,
        amountInr,
        status: WebinarPaymentStatus.INITIATED,
        provider: "mock",
        razorpayOrderId: mockOrderId,
      },
    });
    await prisma.webinarRegistration.update({
      where: { id: registration.id },
      data: {
        status: WebinarRegistrationStatus.PENDING_PAYMENT,
        razorpayOrderId: mockOrderId,
        amountInr,
      },
    });

    return {
      mode: "mock" as const,
      registrationId: registration.id,
      registrationCode: registration.registrationCode,
      amountInr,
      currency: "INR",
      orderId: mockOrderId,
      paymentId: payment.id,
      webinarTitle: registration.webinar.title,
    };
  }

  if (mode === "instamojo") {
    const pr = await createInstamojoPaymentRequest({
      amountInr,
      purpose: `Webinar ${registration.registrationCode}`.slice(0, 30),
      buyerName: registration.fullName,
      email: registration.email,
      phone: registration.mobile,
      registrationId: registration.id,
    });

    const payment = await prisma.webinarPayment.create({
      data: {
        registrationId: registration.id,
        amountInr,
        status: WebinarPaymentStatus.INITIATED,
        provider: "instamojo",
        razorpayOrderId: pr.id, // stores external payment_request id
      },
    });

    await prisma.webinarRegistration.update({
      where: { id: registration.id },
      data: {
        status: WebinarRegistrationStatus.PENDING_PAYMENT,
        razorpayOrderId: pr.id,
        amountInr,
      },
    });

    return {
      mode: "instamojo" as const,
      registrationId: registration.id,
      registrationCode: registration.registrationCode,
      amountInr,
      currency: "INR",
      orderId: pr.id,
      paymentRequestId: pr.id,
      paymentUrl: pr.longurl,
      paymentId: payment.id,
      webinarTitle: registration.webinar.title,
    };
  }

  // Razorpay
  const order = await createRazorpayOrder({
    amountInr,
    receipt: registration.registrationCode,
    notes: {
      registrationId: registration.id,
      webinarId: registration.webinarId,
      email: registration.email,
    },
  });

  const payment = await prisma.webinarPayment.create({
    data: {
      registrationId: registration.id,
      amountInr,
      status: WebinarPaymentStatus.INITIATED,
      provider: "razorpay",
      razorpayOrderId: order.id,
    },
  });

  await prisma.webinarRegistration.update({
    where: { id: registration.id },
    data: {
      status: WebinarRegistrationStatus.PENDING_PAYMENT,
      razorpayOrderId: order.id,
      amountInr,
    },
  });

  return {
    mode: "razorpay" as const,
    registrationId: registration.id,
    registrationCode: registration.registrationCode,
    amountInr,
    currency: "INR",
    orderId: order.id,
    paymentId: payment.id,
    keyId: process.env.RAZORPAY_KEY_ID!.trim(),
    webinarTitle: registration.webinar.title,
    prefill: {
      name: registration.fullName,
      email: registration.email,
      contact: registration.mobile,
    },
  };
}

export async function confirmMockPayment(registrationId: string) {
  if (getPaymentMode() !== "mock") {
    throw ApiError.badRequest("Mock payment is disabled when a payment provider is configured");
  }

  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: registrationId },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }

  const result = await fulfillWebinarPayment({
    registrationId,
    razorpayOrderId: registration.razorpayOrderId,
    razorpayPaymentId: `pay_mock_${Date.now()}`,
    provider: "mock",
    rawPayload: { mode: "mock", confirmedAt: new Date().toISOString() },
  });

  return {
    ...result,
    registrationCode: result.registration.registrationCode,
    status: result.registration.status,
  };
}

export async function verifyRazorpayPayment(input: {
  registrationId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!secret) {
    throw ApiError.badRequest("Razorpay is not configured");
  }

  const body = `${input.razorpayOrderId}|${input.razorpayPaymentId}`;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  if (expected !== input.razorpaySignature) {
    throw ApiError.badRequest("Invalid payment signature");
  }

  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: input.registrationId },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }
  if (
    registration.razorpayOrderId &&
    registration.razorpayOrderId !== input.razorpayOrderId
  ) {
    throw ApiError.badRequest("Order does not match registration");
  }

  const result = await fulfillWebinarPayment({
    registrationId: input.registrationId,
    razorpayOrderId: input.razorpayOrderId,
    razorpayPaymentId: input.razorpayPaymentId,
    razorpaySignature: input.razorpaySignature,
    provider: "razorpay",
  });

  return {
    ...result,
    registrationCode: result.registration.registrationCode,
    status: result.registration.status,
  };
}

/**
 * After Instamojo redirect, verify payment_request status and complete enrollment.
 * Query: registrationId, payment_request_id, payment_id, payment_status
 */
export async function verifyInstamojoPayment(input: {
  registrationId: string;
  paymentRequestId?: string;
  paymentId?: string;
  paymentStatus?: string;
}) {
  if (!instamojoConfigured()) {
    throw ApiError.badRequest("Instamojo is not configured");
  }

  const registration = await prisma.webinarRegistration.findUnique({
    where: { id: input.registrationId },
  });
  if (!registration) {
    throw ApiError.notFound("Registration not found");
  }

  if (
    registration.status === WebinarRegistrationStatus.PAID ||
    registration.status === WebinarRegistrationStatus.ATTENDED ||
    registration.status === WebinarRegistrationStatus.CREDITS_UNLOCKED
  ) {
    const session = await fulfillWebinarPayment({
      registrationId: registration.id,
      razorpayOrderId: registration.razorpayOrderId,
      provider: "instamojo",
    });
    return {
      ...session,
      registrationCode: session.registration.registrationCode,
      status: session.registration.status,
      alreadyPaid: true as const,
    };
  }

  const paymentRequestId =
    input.paymentRequestId || registration.razorpayOrderId || undefined;
  if (!paymentRequestId) {
    throw ApiError.badRequest("Missing Instamojo payment request id");
  }

  if (
    registration.razorpayOrderId &&
    paymentRequestId !== registration.razorpayOrderId
  ) {
    throw ApiError.badRequest("Payment request does not match registration");
  }

  const pr = await fetchInstamojoPaymentRequest(paymentRequestId);
  const payments = pr.payments || [];
  const successful = payments.find(
    (p) =>
      String(p.status).toLowerCase() === "credit" ||
      String(p.status).toLowerCase() === "completed"
  );

  // Instamojo payment_request status: Completed / Pending / Failed / ...
  const prStatus = String(pr.status || "").toLowerCase();
  const redirectOk =
    String(input.paymentStatus || "").toLowerCase() === "credit" ||
    String(input.paymentStatus || "").toLowerCase() === "completed";

  if (!successful && prStatus !== "completed" && !redirectOk) {
    throw ApiError.badRequest(
      `Payment not completed yet (status: ${pr.status || input.paymentStatus || "unknown"})`
    );
  }

  const paymentId =
    successful?.payment_id ||
    input.paymentId ||
    payments[0]?.payment_id ||
    `instamojo_${Date.now()}`;

  const result = await fulfillWebinarPayment({
    registrationId: registration.id,
    razorpayOrderId: paymentRequestId,
    razorpayPaymentId: paymentId,
    provider: "instamojo",
    rawPayload: {
      payment_request: pr,
      payment_id: paymentId,
      payment_status: input.paymentStatus,
    },
  });

  return {
    ...result,
    registrationCode: result.registration.registrationCode,
    status: result.registration.status,
  };
}

/** Instamojo webhook (form-urlencoded). Best-effort fulfill. */
export async function handleInstamojoWebhook(body: Record<string, string>) {
  if (!instamojoConfigured()) {
    throw ApiError.badRequest("Instamojo is not configured");
  }

  const paymentRequestId = body.payment_request_id || body.payment_request;
  const paymentId = body.payment_id;
  const status = (body.status || body.payment_status || "").toLowerCase();

  if (!paymentRequestId) {
    throw ApiError.badRequest("Missing payment_request_id");
  }

  if (status && status !== "credit" && status !== "completed") {
    return { ignored: true, status };
  }

  const registration = await prisma.webinarRegistration.findFirst({
    where: { razorpayOrderId: paymentRequestId },
  });
  if (!registration) {
    console.warn("[Instamojo webhook] no registration for", paymentRequestId);
    return { ignored: true, reason: "registration_not_found" };
  }

  const result = await verifyInstamojoPayment({
    registrationId: registration.id,
    paymentRequestId,
    paymentId,
    paymentStatus: status || "Credit",
  });

  return { ignored: false, ...result };
}
