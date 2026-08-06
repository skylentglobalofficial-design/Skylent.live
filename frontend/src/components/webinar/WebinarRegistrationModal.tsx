import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { toast } from "sonner";
import {
  Calendar,
  Clock,
  Sparkles,
  Ticket,
  UserCheck,
  ArrowRight,
  ShieldCheck,
  Loader2,
  Wallet,
  Eye,
  EyeOff,
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";

const registrationSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  mobileNumber: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  collegeName: z.string().min(2, "College/Institute name is required"),
  graduationYear: z.string().min(4, "Select your graduation year"),
  currentStatus: z.string().min(1, "Select your current status"),
  password: z.string().optional(),
  confirmPassword: z.string().optional(),
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;

type Step = "form" | "otp" | "payment" | "success";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  webinarSlug?: string;
  webinarTitle?: string;
  webinarDate?: string;
  priceInr?: number;
  initialValues?: Partial<RegistrationFormValues>;
}

const registrationDefaults: RegistrationFormValues = {
  fullName: "",
  email: "",
  mobileNumber: "",
  collegeName: "",
  graduationYear: "2026",
  currentStatus: "Student",
  password: "",
  confirmPassword: "",
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: unknown) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function WebinarRegistrationModal({
  open,
  onOpenChange,
  webinarSlug = "ai-marketing-launchpad-2026",
  webinarTitle = "AI Marketing Launchpad Masterclass 2026",
  webinarDate = "Sunday, August 16, 2026 • 6:00 PM IST",
  priceInr = 99,
  initialValues,
}: Props) {
  const { applySession, user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("form");
  const [submitting, setSubmitting] = useState(false);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [otp, setOtp] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  /** Google identity verified for this registration; email is locked. */
  const [viaGoogle, setViaGoogle] = useState(false);
  /** Keep this token in memory for webinar registration only; do not create a global session. */
  const [googleAuthToken, setGoogleAuthToken] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [ticketData, setTicketData] = useState<{
    fullName: string;
    email: string;
    collegeName: string;
    ticketId: string;
    status: string;
  } | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const isAuthenticatedLearner =
    user?.role === "open_student" ||
    user?.role === "OPEN_STUDENT" ||
    user?.role === "student" ||
    user?.role === "STUDENT";
  const usesExistingAccount = viaGoogle || isAuthenticatedLearner;

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: registrationDefaults,
  });

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    const bootstrap = async () => {
      setStep("form");
      setOtp("");
      setChallengeId(null);
      setRegistrationId(null);
      setTicketData(null);
      setResendIn(0);
      setViaGoogle(false);
      setGoogleAuthToken(null);
      form.reset({
        ...registrationDefaults,
        fullName: user?.name || "",
        email: user?.email || "",
        mobileNumber: user?.phone || "",
        ...initialValues,
        password: "",
        confirmPassword: "",
      });

      // Signed-in learner: resolve existing registration before showing full form
      if (
        user &&
        (user.role === "open_student" ||
          user.role === "OPEN_STUDENT" ||
          user.role === "student" ||
          user.role === "STUDENT")
      ) {
        setBootstrapping(true);
        try {
          const { data } = await api.get(`/webinars/${webinarSlug}/my-access`);
          if (cancelled) return;

          if (data?.state === "paid") {
            toast.success("You already paid for this webinar", {
              description: data.registrationCode
                ? `Pass #${data.registrationCode}`
                : "Opening your webinar library",
            });
            onOpenChange(false);
            navigate("/lms/webinars", { replace: true });
            return;
          }

          if (data?.state === "resume_payment" && data.registrationId) {
            const pre = data.prefill || {};
            const filled = {
              ...registrationDefaults,
              fullName: pre.fullName || user.name || "",
              email: pre.email || user.email || "",
              mobileNumber: pre.mobile || user.phone || "",
              collegeName: pre.collegeName || "",
              graduationYear: pre.graduationYear || "2026",
              currentStatus: pre.currentStatus || "Student",
              password: "",
              confirmPassword: "",
            };
            form.reset(filled);
            setRegistrationId(data.registrationId);

            if (data.detailsComplete) {
              // Normalize status to PENDING_PAYMENT then open checkout
              try {
                const { data: regData } = await api.post(
                  `/webinars/${webinarSlug}/register`,
                  {
                    fullName: filled.fullName,
                    email: filled.email,
                    mobile: filled.mobileNumber,
                    collegeName: filled.collegeName,
                    graduationYear: filled.graduationYear,
                    currentStatus: filled.currentStatus,
                  }
                );
                if (cancelled) return;
                setRegistrationId(regData.registration.id);
              } catch {
                // Keep existing registrationId if resume update fails
              }
              if (cancelled) return;
              setStep("payment");
              toast.message("Continue to payment", {
                description: "You already started this registration",
              });
            } else {
              // Need college / phone / etc.
              setStep("form");
              toast.message("Complete a few details", {
                description: "Then continue to payment for this webinar",
              });
            }
            return;
          }

          if (data?.state === "new" && data.prefill) {
            form.reset({
              ...registrationDefaults,
              fullName: data.prefill.fullName || user.name || "",
              email: data.prefill.email || user.email || "",
              mobileNumber: data.prefill.mobile || user.phone || "",
              collegeName: data.prefill.collegeName || "",
              graduationYear: data.prefill.graduationYear || "2026",
              currentStatus: data.prefill.currentStatus || "Student",
              password: "",
              confirmPassword: "",
            });
          }
        } catch {
          // Fall through to normal form if resolve fails
        } finally {
          if (!cancelled) setBootstrapping(false);
        }
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [open, form, initialValues, user, webinarSlug, navigate, onOpenChange]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const apiErrorMessage = (error: unknown, fallback: string) => {
    const err = error as {
      response?: { data?: { message?: string; details?: unknown } };
      message?: string;
    };
    return err.response?.data?.message || err.message || fallback;
  };

  const handleGoogleCredential = async (idToken: string) => {
    setSubmitting(true);
    try {
      const { data: auth } = await api.post("/auth/google", { idToken });
      if (!auth?.token || !auth?.user) throw new Error("Invalid Google response");
      const googleUser = auth.user as {
        name?: unknown;
        email?: unknown;
      };
      const googleName = String(googleUser.name || "").trim();
      const googleEmail = String(googleUser.email || "").trim();
      if (!googleName || !googleEmail) {
        throw new Error("Google did not return the required profile details");
      }

      // The token is intentionally kept local to this modal. Applying it to
      // AuthProvider would log the learner into the dashboard immediately.
      setGoogleAuthToken(auth.token);
      setViaGoogle(true);
      form.setValue("fullName", googleName, { shouldValidate: true });
      form.setValue("email", googleEmail, { shouldValidate: true });
      form.setValue("password", "");
      form.setValue("confirmPassword", "");
      setStep("form");
      toast.success("Google details added", {
        description: "Name and email filled. Add phone & college, then verify OTP",
      });
    } catch (error) {
      toast.error(apiErrorMessage(error, "Google sign-in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const createRegistration = async (
    values: RegistrationFormValues,
    otpToken?: string
  ) => {
    const payload: Record<string, unknown> = {
      fullName: values.fullName,
      email: values.email,
      mobile: values.mobileNumber,
      collegeName: values.collegeName,
      graduationYear: values.graduationYear,
      currentStatus: values.currentStatus,
      ...(otpToken ? { otpToken } : {}),
    };

    if (!usesExistingAccount) {
      payload.password = values.password;
      payload.confirmPassword = values.confirmPassword;
    }

    const { data: regData } = await api.post(
      `/webinars/${webinarSlug}/register`,
      payload,
      viaGoogle && googleAuthToken
        ? { headers: { Authorization: `Bearer ${googleAuthToken}` } }
        : undefined
    );

    setRegistrationId(regData.registration.id);
    setStep("payment");
    toast.success(
      isAuthenticatedLearner
        ? "Details confirmed - continue to payment"
        : "Verified - continue to payment",
      {
        description: isAuthenticatedLearner
          ? "Review the webinar price and reserve your seat"
          : "You can sign in later with this email and password",
      }
    );
  };

  const sendOtp = async (values: RegistrationFormValues) => {
    if (!usesExistingAccount) {
      if (!values.password || values.password.length < 8) {
        form.setError("password", { message: "Password must be at least 8 characters" });
        return;
      }
      if (values.password !== values.confirmPassword) {
        form.setError("confirmPassword", { message: "Passwords do not match" });
        return;
      }
    }

    setSubmitting(true);
    try {
      const check = await api.post(`/webinars/${webinarSlug}/check`, {
        email: values.email,
        mobile: values.mobileNumber,
      });
      const checkData = check.data;

      if (
        checkData?.available === false &&
        checkData?.reason === "MOBILE_ALREADY_REGISTERED"
      ) {
        const message =
          checkData.message ||
          "This mobile number is already registered with another email";
        form.setError("mobileNumber", { message });
        toast.error(message);
        return;
      }

      if (checkData?.available === false && checkData?.reason === "ALREADY_REGISTERED") {
        // Already paid — do not re-register
        setTicketData({
          fullName: checkData.fullName || values.fullName,
          email: checkData.email || values.email,
          collegeName: checkData.collegeName || values.collegeName,
          ticketId: checkData.registrationCode,
          status: checkData.status,
        });
        if (isAuthenticatedLearner) {
          toast.success("You already paid for this webinar");
          onOpenChange(false);
          navigate("/lms/webinars", { replace: true });
          return;
        }
        setStep("success");
        toast.info("You are already registered for this webinar", {
          description: `Pass #${checkData.registrationCode}`,
        });
        return;
      }

      if (checkData?.available === false) {
        toast.error(checkData.message || "Registration is not available");
        return;
      }

      // Resume unpaid registration — skip OTP when signed in; jump to payment if details complete
      if (checkData?.resumable && checkData?.registrationId) {
        if (checkData.fullName) {
          form.setValue("fullName", checkData.fullName);
        }
        if (checkData.collegeName) {
          form.setValue("collegeName", checkData.collegeName);
        }
        if (checkData.graduationYear) {
          form.setValue("graduationYear", checkData.graduationYear);
        }
        if (checkData.currentStatus) {
          form.setValue("currentStatus", checkData.currentStatus);
        }

        const detailsOk =
          Boolean(values.fullName?.trim()) &&
          Boolean(values.email?.trim()) &&
          Boolean(values.mobileNumber?.trim()) &&
          Boolean(values.collegeName?.trim()) &&
          Boolean(values.graduationYear?.trim()) &&
          Boolean(values.currentStatus?.trim());

        if (isAuthenticatedLearner && detailsOk) {
          // Ensure registration is linked/updated then pay
          await createRegistration(values);
          return;
        }

        if (!isAuthenticatedLearner && detailsOk && checkData.needsPayment) {
          // Guest with existing pending reg — still need OTP once if not authenticated
          // but if already PENDING_PAYMENT they verified before; allow resume to payment
          if (
            checkData.status === "PENDING_PAYMENT" ||
            checkData.status === "OTP_VERIFIED"
          ) {
            setRegistrationId(checkData.registrationId);
            setStep("payment");
            toast.message("Continue to payment", {
              description: "We found your earlier registration",
            });
            return;
          }
        }
      }

      if (isAuthenticatedLearner) {
        await createRegistration(values);
        return;
      }

      const { data } = await api.post("/webinars/otp/send", {
        mobile: values.mobileNumber,
        email: values.email,
        webinarSlug,
      });

      setChallengeId(data.challengeId);
      setResendIn(data.resendAfterSeconds ?? 30);
      setStep("otp");
      const channels = Array.isArray(data.channels) ? data.channels : [];
      const via =
        channels.length > 0
          ? channels.map((c: string) => (c === "sms" ? "SMS" : c === "email" ? "email" : c)).join(" + ")
          : "your phone or email";
      toast.success(`OTP sent via ${via}`, {
        description: "Enter the 6-digit code to continue",
      });
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not send OTP"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    const values = form.getValues();
    if (!/^\d{6}$/.test(otp)) {
      toast.error("Enter the 6-digit OTP");
      return;
    }
    setSubmitting(true);
    try {
      const { data: otpData } = await api.post("/webinars/otp/verify", {
        mobile: values.mobileNumber,
        code: otp,
        challengeId: challengeId ?? undefined,
      });
      await createRegistration(values, otpData.otpToken);
    } catch (error) {
      toast.error(apiErrorMessage(error, "OTP verification failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendIn > 0) return;
    const values = form.getValues();
    setSubmitting(true);
    try {
      const { data } = await api.post("/webinars/otp/send", {
        mobile: values.mobileNumber,
        email: values.email,
        webinarSlug,
      });
      setChallengeId(data.challengeId);
      setResendIn(data.resendAfterSeconds ?? 30);
      toast.success("OTP resent", {
        description: "Enter the new 6-digit code",
      });
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not resend OTP"));
    } finally {
      setSubmitting(false);
    }
  };

  const signInFromPayment = async (paid: Record<string, unknown> | null | undefined) => {
    if (!paid || typeof paid !== "object") return false;
    const token =
      (typeof paid.token === "string" && paid.token) ||
      (typeof (paid as { data?: { token?: string } }).data?.token === "string"
        ? (paid as { data: { token: string } }).data.token
        : "");
    const rawUser =
      paid.user ??
      (paid as { data?: { user?: unknown } }).data?.user ??
      null;
    if (token && rawUser) {
      await applySession(token, rawUser);
      return true;
    }
    // Already signed in as open learner — keep existing session
    if (isAuthenticatedLearner && user) {
      return true;
    }
    return false;
  };

  const finishAfterPayment = async (
    paid: Record<string, unknown> | null | undefined,
    fallbackCode: string
  ) => {
    const values = form.getValues();
    const code =
      (typeof paid?.registrationCode === "string" && paid.registrationCode) ||
      fallbackCode;
    const status =
      (typeof paid?.status === "string" && paid.status) || "PAID";
    setTicketData({
      fullName: values.fullName,
      email: values.email,
      collegeName: values.collegeName,
      ticketId: code,
      status,
    });

    const signedIn = await signInFromPayment(paid);
    setStep("success");
    toast.success("Seat reserved — webinar unlocked in your library");
    if (signedIn) {
      window.setTimeout(() => {
        onOpenChange(false);
        // Webinar flow only — do not mix with programs
        navigate("/lms/webinars", { replace: true });
      }, 800);
    } else {
      toast.message("Sign in to open your library", {
        description: "Use the email and password from registration",
      });
    }
  };

  const goToDashboard = () => {
    onOpenChange(false);
    // Prefer private library when session exists; otherwise login with return path
    if (user || isAuthenticatedLearner) {
      navigate("/dashboard", { replace: true });
    } else {
      navigate(`/login?redirect=${encodeURIComponent("/dashboard")}`, {
        replace: true,
      });
    }
  };

  const handlePay = async () => {
    if (!registrationId) {
      toast.error("Missing registration. Start again.");
      return;
    }
    setSubmitting(true);
    try {
      const { data: order } = await api.post("/webinars/payments/create-order", {
        registrationId,
      });

      if (order.mode === "mock") {
        const { data: paid } = await api.post("/webinars/payments/confirm-mock", {
          registrationId,
        });
        await finishAfterPayment(paid, order.registrationCode);
        return;
      }

      // Instamojo: redirect to hosted payment page
      if (order.mode === "instamojo") {
        if (!order.paymentUrl) {
          toast.error("Instamojo payment URL missing");
          return;
        }
        toast.message("Redirecting to Instamojo…");
        // Persist registration so return page can recover if query is stripped
        try {
          sessionStorage.setItem(
            "skylent_webinar_payment",
            JSON.stringify({
              registrationId,
              paymentRequestId: order.paymentRequestId || order.orderId,
            })
          );
        } catch {
          /* ignore */
        }
        window.location.assign(order.paymentUrl as string);
        return;
      }

      // Razorpay Checkout
      if (order.mode === "razorpay") {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          toast.error("Could not load Razorpay checkout");
          return;
        }

        await new Promise<void>((resolve, reject) => {
          const rzp = new window.Razorpay!({
            key: order.keyId,
            amount: order.amountInr * 100,
            currency: order.currency || "INR",
            name: "Skylent Education",
            description: order.webinarTitle || webinarTitle,
            order_id: order.orderId,
            prefill: order.prefill,
            theme: { color: "#ff6545" },
            handler: async (response: {
              razorpay_order_id: string;
              razorpay_payment_id: string;
              razorpay_signature: string;
            }) => {
              try {
                const { data: paid } = await api.post("/webinars/payments/verify", {
                  registrationId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                });
                finishAfterPayment(paid, order.registrationCode);
                resolve();
              } catch (err) {
                toast.error(apiErrorMessage(err, "Payment verification failed"));
                reject(err);
              }
            },
          });
          rzp.on("payment.failed", () => {
            toast.error("Payment failed. Please try again.");
            reject(new Error("payment_failed"));
          });
          rzp.open();
        });
        return;
      }

      toast.error(`Unknown payment mode: ${order.mode}`);
    } catch (error) {
      if ((error as Error)?.message !== "payment_failed") {
        toast.error(apiErrorMessage(error, "Could not start payment"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setStep("form");
    setViaGoogle(false);
    setGoogleAuthToken(null);
    form.reset();
    onOpenChange(false);
  };

  const titleByStep: Record<Step, string> = {
    form: usesExistingAccount ? "Confirm webinar details" : "Register for Webinar",
    otp: "Verify mobile OTP",
    payment: "Complete payment",
    success: "Registration Confirmed!",
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-white/10 bg-[#0a0c12]/95 backdrop-blur-2xl text-white rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        <DialogHeader className="text-left space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ff6545]/30 bg-[#ff6545]/10 px-3 py-1 text-xs font-semibold text-[#ff8068] w-fit">
            <Sparkles className="h-3.5 w-3.5 text-[#ff6545]" />
            <span>Exclusive Live Webinar · ₹{priceInr}</span>
          </div>
          <DialogTitle className="text-2xl font-semibold tracking-tight text-white">
            {bootstrapping ? "Checking your registration…" : titleByStep[step]}
          </DialogTitle>
          <DialogDescription className="text-sm text-white/60">
            {bootstrapping
              ? "Looking up your account for this webinar"
              : step === "success"
                ? "Save your official entry pass below."
                : webinarTitle}
          </DialogDescription>
        </DialogHeader>

        {bootstrapping && (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#ff6545]" />
            <p className="text-sm text-white/55">
              Checking if you already registered or paid…
            </p>
          </div>
        )}

        {!bootstrapping && step === "form" && (
          <form onSubmit={form.handleSubmit(sendOtp)} className="space-y-4 mt-2">
            {!usesExistingAccount && (
              <div className="space-y-3 pb-1">
                <GoogleSignInButton
                  onCredential={handleGoogleCredential}
                  text="continue_with"
                />
                <div className="flex items-center gap-3 text-[11px] text-white/35">
                  <span className="h-px flex-1 bg-white/10" />
                  or email
                  <span className="h-px flex-1 bg-white/10" />
                </div>
              </div>
            )}

            {usesExistingAccount && (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200/90">
                {viaGoogle
                  ? "Google details loaded. Add phone & college, then continue to payment."
                  : "You are signed in. Confirm phone, college and status — if you already registered unpaid, we will take you to payment."}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs font-medium text-white/80">
                Full Name *
              </Label>
              <Input
                id="fullName"
                placeholder="e.g. Alex Johnson"
                {...form.register("fullName")}
                readOnly={usesExistingAccount}
                className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl read-only:opacity-80"
              />
              {form.formState.errors.fullName && (
                <p className="text-xs text-red-400">{form.formState.errors.fullName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-white/80">
                  Email Address *
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="alex@college.edu"
                  {...form.register("email")}
                  readOnly={usesExistingAccount}
                  className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl read-only:opacity-80"
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-red-400">{form.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mobileNumber" className="text-xs font-medium text-white/80">
                  Mobile Number *
                </Label>
                <Input
                  id="mobileNumber"
                  placeholder="10-digit number"
                  inputMode="numeric"
                  maxLength={10}
                  {...form.register("mobileNumber")}
                  className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
                />
                {form.formState.errors.mobileNumber && (
                  <p className="text-xs text-red-400">
                    {form.formState.errors.mobileNumber.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collegeName" className="text-xs font-medium text-white/80">
                College / Institute Name *
              </Label>
              <Input
                id="collegeName"
                placeholder="e.g. Tech Institute"
                {...form.register("collegeName")}
                className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
              />
              {form.formState.errors.collegeName && (
                <p className="text-xs text-red-400">
                  {form.formState.errors.collegeName.message}
                </p>
              )}
            </div>

            {!usesExistingAccount && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs font-medium text-white/80">
                    Password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Min 8 characters"
                      {...form.register("password")}
                      className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.password && (
                    <p className="text-xs text-red-400">{form.formState.errors.password.message}</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-xs font-medium text-white/80">
                    Confirm password *
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      {...form.register("confirmPassword")}
                      className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {form.formState.errors.confirmPassword && (
                    <p className="text-xs text-red-400">
                      {form.formState.errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-white/80">Graduation Year *</Label>
                <Select
                  value={form.watch("graduationYear")}
                  onValueChange={(val) =>
                    form.setValue("graduationYear", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="h-11 bg-black/40 border-white/10 text-white rounded-xl">
                    <SelectValue placeholder="Select Year" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#12141d] border-white/10 text-white">
                    {["2024", "2025", "2026", "2027", "2028", "2029+"].map((yr) => (
                      <SelectItem key={yr} value={yr}>
                        {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-white/80">Current Status *</Label>
                <Select
                  value={form.watch("currentStatus")}
                  onValueChange={(val) =>
                    form.setValue("currentStatus", val, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="h-11 bg-black/40 border-white/10 text-white rounded-xl">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#12141d] border-white/10 text-white">
                    <SelectItem value="Student">Student</SelectItem>
                    <SelectItem value="Working Professional">Working Professional</SelectItem>
                    <SelectItem value="Job Seeker">Job Seeker</SelectItem>
                    <SelectItem value="Educator/Faculty">Educator / Faculty</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                disabled={submitting}
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-semibold shadow-[0_10px_30px_rgba(255,101,69,0.35)] hover:shadow-[0_14px_40px_rgba(255,101,69,0.48)] border border-white/20 transition-all gap-2 cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>
                      {isAuthenticatedLearner ? "Continue to payment" : "Continue to OTP"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </div>

            <p className="text-[11px] text-center text-white/40 pt-1 flex items-center justify-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              {isAuthenticatedLearner
                ? "Signed-in account · Secure ₹" + priceInr + " checkout"
                : viaGoogle
                  ? "Google account · OTP · Secure ₹" + priceInr + " checkout"
                  : "Password for Sign in · OTP · Secure ₹" + priceInr + " checkout"}
            </p>
          </form>
        )}

        {!bootstrapping && step === "otp" && (
          <div className="space-y-5 mt-2">
            <p className="text-sm text-white/65">
              Enter the 6-digit code sent to your phone
              {form.getValues("email") ? " and/or email" : ""}{" "}
              <span className="text-white font-medium">
                +91 {form.getValues("mobileNumber")}
              </span>
              {form.getValues("email") ? (
                <>
                  {" "}
                  · <span className="text-white font-medium">{form.getValues("email")}</span>
                </>
              ) : null}
            </p>
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className="h-12 w-10 border-white/15 bg-black/40 text-white"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              onClick={handleVerifyOtp}
              disabled={submitting || otp.length !== 6}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-semibold gap-2"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Verify & continue"
              )}
            </Button>
            <div className="flex items-center justify-between text-xs text-white/50">
              <button
                type="button"
                className="hover:text-white disabled:opacity-40"
                disabled={submitting}
                onClick={() => setStep("form")}
              >
                Edit details
              </button>
              <button
                type="button"
                className="hover:text-white disabled:opacity-40"
                disabled={submitting || resendIn > 0}
                onClick={handleResendOtp}
              >
                {resendIn > 0 ? `Resend in ${resendIn}s` : "Resend OTP"}
              </button>
            </div>
          </div>
        )}

        {!bootstrapping && step === "payment" && (
          <div className="space-y-5 mt-2">
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-white/60">Webinar pass</span>
                <span className="font-semibold text-white">₹{priceInr}</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-white/55">
                <Wallet className="h-4 w-4 text-[#ff6545] shrink-0 mt-0.5" />
                <span>
                  After payment, ₹{priceInr} wallet credits are created and stay{" "}
                  <strong className="text-white/80">locked</strong> until you meet the
                  minimum attendance on Zoom.
                </span>
              </div>
              <div className="rounded-xl bg-white/5 p-3 text-xs space-y-1.5 border border-white/5">
                <div className="flex items-center gap-2 text-white/80">
                  <Calendar className="h-4 w-4 text-[#ff6545]" />
                  <span>{webinarDate}</span>
                </div>
                <div className="flex items-center gap-2 text-white/80">
                  <Clock className="h-4 w-4 text-[#ff6545]" />
                  <span>Includes live session access after payment</span>
                </div>
              </div>
            </div>
            <Button
              onClick={handlePay}
              disabled={submitting}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-semibold gap-2"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                `Pay ₹${priceInr} & reserve seat`
              )}
            </Button>
            <p className="text-[11px] text-center text-white/40">
              Payment processing is temporarily paused. Your reservation will use the listed
              webinar pass terms.
            </p>
          </div>
        )}

        {!bootstrapping && step === "success" && ticketData && (
          <div className="space-y-5 pt-2">
            <div className="relative rounded-2xl border border-[#ff6545]/30 bg-gradient-to-br from-[#181116] via-[#0d0f17] to-[#07080c] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-[#ff6545]" />
                  <span className="font-mono text-xs tracking-wider text-white/70">
                    PASS #{ticketData.ticketId}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
                  <UserCheck className="h-3 w-3" /> {ticketData.status || "Confirmed"}
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-white/40">Attendee</p>
                <p className="text-lg font-bold text-white">{ticketData.fullName}</p>
                <p className="text-xs text-white/60">
                  {ticketData.email} · {ticketData.collegeName}
                </p>
              </div>

              <div className="rounded-xl bg-black/40 p-3 text-xs space-y-2 border border-white/5">
                <div className="flex items-center gap-2 text-white/80">
                  <Calendar className="h-4 w-4 text-[#ff6545]" />
                  <span>{webinarDate}</span>
                </div>
                <div className="flex items-center gap-2 text-white/80">
                  <Wallet className="h-4 w-4 text-[#ff6545]" />
                  <span>₹{priceInr} credits locked until attendance is marked</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={goToDashboard}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-semibold cursor-pointer gap-2"
              >
                Go to dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                onClick={handleReset}
                className="w-full h-11 rounded-xl text-white/70 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                Close
              </Button>
            </div>
            <p className="text-[11px] text-center text-white/40">
              Redirecting to your dashboard…
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
