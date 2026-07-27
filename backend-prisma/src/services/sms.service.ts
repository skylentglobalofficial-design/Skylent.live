/**
 * MSG91 SMS delivery for webinar OTP.
 *
 * Your panel template (SMS → Templates, id like 6a67...) is a **Flow / SMS**
 * template, NOT a SendOTP-product template. Sending it via /api/v5/otp returns:
 *   "Template ID Missing or Invalid Template"
 *
 * Correct API: POST https://control.msg91.com/api/v5/flow/
 * with template_id + recipients[].OTP for ##OTP## variable.
 *
 * Env:
 *   MSG91_AUTH_KEY
 *   MSG91_OTP_TEMPLATE_ID   (SMS template / flow id from Templates list)
 *   MSG91_SENDER_ID         optional (smsind) — already bound on template
 */

export type SmsSendResult = {
  ok: boolean;
  provider: "msg91" | "none";
  skipped?: boolean;
  error?: string;
  raw?: unknown;
  requestId?: string;
};

function msg91Configured() {
  return Boolean(process.env.MSG91_AUTH_KEY?.trim());
}

function parseMsg91Body(text: string): {
  type?: string;
  message?: string;
  msg?: string;
  request_id?: string;
} {
  try {
    return JSON.parse(text) as {
      type?: string;
      message?: string;
      msg?: string;
      request_id?: string;
    };
  } catch {
    return { message: text };
  }
}

/**
 * Send OTP SMS via MSG91 Flow API (matches SMS → Templates).
 * mobile10 = 10-digit Indian number without country code.
 */
export async function sendOtpSms(input: {
  mobile10: string;
  otp: string;
}): Promise<SmsSendResult> {
  const authkey = process.env.MSG91_AUTH_KEY?.trim();
  if (!authkey) {
    return { ok: false, provider: "none", skipped: true, error: "MSG91_AUTH_KEY not set" };
  }

  const templateId = process.env.MSG91_OTP_TEMPLATE_ID?.trim();
  if (!templateId) {
    console.warn(
      "[MSG91] MSG91_OTP_TEMPLATE_ID empty — SMS skipped. " +
        "Copy Template ID from SMS → Templates (e.g. skylent-otp)."
    );
    return {
      ok: false,
      provider: "msg91",
      skipped: true,
      error: "MSG91_OTP_TEMPLATE_ID not set",
    };
  }

  const mobile = `91${input.mobile10}`;

  try {
    // Primary: Flow API — works with SMS Templates (your skylent-otp id)
    // Variable in content is ##OTP## → pass OTP (and otp) on recipient
    const flowRes = await fetch("https://control.msg91.com/api/v5/flow/", {
      method: "POST",
      headers: {
        authkey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        template_id: templateId,
        short_url: "0",
        recipients: [
          {
            mobiles: mobile,
            // MSG91 variable matching is case-sensitive; send both common forms
            OTP: input.otp,
            otp: input.otp,
            var: input.otp,
          },
        ],
      }),
    });

    const flowText = await flowRes.text();
    const flowBody = parseMsg91Body(flowText);

    if (flowRes.ok && (!flowBody.type || flowBody.type.toLowerCase() === "success")) {
      const requestId =
        flowBody.request_id ||
        (typeof flowBody.message === "string" && /^[a-f0-9]+$/i.test(flowBody.message)
          ? flowBody.message
          : undefined);

      console.info(
        "[MSG91] Flow SMS accepted",
        "mobile=",
        mobile.replace(/(\d{4})\d{4}(\d{2})/, "$1****$2"),
        "template=",
        templateId,
        "request_id=",
        requestId
      );

      return {
        ok: true,
        provider: "msg91",
        raw: flowBody,
        requestId,
      };
    }

    // Fallback: SendOTP v5 (only works if template was created under OTP product)
    console.warn(
      "[MSG91] Flow API failed, trying OTP API",
      flowRes.status,
      flowText.slice(0, 300)
    );

    const otpUrl = new URL("https://control.msg91.com/api/v5/otp");
    otpUrl.searchParams.set("mobile", mobile);
    otpUrl.searchParams.set("otp", input.otp);
    otpUrl.searchParams.set("otp_length", "6");
    otpUrl.searchParams.set("otp_expiry", "10");
    otpUrl.searchParams.set("template_id", templateId);
    const senderId = process.env.MSG91_SENDER_ID?.trim();
    if (senderId) otpUrl.searchParams.set("sender", senderId);

    const otpRes = await fetch(otpUrl.toString(), {
      method: "POST",
      headers: {
        authkey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        mobile,
        otp: input.otp,
        template_id: templateId,
        ...(senderId ? { sender: senderId } : {}),
      }),
    });

    const otpText = await otpRes.text();
    const otpBody = parseMsg91Body(otpText);

    if (!otpRes.ok || (otpBody.type && otpBody.type.toLowerCase() === "error")) {
      const err =
        otpBody.message ||
        otpBody.msg ||
        flowBody.message ||
        flowBody.msg ||
        `MSG91 error: ${otpText.slice(0, 200)}`;
      console.error("[MSG91] Both Flow and OTP APIs failed", {
        flow: flowText.slice(0, 200),
        otp: otpText.slice(0, 200),
      });
      return { ok: false, provider: "msg91", error: String(err), raw: { flowBody, otpBody } };
    }

    console.info(
      "[MSG91] OTP API accepted",
      "request_id=",
      otpBody.request_id,
      "template=",
      templateId
    );

    return {
      ok: true,
      provider: "msg91",
      raw: otpBody,
      requestId: otpBody.request_id,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "MSG91 request failed";
    console.error("[MSG91] exception", message);
    return { ok: false, provider: "msg91", error: message };
  }
}

export function isMsg91Enabled() {
  return msg91Configured();
}

export function msg91DeliveryReady() {
  return Boolean(
    process.env.MSG91_AUTH_KEY?.trim() && process.env.MSG91_OTP_TEMPLATE_ID?.trim()
  );
}
