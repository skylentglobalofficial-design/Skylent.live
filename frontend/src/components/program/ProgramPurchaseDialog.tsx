import { Link } from "react-router";
import { CheckCircle2, CreditCard, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/AuthProvider";
import { usePurchaseProgram } from "@/hooks/useProgramPurchases";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type PurchasePlan = {
  planName: string;
  price: number;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  program: {
    slug: string;
    title: string;
    startingPrice?: number | null;
  };
  plan?: PurchasePlan | null;
  onPurchased?: () => void;
};

function errorMessage(error: unknown) {
  const requestError = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return requestError.response?.data?.message || requestError.message || "Could not complete the purchase";
}

export default function ProgramPurchaseDialog({
  open,
  onOpenChange,
  program,
  plan,
  onPurchased,
}: Props) {
  const { user } = useAuth();
  const purchase = usePurchaseProgram();
  const amount = plan?.price ?? program.startingPrice;
  const returnPath = `/courses/${program.slug}?purchase=1${
    plan?.planName ? `&plan=${encodeURIComponent(plan.planName)}` : ""
  }`;
  const authQuery = `?redirect=${encodeURIComponent(returnPath)}`;

  const completePurchase = async () => {
    try {
      const result = await purchase.mutateAsync({
        slug: program.slug,
        planName: plan?.planName,
      });
      toast.success(
        result.alreadyPurchased
          ? "This program is already in My Programs"
          : "Program purchased successfully"
      );
      onOpenChange(false);
      onPurchased?.();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>{user ? "Confirm program purchase" : "Register before purchasing"}</DialogTitle>
          <DialogDescription>{program.title}</DialogDescription>
        </DialogHeader>

        {!user ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#ff6545]" />
                Create a learner account first so the purchase can be linked to your dashboard and shown under My Programs.
              </p>
            </div>
            <Button asChild className="w-full bg-[#ff6545] text-white hover:bg-[#ed5638]">
              <Link to={`/register-open${authQuery}`}>Create learner account</Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to={`/login${authQuery}`}>I already have an account</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Learning plan</p>
                  <p className="mt-1 font-medium">{plan?.planName || "Standard access"}</p>
                </div>
                <p className="text-xl font-semibold">
                  {typeof amount === "number" ? (amount === 0 ? "Free" : `₹${amount.toLocaleString("en-IN")}`) : "—"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              The program will be added to My Programs immediately after confirmation.
            </div>

            <Button
              className="w-full gap-2 bg-[#ff6545] text-white hover:bg-[#ed5638]"
              onClick={completePurchase}
              disabled={purchase.isPending || typeof amount !== "number"}
            >
              {purchase.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {purchase.isPending
                ? "Completing purchase..."
                : amount === 0
                  ? "Enroll for free"
                  : `Pay ₹${Number(amount || 0).toLocaleString("en-IN")} & enroll`}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              Program payments are currently using the platform's local checkout mode.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
