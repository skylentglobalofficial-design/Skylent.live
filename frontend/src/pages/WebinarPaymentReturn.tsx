import { useEffect, useState } from "react";
import { useSearchParams, Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/AuthProvider";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

/**
 * Instamojo redirects here after payment:
 * /webinars/payment/return?registrationId=...&payment_id=...&payment_status=...&payment_request_id=...
 */
export default function WebinarPaymentReturn() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { applySession } = useAuth();
  const [state, setState] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("Confirming your payment…");
  const [passCode, setPassCode] = useState<string | null>(null);

  useEffect(() => {
    const registrationId = params.get("registrationId");
    const payment_request_id =
      params.get("payment_request_id") || params.get("payment_request");
    const payment_id = params.get("payment_id") || undefined;
    const payment_status =
      params.get("payment_status") || params.get("status") || undefined;

    if (!registrationId) {
      setState("error");
      setMessage("Missing registration. Return to the webinar page and try again.");
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.post("/webinars/payments/instamojo-verify", {
          registrationId,
          payment_request_id: payment_request_id || undefined,
          payment_id,
          payment_status,
        });

        if (cancelled) return;

        if (data?.token && data?.user) {
          await applySession(data.token, data.user);
        }

        setPassCode(data?.registrationCode || null);
        setState("success");
        setMessage("Payment successful! Opening your unlocked webinars…");
        toast.success("Payment successful — webinar unlocked");

        window.setTimeout(() => {
          // Webinar purchase flow only (not programs)
          if (!cancelled) navigate("/lms/webinars", { replace: true });
        }, 1500);
      } catch (error: any) {
        if (cancelled) return;
        setState("error");
        setMessage(
          error?.response?.data?.message ||
            error?.message ||
            "Could not confirm payment. If money was deducted, contact support with your payment id."
        );
        toast.error("Payment confirmation failed");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params, applySession, navigate]);

  return (
    <div className="min-h-screen bg-[#050609] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-24">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center space-y-4">
          {state === "loading" && (
            <Loader2 className="h-10 w-10 animate-spin mx-auto text-[#ff6545]" />
          )}
          {state === "success" && (
            <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-400" />
          )}
          {state === "error" && (
            <XCircle className="h-10 w-10 mx-auto text-red-400" />
          )}
          <h1 className="text-xl font-semibold">
            {state === "loading"
              ? "Processing payment"
              : state === "success"
                ? "You're registered"
                : "Payment issue"}
          </h1>
          <p className="text-sm text-white/60">{message}</p>
          {passCode && (
            <p className="font-mono text-xs text-white/50">Pass #{passCode}</p>
          )}
          {state === "error" && (
            <div className="flex flex-col gap-2 pt-2">
              <Button asChild className="bg-[#ff6545] hover:bg-[#ed5638]">
                <Link to="/webinars">Back to webinar</Link>
              </Button>
              <Button asChild variant="outline" className="border-white/15">
                <Link to="/login">Sign in</Link>
              </Button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
