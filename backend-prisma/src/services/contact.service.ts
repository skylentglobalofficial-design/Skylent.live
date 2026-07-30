/**
 * Website contact flow — ported from Skylent-platform marketing `src/lib/contact.ts`.
 *
 * Flow:
 *   validate + rate-limit → save ContactSubmission → email admin via SMTP (async)
 *
 * Env (SMTP):
 *   SMTP_HOST, SMTP_USER, SMTP_PASS  (required for email)
 *   SMTP_PORT                        (default 587; 465 = secure)
 *   ADMIN_EMAIL                      (default support@skylent.live)
 */
import nodemailer from "nodemailer";
import { ContactSource } from "@prisma/client";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

export interface ContactInput {
  name?: string;
  email?: string;
  phone?: string;
  program?: string;
  course_interest?: string;
  message?: string;
  ipAddress?: string;
  userAgent?: string;
}

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

export async function createWebsiteContactSubmission(input: ContactInput) {
  const data = validateContactInput(input, true);
  checkRateLimit(input.ipAddress || "unknown");

  const program = (input.program || input.course_interest || "").trim();
  const message = program
    ? `[Program: ${sanitize(program)}] ${data.message}`
    : data.message;

  const submission = await prisma.contactSubmission.create({
    data: {
      name: data.name,
      email: data.email,
      phone: data.phone,
      message,
      source: ContactSource.WEBSITE,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
  });

  // Fire-and-forget email (same as marketing)
  sendEmailNotification({
    id: submission.id,
    name: submission.name,
    email: submission.email,
    phone: submission.phone,
    message: submission.message,
    source: "website",
    createdAt: submission.createdAt,
  }).catch((error) => {
    console.error("Failed to send contact email notification:", error);
  });

  return submission;
}

export async function createPartnerContactSubmission(input: {
  institute_name: string;
  contact_person: string;
  email: string;
  phone: string;
  message: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  return createWebsiteContactSubmission({
    name: input.contact_person,
    email: input.email,
    phone: input.phone,
    program: `Institution: ${input.institute_name}`,
    message: input.message,
    ipAddress: input.ipAddress,
    userAgent: input.userAgent,
  });
}

function validateContactInput(input: ContactInput, requirePhone: boolean) {
  const name = sanitize(input.name || "");
  const email = sanitize(input.email || "").toLowerCase();
  const phone = sanitize(input.phone || "");
  const message = sanitize(input.message || "");

  if (!name || !email || !message || (requirePhone && !phone)) {
    throw ApiError.badRequest(
      requirePhone
        ? "All fields are required."
        : "Name, email, and message are required."
    );
  }

  if (name.length > 100) {
    throw ApiError.badRequest("Name is too long (max 100 characters).");
  }

  if (!isValidEmail(email)) {
    throw ApiError.badRequest("Please provide a valid email address.");
  }

  if (requirePhone && !isValidPhone(phone)) {
    throw ApiError.badRequest("Please provide a valid phone number.");
  }

  if (message.length > 5000) {
    throw ApiError.badRequest("Message is too long (max 5000 characters).");
  }

  return { name, email, phone, message };
}

function checkRateLimit(ip: string) {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return;
  }

  if (entry.count >= RATE_LIMIT_MAX) {
    throw new ApiError(
      429,
      "TOO_MANY_REQUESTS",
      "Too many requests. Please try again later."
    );
  }

  entry.count++;
}

function sanitize(input: string) {
  return input.trim().replace(/[<>]/g, "");
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone: string) {
  const digits = phone.replace(/[^\d]/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

async function sendEmailNotification(data: {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  source: "website" | "student_lms";
  createdAt: Date;
}) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log("SMTP not configured - skipping email notification.");
    console.log("Submission saved to DB:", data.id);
    return;
  }

  const port = Number(process.env.SMTP_PORT) || 587;
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const adminEmail = process.env.ADMIN_EMAIL || "support@skylent.live";
  const { message, program } = parseMessageForEmail(data.message);
  const sourceLabel =
    data.source === "student_lms"
      ? "Student LMS Support Query"
      : "Website Contact Form";
  const submittedAt = data.createdAt.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  const textBody = [
    "New query received",
    "",
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || "Not provided"}`,
    ...(program ? [`Program: ${program}`] : []),
    `Source: ${sourceLabel}`,
    `Submitted: ${submittedAt}`,
    "",
    "Message:",
    message,
    "",
    `Submission ID: ${data.id}`,
  ].join("\n");

  await transporter.sendMail({
    from: `"Skylent Global" <${process.env.SMTP_USER}>`,
    to: adminEmail,
    replyTo: data.email,
    subject: `New inquiry from ${data.name} - ${sourceLabel}`,
    text: textBody,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #1e40af; padding: 20px 24px; border-radius: 8px 8px 0 0;">
          <h2 style="color: #fff; margin: 0; font-size: 18px;">New Query Received</h2>
        </div>
        <div style="background: #f8fafc; padding: 24px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
          <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
          <p><strong>Email:</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
          <p><strong>Phone:</strong> ${
            data.phone
              ? `<a href="tel:${escapeHtml(data.phone)}">${escapeHtml(data.phone)}</a>`
              : "Not provided"
          }</p>
          ${program ? `<p><strong>Program:</strong> ${escapeHtml(program)}</p>` : ""}
          <p><strong>Source:</strong> ${sourceLabel}</p>
          <p><strong>Submitted:</strong> ${submittedAt}</p>
          <p><strong>Message:</strong></p>
          <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
          <p style="font-size: 12px; color: #94a3b8;">Submission ID: ${data.id}</p>
        </div>
      </div>
    `,
  });

  console.info("[contact] SMTP email sent to", adminEmail, "for", data.id);
}

function parseMessageForEmail(rawMessage: string) {
  const programMatch = rawMessage.match(/^\[Program: ([^\]]+)\]\s*([\s\S]*)$/);
  if (!programMatch) {
    return { message: rawMessage };
  }
  return {
    program: programMatch[1],
    message: programMatch[2],
  };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
