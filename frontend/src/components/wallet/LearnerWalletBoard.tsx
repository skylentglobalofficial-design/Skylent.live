import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  CalendarDays,
  CheckCircle2,
  Copy,
  Gift,
  History,
  Linkedin,
  Lock,
  Sparkles,
  Star,
  Unlock,
  Upload,
  Users,
  Wallet,
} from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RewardKey =
  | "RESUME_REVIEW"
  | "EBOOK"
  | "PROMPT_SHEET"
  | "MENTOR_SESSION"
  | "RESUME_BUILDER";

type Reward = {
  key: RewardKey;
  title: string;
  blurb: string;
  credits: number;
  worthLabel: string;
  unlocked: boolean;
  canUnlock?: boolean;
};

type Claim = {
  id: string;
  kind: string;
  proofUrl?: string | null;
  note?: string | null;
  credits: number;
  status: string;
  createdAt: string;
  reviewNote?: string | null;
};

type Slot = {
  id: string;
  startsAt: string;
  durationMinutes: number;
  meetingUrl?: string;
};

type Dashboard = {
  balanceCredits: number;
  lockedCredits: number;
  unlockedCredits: number;
  ledger: Array<{
    id: string;
    type: string;
    amount: number;
    note?: string | null;
    createdAt: string;
  }>;
  referralCode: string;
  referralLink: string;
  rewards: Reward[];
  claims: Claim[];
  resumeReview: {
    id: string;
    fileName: string;
    status: string;
    expertNote?: string | null;
    createdAt: string;
  } | null;
  mentorBooking: { id: string; startsAt: string; meetingUrl: string } | null;
  openSlots: Slot[];
  nextMilestone: Reward & { progress: number; remaining: number };
  progress: {
    webinarAttended: boolean;
    webinarCredits: number;
    creditsEarned: number;
    rewardUnlocked: { key: string; credits: number } | null;
    mentorBooked: { startsAt: string; upcoming: boolean } | null;
  };
};

const REWARD_ART: Record<RewardKey, string> = {
  RESUME_REVIEW: "/wallet/resume-review.jpg",
  EBOOK: "/wallet/ebook.jpg",
  PROMPT_SHEET: "/wallet/prompts.jpg",
  MENTOR_SESSION: "/wallet/mentor.jpg",
  RESUME_BUILDER: "/wallet/resume-builder.jpg",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "With our team",
  APPROVED: "Approved",
  REJECTED: "Not approved",
  IN_REVIEW: "Expert is reviewing",
  COMPLETED: "Review ready",
};

