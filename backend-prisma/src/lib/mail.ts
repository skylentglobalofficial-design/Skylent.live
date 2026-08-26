import nodemailer from "nodemailer";

export function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  if (!isMailConfigured()) {
    console.warn("SMTP not configured — skipping email.", {
      to: input.to,
      subject: input.subject,
    });
    return { sent: false as const };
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

  const fromAddress = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER!;

  try {
    await transporter.sendMail({
      from: `"Skylent" <${fromAddress}>`,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html || `<pre style="font-family:sans-serif">${input.text}</pre>`,
    });
    console.info("[mail] sent", { to: input.to, subject: input.subject });
    return { sent: true as const };
  } catch (error) {
    console.error("[mail] failed", { to: input.to, subject: input.subject, error });
    return { sent: false as const };
  }
}
