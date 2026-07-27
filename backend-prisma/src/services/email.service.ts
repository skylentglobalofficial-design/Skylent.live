/**
 * Resend transactional email (OTP + notices).
 *
 * Env:
 *   RESEND_API_KEY
 *   EMAIL_FROM   e.g. "Skylent <noreply@skylentglobal.com>"
 */

export type EmailSendResult = {
  ok: boolean;
  provider: "resend" | "none";
  skipped?: boolean;
  error?: string;
  raw?: unknown;
};

export async function sendOtpEmail(input: {
  to: string;
  otp: string;
  purpose?: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from =
    process.env.EMAIL_FROM?.trim() || "Skylent <onboarding@resend.dev>";

  if (!apiKey) {
    return { ok: false, provider: "none", skipped: true, error: "RESEND_API_KEY not set" };
  }

  const to = input.to.trim().toLowerCase();
  if (!to.includes("@")) {
    return { ok: false, provider: "resend", error: "Invalid email" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Your Skylent verification code",
        text: [
          `Your Skylent OTP is ${input.otp}.`,
          ``,
          `It is valid for 10 minutes. Do not share this code with anyone.`,
          input.purpose ? `Purpose: ${input.purpose}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
        html: `
          <div style="font-family:sans-serif;max-width:480px;line-height:1.5">
            <p>Your Skylent verification code is:</p>
            <p style="font-size:28px;font-weight:700;letter-spacing:4px">${input.otp}</p>
            <p style="color:#555">Valid for 10 minutes. Do not share this code.</p>
          </div>
        `,
      }),
    });

    const raw = await res.json().catch(() => null);
    if (!res.ok) {
      console.error("[Resend] send failed", res.status, raw);
      return {
        ok: false,
        provider: "resend",
        error:
          (raw as { message?: string })?.message ||
          `Resend HTTP ${res.status}`,
        raw,
      };
    }

    console.info("[Resend] OTP email accepted for", to.replace(/(.{2}).+(@.+)/, "$1***$2"));
    return { ok: true, provider: "resend", raw };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Resend request failed";
    console.error("[Resend] exception", message);
    return { ok: false, provider: "resend", error: message };
  }
}

export function isResendEnabled() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}
