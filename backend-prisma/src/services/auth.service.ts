import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AccountStatus, UserRole } from "@prisma/client";
import { jwtSecret } from "../config/env.js";
import { ApiError } from "../lib/api-error.js";
import { prisma } from "../lib/prisma.js";

function signSession(user: {
  id: string;
  role: UserRole;
  organizationId: string | null;
}) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: user.organizationId,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );
}

/** "satvik srivastava" → "Satvik Srivastava" (Google / free-text names) */
function formatPersonName(fullName: string) {
  const raw = fullName.trim().replace(/\s+/g, " ");
  if (!raw) return raw;
  return raw
    .split(" ")
    .map((word) =>
      word
        .split("-")
        .map((part) => {
          if (!part) return part;
          if (part.includes("'")) {
            return part
              .split("'")
              .map((seg) =>
                seg
                  ? seg.charAt(0).toUpperCase() + seg.slice(1).toLowerCase()
                  : seg
              )
              .join("'");
          }
          return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
        })
        .join("-")
    )
    .join(" ");
}

async function toAuthResponse(user: {
  id: string;
  role: UserRole;
  organizationId: string | null;
  password: string;
  [key: string]: unknown;
}) {
  const token = signSession(user);
  const { password: _password, ...safeUser } = user;
  const { getUserFeatureAccess } = await import("./feature-grant.service.js");
  const access = await getUserFeatureAccess(user.id);
  return {
    token,
    user: {
      ...safeUser,
      featureFullAccess: access.fullAccess,
      featureKeys: access.fullAccess ? null : access.features,
    },
  };
}

export async function login(rawEmail: string, password: string) {
  const email = rawEmail.trim().toLowerCase();
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  if (!user) {
    throw ApiError.unauthorized("Invalid credentials");
  }

  if (user.status !== AccountStatus.ACTIVE) {
    throw ApiError.unauthorized(
      user.status === AccountStatus.SUSPENDED
        ? "Account is suspended. Contact your institute admin."
        : "Account is inactive. Contact your institute admin."
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    // Google-only accounts should use Continue with Google
    if (user.googleId) {
      throw ApiError.unauthorized(
        "This account uses Google Sign-In. Please continue with Google."
      );
    }
    throw ApiError.unauthorized("Invalid credentials");
  }

  return toAuthResponse(user);
}

type GoogleTokenInfo = {
  sub: string;
  email?: string;
  email_verified?: string | boolean;
  name?: string;
  picture?: string;
  aud?: string;
  iss?: string;
};

async function verifyGoogleIdToken(idToken: string): Promise<GoogleTokenInfo> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    throw ApiError.badRequest(
      "Google Sign-In is not configured (GOOGLE_CLIENT_ID missing)"
    );
  }

  // Verify via Google tokeninfo (simple + no extra SDK dependency)
  const res = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`
  );
  const data = (await res.json()) as GoogleTokenInfo & { error?: string };
  if (!res.ok || data.error) {
    throw ApiError.unauthorized("Invalid Google credential");
  }
  if (data.aud !== clientId) {
    throw ApiError.unauthorized("Google credential audience mismatch");
  }
  if (data.iss && !["accounts.google.com", "https://accounts.google.com"].includes(data.iss)) {
    throw ApiError.unauthorized("Invalid Google token issuer");
  }
  const verified =
    data.email_verified === true || data.email_verified === "true";
  if (!data.email || !verified) {
    throw ApiError.unauthorized("Google email is not verified");
  }
  if (!data.sub) {
    throw ApiError.unauthorized("Invalid Google subject");
  }
  return data;
}

/**
 * Sign in / sign up open learner (or existing user by email) via Google ID token.
 * College LMS roles cannot be hijacked — only OPEN_STUDENT created; existing non-open users blocked.
 */
export async function loginWithGoogle(idToken: string) {
  const profile = await verifyGoogleIdToken(idToken);
  const email = profile.email!.trim().toLowerCase();
  const googleId = profile.sub;
  const name = formatPersonName(
    profile.name || email.split("@")[0] || "Learner"
  );
  const picture = profile.picture || null;

  let user = await prisma.user.findFirst({
    where: {
      OR: [{ googleId }, { email }],
    },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  let isNewUser = false;

  if (user) {
    if (user.role !== UserRole.OPEN_STUDENT && user.role !== UserRole.SUPER_ADMIN) {
      throw ApiError.conflict(
        "This email is linked to a college LMS account. Use email/password sign-in for that account.",
        { field: "email", role: user.role }
      );
    }

    if (user.status !== AccountStatus.ACTIVE) {
      throw ApiError.unauthorized("Account is not active");
    }

    // Link googleId / refresh profile photo; normalize display name
    const nextName = formatPersonName(name || user.name || "Learner");
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        googleId: user.googleId || googleId,
        profilePicUrl: user.profilePicUrl || picture,
        name: nextName,
      },
      include: {
        organization: {
          select: { id: true, name: true, slug: true },
        },
      },
    });
  } else {
    isNewUser = true;
    const randomPassword = crypto.randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(randomPassword, 10);
    user = await prisma.user.create({
      data: {
        name,
        email,
        password: passwordHash,
        googleId,
        profilePicUrl: picture,
        role: UserRole.OPEN_STUDENT,
        status: AccountStatus.ACTIVE,
        organizationId: null,
        batchId: null,
      },
      include: {
        organization: {
          select: { id: true, name: true, slug: true },
        },
      },
    });
  }

  const session = await toAuthResponse(user);
  return {
    ...session,
    isNewUser,
    needsPhone: !user.phone,
  };
}

export function getGoogleClientIdPublic() {
  return process.env.GOOGLE_CLIENT_ID?.trim() || null;
}

/**
 * Self-serve signup for independent certification learners (no college affiliation).
 */
export async function registerOpenStudent(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  referralCode?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw ApiError.conflict("A user with this email already exists", { field: "email" });
  }

  if (input.password.length < 8) {
    throw ApiError.badRequest("Password must be at least 8 characters");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      password: passwordHash,
      role: UserRole.OPEN_STUDENT,
      status: AccountStatus.ACTIVE,
      organizationId: null,
      batchId: null,
      phone: input.phone?.trim() || null,
    },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      organizationId: null,
    },
    jwtSecret,
    { expiresIn: "7d" }
  );

  const { password: _password, ...safeUser } = user;
  if (input.referralCode) {
    const { applyReferralCode } = await import("./wallet-rewards.service.js");
    await applyReferralCode(user.id, input.referralCode).catch(() => undefined);
  }
  return { token, user: safeUser };
}

/** Let an authenticated user set/update their password (e.g. after webinar funnel auto-login). */
export async function setPassword(userId: string, password: string) {
  if (password.length < 8) {
    throw ApiError.badRequest("Password must be at least 8 characters");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw ApiError.notFound("User not found");
  }
  if (user.status !== AccountStatus.ACTIVE) {
    throw ApiError.forbidden("Account is not active");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const updated = await prisma.user.update({
    where: { id: userId },
    data: { password: passwordHash },
    include: {
      organization: {
        select: { id: true, name: true, slug: true },
      },
    },
  });

  const { password: _password, ...safeUser } = updated;
  return { user: safeUser };
}