export default function LearnerWalletBoard() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [wallet, setWallet] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [earnKind, setEarnKind] = useState<"LINKEDIN_POST" | "GOOGLE_REVIEW" | "REFERRAL" | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [note, setNote] = useState("");
  const [activeReward, setActiveReward] = useState<RewardKey | null>(null);
  const [changeMentorDate, setChangeMentorDate] = useState(false);
  const [ebook, setEbook] = useState<any>(null);
  const [prompts, setPrompts] = useState<any>(null);

  const load = async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/wallet/me");
      setWallet(data);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Failed to load wallet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const pct = useMemo(() => {
    if (!wallet) return 0;
    const goal = wallet.nextMilestone.credits || 1;
    return Math.min(100, Math.round((wallet.nextMilestone.progress / goal) * 100));
  }, [wallet]);

  const redeemThenOpen = async (reward: Reward) => {
    try {
      setBusy(true);
      if (!reward.unlocked) {
        await api.post("/wallet/redeem", { rewardKey: reward.key });
        toast.success(`${reward.title} unlocked`);
        await load();
      }
      if (reward.key === "RESUME_BUILDER") {
        navigate("/account/wallet/resume");
        return;
      }
      if (reward.key === "EBOOK") {
        const { data } = await api.get("/wallet/ebook");
        setEbook(data);
      }
      if (reward.key === "PROMPT_SHEET") {
        const { data } = await api.get("/wallet/prompts");
        setPrompts(data);
      }
      setActiveReward(reward.key);
      if (reward.key === "MENTOR_SESSION") setChangeMentorDate(false);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not unlock this yet");
    } finally {
      setBusy(false);
    }
  };

  const submitClaim = async () => {
    if (!earnKind) return;
    try {
      setBusy(true);
      await api.post("/wallet/claims", {
        kind: earnKind,
        proofUrl: proofUrl || undefined,
        note: note || undefined,
      });
      toast.success("Sent to our team for review");
      setEarnKind(null);
      setProofUrl("");
      setNote("");
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Could not submit");
    } finally {
      setBusy(false);
    }
  };

  const uploadResume = async (file: File) => {
    try {
      if (file.size > 2.5 * 1024 * 1024) {
        toast.error("Please upload a PDF or Word file under 2.5 MB");
        return;
      }
      setBusy(true);
      const body = new FormData();
      body.append("file", file);
      await api.post("/wallet/resume-review", body);
      toast.success("Resume received. Our experts will review it by hand.");
      await load();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  const bookSlot = async (id: string) => {
    try {
      setBusy(true);
      await api.post(`/wallet/mentor-slots/${id}/book`);
      toast.success("Session booked. We emailed the meeting link.");
      setChangeMentorDate(false);
      await load();
    } catch (error: any) {
      if (error?.response?.status === 409) {
        toast.success("You already have a session booked");
        setChangeMentorDate(false);
        await load();
        return;
      }
      toast.error(error?.response?.data?.message || "Could not book that slot");
    } finally {
      setBusy(false);
    }
  };

  if (loading || !wallet) {
    return (
      <div className="p-8 text-sm text-muted-foreground">Loading wallet…</div>
    );
  }

  const resumeReviewReward = wallet.rewards.find((r) => r.key === "RESUME_REVIEW");

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Skylent Wallet</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Earn credits. Unlock rewards. Grow your career.
          </p>
        </div>
        <Button variant="outline" onClick={() => setHistoryOpen(true)}>
          <History className="mr-2 h-4 w-4" /> Transaction History
        </Button>
      </div>

      <div className="grid gap-4 rounded-2xl border bg-card p-5 lg:grid-cols-[1fr_1.4fr_auto]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Total credits
          </p>
          <p className="mt-1 text-5xl font-bold tabular-nums text-[#ff6545]">
            {wallet.balanceCredits}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Your hard work is adding up!</p>
          {wallet.lockedCredits > 0 && (
            <p className="mt-2 text-xs text-orange-400">
              {wallet.lockedCredits} credits stay locked until the webinar is attended. Only available credits unlock rewards.
            </p>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div
            className="relative grid h-24 w-24 place-items-center rounded-full"
            style={{
              background: `conic-gradient(#ff6545 ${pct}%, rgba(255,101,69,0.15) 0)`,
            }}
          >
            <div className="grid h-16 w-16 place-items-center rounded-full bg-background">
              <Wallet className="h-6 w-6 text-[#ff6545]" />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Next Milestone</p>
            <p className="text-xl font-semibold">{wallet.nextMilestone.title}</p>
            <span className="mt-1 inline-flex rounded-full bg-[#ff6545]/15 px-2 py-0.5 text-[11px] font-semibold text-[#ff6545]">
              {wallet.nextMilestone.worthLabel}
            </span>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#ff6545]/15">
              <div className="h-full rounded-full bg-[#ff6545]" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {wallet.nextMilestone.progress} / {wallet.nextMilestone.credits} credits
            </p>
            {wallet.nextMilestone.remaining > 0 ? (
              <p className="text-xs text-[#ff6545]">
                Just {wallet.nextMilestone.remaining} credits away!
              </p>
            ) : (
              <p className="text-xs text-emerald-500">Ready to unlock</p>
            )}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-xl border px-4 py-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Lock className="h-3.5 w-3.5" /> Locked
            </p>
            <p className="text-2xl font-bold tabular-nums">{wallet.lockedCredits}</p>
          </div>
          <div className="rounded-xl border px-4 py-3">
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Unlock className="h-3.5 w-3.5" /> Available
            </p>
            <p className="text-2xl font-bold tabular-nums">{wallet.unlockedCredits}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { title: "Earn Credits", blurb: "Complete actions to earn more credits", icon: Sparkles, onClick: () => document.getElementById("earn")?.scrollIntoView({ behavior: "smooth" }) },
          { title: "Redeem Rewards", blurb: "Use credits to unlock rewards", icon: Gift, onClick: () => document.getElementById("rewards")?.scrollIntoView({ behavior: "smooth" }) },
          { title: "How It Works", blurb: "Learn how the credit system works", icon: Star, onClick: () => setHowOpen(true) },
          { title: "Transaction History", blurb: "View your credit earning and usage", icon: History, onClick: () => setHistoryOpen(true) },
        ].map((card) => (
          <button
            key={card.title}
            type="button"
            onClick={card.onClick}
            className="flex items-center gap-3 rounded-2xl border bg-card p-4 text-left transition hover:border-[#ff6545]/40"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-[#ff6545]/15">
              <card.icon className="h-5 w-5 text-[#ff6545]" />
            </span>
            <span>
              <p className="font-semibold">{card.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{card.blurb}</p>
            </span>
          </button>
        ))}
      </div>

      <section id="rewards" className="space-y-3">
        <div className="flex items-center gap-2">
          <Gift className="h-5 w-5 text-[#ff6545]" />
          <h2 className="text-xl font-semibold">All Rewards</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {wallet.rewards.map((reward) => (
            <div key={reward.key} className="overflow-hidden rounded-2xl border bg-card">
              <div className="relative h-36">
                <img src={REWARD_ART[reward.key]} alt="" className="h-full w-full object-cover" />
                {reward.key === "RESUME_REVIEW" && (
                  <Badge className="absolute right-2 top-2 bg-[#ff6545]">Popular</Badge>
                )}
              </div>
              <div className="space-y-3 p-4">
                <div>
                  <p className="font-semibold">{reward.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{reward.blurb}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#ff6545]">{reward.credits} credits</p>
                  <Button
                    size="sm"
                    disabled={busy || (!reward.unlocked && !reward.canUnlock)}
                    onClick={() => void redeemThenOpen(reward)}
                    title={
                      !reward.unlocked && !reward.canUnlock
                        ? `Need ${reward.credits} available credits`
                        : undefined
                    }
                  >
                    {reward.unlocked ? "Open" : reward.canUnlock ? "Unlock" : "Need credits"}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section id="earn" className="space-y-3">
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 text-[#ff6545]" />
            <h2 className="text-xl font-semibold">Earn More Credits</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <EarnCard
              icon={CalendarDays}
              title="Attend a Webinar"
              blurb="Register and attend any live webinar"
              credits={99}
              done={wallet.progress.webinarAttended}
              action={
                <Button asChild size="sm" variant="outline">
                  <Link to="/lms/webinars">Go</Link>
                </Button>
              }
            />
            <EarnCard
              icon={Linkedin}
              title="Post on LinkedIn"
              blurb="Share about Skylent. Our team reviews it."
              credits={30}
              action={
                <Button size="sm" variant="outline" onClick={() => setEarnKind("LINKEDIN_POST")}>
                  Submit post
                </Button>
              }
            />
            <EarnCard
              icon={Star}
              title="Google Review"
              blurb="Leave a review. Our team confirms it."
              credits={20}
              action={
                <Button size="sm" variant="outline" onClick={() => setEarnKind("GOOGLE_REVIEW")}>
                  Submit review
                </Button>
              }
            />
            <EarnCard
              icon={Users}
              title="Refer a Friend"
              blurb="Invite a friend to join Skylent"
              credits={100}
              action={
                <Button size="sm" variant="outline" onClick={() => setEarnKind("REFERRAL")}>
                  Get link
                </Button>
              }
            />
          </div>
        </section>

        <section className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Progress</h2>
          </div>
          <ul className="mt-4 space-y-4 text-sm">
            <ProgressRow
              done={wallet.progress.webinarAttended}
              title="Webinar Attended"
              value={`+${wallet.progress.webinarCredits} credits`}
            />
            <ProgressRow
              done={wallet.progress.creditsEarned > 0}
              title="Credits Earned"
              value={`+${wallet.progress.creditsEarned} credits`}
            />
            <ProgressRow
              done={Boolean(wallet.progress.rewardUnlocked)}
              title="Reward Unlocked"
              value={
                wallet.progress.rewardUnlocked
                  ? `-${wallet.progress.rewardUnlocked.credits} credits`
                  : "—"
              }
            />
            <ProgressRow
              done={Boolean(wallet.progress.mentorBooked)}
              title="Mentor Session Booked"
              value={wallet.progress.mentorBooked?.upcoming ? "Upcoming" : "—"}
            />
          </ul>
        </section>
      </div>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Transaction history</DialogTitle>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-2 overflow-auto">
            {(wallet.ledger || []).length === 0 && (
              <p className="text-sm text-muted-foreground">No activity yet.</p>
            )}
            {wallet.ledger.map((row) => (
              <div key={row.id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
                <div>
                  <p className="font-medium capitalize">{row.type.replace(/_/g, " ").toLowerCase()}</p>
                  <p className="text-xs text-muted-foreground">{row.note}</p>
                </div>
                <p className="font-semibold tabular-nums">{row.amount}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={howOpen} onOpenChange={setHowOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>How credits work</DialogTitle>
            <DialogDescription>
              Attend a webinar to earn 99 credits. Extra credits come after our team checks your LinkedIn post or Google review. Refer a friend for 100. Then unlock resume review, the ebook, prompts, a mentor call, or the resume builder.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(earnKind)} onOpenChange={(open) => !open && setEarnKind(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {earnKind === "LINKEDIN_POST"
                ? "Submit LinkedIn post"
                : earnKind === "GOOGLE_REVIEW"
                  ? "Submit Google review"
                  : "Refer a friend"}
            </DialogTitle>
            <DialogDescription>
              {earnKind === "REFERRAL"
                ? "Share this link. When a friend joins, our team confirms and you get 100 credits."
                : "Paste the public link. Our team checks it by hand, then adds the credits."}
            </DialogDescription>
          </DialogHeader>
          {earnKind === "REFERRAL" ? (
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input readOnly value={wallet.referralLink} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void navigator.clipboard.writeText(wallet.referralLink);
                    toast.success("Copied");
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <Input
                placeholder="Friend's email (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <Input
                placeholder="https://"
                value={proofUrl}
                onChange={(e) => setProofUrl(e.target.value)}
              />
              <Textarea
                placeholder="Anything our team should know"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
          )}
          <DialogFooter>
            <Button disabled={busy} onClick={() => void submitClaim()}>
              Send for review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={activeReward === "RESUME_REVIEW"} onOpenChange={(open) => !open && setActiveReward(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>1:1 Resume Review</DialogTitle>
            <DialogDescription>
              This is a human review, not AI. Upload your resume. Our expert team reads it and comes back to you.
            </DialogDescription>
          </DialogHeader>
          {wallet.resumeReview ? (
            <div className="rounded-xl border bg-muted/30 p-4 text-sm">
              <p className="font-medium">{wallet.resumeReview.fileName}</p>
              <p className="mt-1 text-muted-foreground">
                {STATUS_LABEL[wallet.resumeReview.status] || wallet.resumeReview.status}
              </p>
              {wallet.resumeReview.status === "PENDING" && (
                <p className="mt-2">
                  We are verifying this resume manually with our expert team. You will see an update here, and we will email you when it is ready.
                </p>
              )}
              {wallet.resumeReview.expertNote && (
                <p className="mt-3 whitespace-pre-wrap">{wallet.resumeReview.expertNote}</p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void uploadResume(file);
                }}
              />
              <Button disabled={busy} onClick={() => fileRef.current?.click()}>
                <Upload className="mr-2 h-4 w-4" /> Upload resume
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={activeReward === "EBOOK"} onOpenChange={(open) => !open && setActiveReward(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{ebook?.title || "Digital Marketing eBook"}</DialogTitle>
            <DialogDescription>{ebook?.subtitle}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-4 overflow-auto text-sm">
            {(ebook?.chapters || []).map((chapter: { heading: string; body: string }) => (
              <section key={chapter.heading}>
                <h3 className="font-semibold">{chapter.heading}</h3>
                <p className="mt-1 text-muted-foreground">{chapter.body}</p>
              </section>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={activeReward === "PROMPT_SHEET"} onOpenChange={(open) => !open && setActiveReward(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{prompts?.title || "AI Prompt Cheatsheet"}</DialogTitle>
            <DialogDescription>{prompts?.subtitle}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] space-y-4 overflow-auto text-sm">
            {(prompts?.groups || []).map((group: { heading: string; prompts: string[] }) => (
              <section key={group.heading}>
                <h3 className="font-semibold">{group.heading}</h3>
                <ul className="mt-2 space-y-2">
                  {group.prompts.map((prompt) => (
                    <li key={prompt} className="rounded-lg border bg-muted/30 p-3 whitespace-pre-wrap">
                      {prompt}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={activeReward === "MENTOR_SESSION"} onOpenChange={(open) => !open && setActiveReward(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>30 min Mentor Session</DialogTitle>
            <DialogDescription>
              Pick one of our scheduled dates. We email the meeting link to you.
            </DialogDescription>
          </DialogHeader>
          {wallet.mentorBooking && !changeMentorDate ? (
            <div className="space-y-3 rounded-xl border p-4 text-sm">
              <p className="font-medium text-emerald-500">This session is booked</p>
              <p className="font-medium">
                {new Date(wallet.mentorBooking.startsAt).toLocaleString("en-IN", {
                  dateStyle: "full",
                  timeStyle: "short",
                })}{" "}
                IST
              </p>
              {wallet.mentorBooking.meetingUrl ? (
                <a className="text-[#ff6545] underline" href={wallet.mentorBooking.meetingUrl} target="_blank" rel="noreferrer">
                  Open meeting link
                </a>
              ) : null}
              <p className="text-xs text-muted-foreground">
                We also send this link to your email. Join 2–3 minutes early.
              </p>
              <Button variant="outline" size="sm" onClick={() => setChangeMentorDate(true)}>
                Change date
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {wallet.mentorBooking && (
                <p className="text-xs text-muted-foreground">Pick a new date. Your current booking will move.</p>
              )}
              {(wallet.openSlots || []).length === 0 && (
                <p className="text-sm text-muted-foreground">No open dates yet. Check back soon.</p>
              )}
              {wallet.openSlots.map((slot) => (
                <div key={slot.id} className="flex items-center justify-between rounded-xl border px-3 py-2 text-sm">
                  <span>
                    {new Date(slot.startsAt).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                  <Button size="sm" disabled={busy} onClick={() => void bookSlot(slot.id)}>
                    Book
                  </Button>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {wallet.claims.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Latest earn request: {STATUS_LABEL[wallet.claims[0].status] || wallet.claims[0].status}
        </p>
      )}
      {resumeReviewReward?.unlocked && !wallet.resumeReview && (
        <p className="text-xs text-muted-foreground">Resume review is unlocked — open it to upload your file.</p>
      )}
    </div>
  );
}

function EarnCard({
  icon: Icon,
  title,
  blurb,
  credits,
  done,
  action,
}: {
  icon: typeof CalendarDays;
  title: string;
  blurb: string;
  credits: number;
  done?: boolean;
  action: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white p-4 text-neutral-900 shadow-sm dark:border-white/10">
      <div>
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-[#ff6545]" />
          <p className="font-semibold">{title}</p>
          {done && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
        </div>
        <p className="mt-1 text-xs text-neutral-500">{blurb}</p>
        <p className="mt-2 text-sm font-medium text-[#ff6545]">+{credits} credits</p>
      </div>
      {action}
    </div>
  );
}

function ProgressRow({
  done,
  title,
  value,
}: {
  done: boolean;
  title: string;
  value: string;
}) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2">
        {done ? (
          <CheckCircle2 className="h-4 w-4 text-[#ff6545]" />
        ) : (
          <span className="h-4 w-4 rounded-full border" />
        )}
        {title}
      </span>
      <span className="text-muted-foreground">{value}</span>
    </li>
  );
}


