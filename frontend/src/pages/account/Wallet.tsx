import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Wallet, Lock, Unlock, Video } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type WalletData = {
  balanceCredits?: number;
  lockedCredits?: number;
  unlockedCredits?: number;
  ledger?: Array<{
    id: string;
    type: string;
    amount: number;
    note?: string | null;
    createdAt: string;
  }>;
};

export default function SkylentWalletPage() {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/wallet/me");
        setWallet(data || {});
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Failed to load wallet");
        setWallet({ balanceCredits: 0, lockedCredits: 0, unlockedCredits: 0 });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const total = wallet?.balanceCredits ?? 0;
  const locked = wallet?.lockedCredits ?? 0;
  const available = wallet?.unlockedCredits ?? 0;
  const isEmpty = !loading && total === 0 && locked === 0 && available === 0;

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Skylent Wallet
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Credits earned from webinar payments and attendance
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Wallet className="h-5 w-5 text-[#ff8068]" />
            Wallet Balance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading wallet…</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-border/60 bg-muted/20 p-5 text-center">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Total Credits
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums">
                  ₹{total.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-5 text-center">
                <p className="flex items-center justify-center gap-1.5 text-xs font-medium uppercase tracking-wide text-orange-400">
                  <Lock className="h-3.5 w-3.5" /> Locked
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-orange-400">
                  ₹{locked.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Attend webinar to unlock
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                <p className="flex items-center justify-center gap-1.5 text-xs font-medium uppercase tracking-wide text-emerald-400">
                  <Unlock className="h-3.5 w-3.5" /> Available
                </p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-emerald-400">
                  ₹{available.toLocaleString("en-IN")}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Redeemable on programs
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Video className="h-5 w-5 text-[#ff8068]" />
            How credits work
          </CardTitle>
          <CardDescription>Earn credits by attending webinars</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ol className="space-y-4">
            {[
              "Register for a webinar and complete payment",
              "Fee is credited to your wallet as locked credits",
              "Attend the webinar for the required duration",
              "Credits unlock and become available",
            ].map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#ff6545] text-xs font-bold text-white">
                  {i + 1}
                </span>
                <p className="pt-1 text-sm text-foreground/90">{step}</p>
              </li>
            ))}
          </ol>
          {isEmpty && (
            <div className="rounded-xl border border-border/60 bg-muted/15 px-4 py-3 text-sm text-muted-foreground">
              Your wallet is empty. Join a webinar to earn credits.
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button asChild className="bg-[#ff6545] hover:bg-[#ed5638]">
              <Link to="/webinars">Browse webinars</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/lms/webinars">My webinars</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/account/purchases">Purchase history</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {wallet?.ledger && wallet.ledger.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {wallet.ledger.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2.5 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium capitalize">
                    {entry.type.replace(/_/g, " ").toLowerCase()}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {entry.note || new Date(entry.createdAt).toLocaleString()}
                  </p>
                </div>
                <p className="shrink-0 font-semibold tabular-nums">
                  ₹{entry.amount}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
