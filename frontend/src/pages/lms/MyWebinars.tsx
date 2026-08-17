import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Clock,
  Copy,
  ExternalLink,
  Hash,
  History,
  KeyRound,
  Lock,
  Radio,
  Video,
} from "lucide-react";
import { api } from "@/lib/api";
import { usePublicWebinars, type DBWebinar } from "@/hooks/useWebinars";
import { useAuth } from "@/hooks/AuthProvider";
import WebinarRegistrationModal, {
  type RegistrationFormValues,
} from "@/components/webinar/WebinarRegistrationModal";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type MyRegistration = {
  id: string;
  status: string;
  accessUnlocked?: boolean;
  registrationCode?: string;
  fullName: string;
  email: string;
  mobile: string;
  collegeName: string;
  graduationYear: string;
  currentStatus: string;
  webinar?: DBWebinar & {
    zoomJoinUrl?: string | null;
    zoomMeetingId?: string | null;
    zoomPasscode?: string | null;
  };
};

type WebinarPhase = "live" | "upcoming" | "past";

/** Paid webinar access — join only after payment success */
const PAID_STATUSES = new Set(["PAID", "ATTENDED", "CREDITS_UNLOCKED"]);

function isWebinarUnlocked(registration?: MyRegistration | null) {
  if (!registration) return false;
  if (registration.accessUnlocked === true) return true;
  return PAID_STATUSES.has(String(registration.status || "").toUpperCase());
}

function getWebinarPhase(webinar: DBWebinar): WebinarPhase {
  if (webinar.status === "LIVE") return "live";
  const endTime =
    new Date(webinar.startsAt).getTime() + webinar.durationMinutes * 60_000;
  if (webinar.status === "COMPLETED" || endTime < Date.now()) return "past";
  return "upcoming";
}

function formatWebinarDate(startsAt: string) {
  return new Date(startsAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function phaseLabel(phase: WebinarPhase) {
  if (phase === "live") return "Live now";
  if (phase === "past") return "Ended";
  return "Upcoming";
}

function WebinarCard({
  webinar,
  registration,
  onRegister,
}: {
  webinar: DBWebinar & {
    zoomJoinUrl?: string | null;
    zoomMeetingId?: string | null;
    zoomPasscode?: string | null;
  };
  registration?: MyRegistration;
  onRegister: (webinar: DBWebinar) => void;
}) {
  const phase = getWebinarPhase(webinar);
  const description = webinar.subtitle || webinar.description;
  const unlocked = isWebinarUnlocked(registration);
  const pendingPayment =
    registration &&
    !unlocked &&
    String(registration.status).toUpperCase() === "PENDING_PAYMENT";
  const joinUrl = registration?.webinar?.zoomJoinUrl ?? webinar.zoomJoinUrl;
  const meetingId = registration?.webinar?.zoomMeetingId ?? webinar.zoomMeetingId;
  const passcode = registration?.webinar?.zoomPasscode ?? webinar.zoomPasscode;
  const hasMeetingCredentials = Boolean(meetingId || passcode);

  const copyCredential = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  };
  const priceLabel =
    typeof webinar.priceInr !== "number"
      ? "—"
      : webinar.priceInr === 0
        ? "Free"
        : `₹${webinar.priceInr.toLocaleString("en-IN")}`;

  // One status chip only — avoid Unlocked + Paid + Status: paid clutter
  const accessChip = unlocked
    ? { label: "Paid", className: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-400" }
    : pendingPayment
      ? { label: "Payment due", className: "bg-amber-500/12 text-amber-800 ring-amber-500/25 dark:text-amber-400" }
      : registration
        ? { label: "Locked", className: "bg-muted text-muted-foreground ring-border" }
        : { label: "Locked", className: "bg-muted text-muted-foreground ring-border" };

  return (
    <article
      className={cn(
        "group flex h-full flex-col rounded-2xl border bg-card shadow-sm transition hover:shadow-md",
        unlocked ? "border-emerald-500/20" : "border-border"
      )}
    >
      {/* Top: title + single chips row */}
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset",
                  phase === "live"
                    ? "bg-red-500/12 text-red-600 ring-red-500/25"
                    : phase === "past"
                      ? "bg-muted text-muted-foreground ring-border"
                      : "bg-[#ff6545]/10 text-[#ff6545] ring-[#ff6545]/20"
                )}
              >
                {phaseLabel(phase)}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                  accessChip.className
                )}
              >
                {unlocked ? null : <Lock className="h-3 w-3" />}
                {accessChip.label}
              </span>
            </div>
            <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground line-clamp-2">
              {webinar.title}
            </h3>
            {webinar.speakerName ? (
              <p className="mt-1.5 truncate text-sm text-muted-foreground">
                {webinar.speakerName}
                {webinar.speakerTitle ? (
                  <span className="text-muted-foreground/70"> · {webinar.speakerTitle}</span>
                ) : null}
              </p>
            ) : null}
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ff6545]/10 text-[#ff6545]">
            <Video className="h-5 w-5" />
          </div>
        </div>

        {description ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}

        {/* Meta — single clean row */}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/70 pt-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-3.5 w-3.5 text-[#ff6545]" />
            {formatWebinarDate(webinar.startsAt)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#ff6545]" />
            {webinar.durationMinutes} min
          </span>
          <span className="ml-auto font-semibold tabular-nums text-foreground">{priceLabel}</span>
        </div>
      </div>

      {/* Footer CTA — one primary action */}
      <div className="space-y-3 border-t border-border/70 bg-muted/20 px-5 py-3.5">
        {!registration && phase === "past" && (
          <p className="text-center text-sm text-muted-foreground">Registration closed</p>
        )}

        {!registration && phase !== "past" && (
          <Button
            className="h-10 w-full gap-2 rounded-xl bg-[#ff6545] text-white hover:bg-[#ed5638]"
            onClick={() => onRegister(webinar)}
          >
            <Lock className="h-4 w-4" />
            {webinar.priceInr === 0 ? "Register free" : `Unlock · ${priceLabel}`}
          </Button>
        )}

        {pendingPayment && (
          <Button
            className="h-10 w-full gap-2 rounded-xl bg-[#ff6545] text-white hover:bg-[#ed5638]"
            onClick={() => onRegister(webinar)}
          >
            <Lock className="h-4 w-4" />
            Complete payment
          </Button>
        )}

        {registration && !unlocked && !pendingPayment && phase !== "past" && (
          <Button
            variant="outline"
            className="h-10 w-full gap-2 rounded-xl"
            onClick={() => onRegister(webinar)}
          >
            <Lock className="h-4 w-4" />
            Unlock with payment
          </Button>
        )}

        {unlocked && hasMeetingCredentials && phase !== "past" && (
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              Meeting access
            </p>
            <div className="space-y-1.5">
              {meetingId ? (
                <div className="flex items-center gap-2 text-sm">
                  <Hash className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-muted-foreground">Meeting ID</span>
                  <code className="ml-auto select-all font-mono text-xs font-semibold text-foreground">
                    {meetingId}
                  </code>
                  <button
                    type="button"
                    className="rounded-md p-1 text-muted-foreground transition hover:bg-background hover:text-foreground"
                    onClick={() => void copyCredential("Meeting ID", meetingId)}
                    aria-label="Copy meeting ID"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
              {passcode ? (
                <div className="flex items-center gap-2 text-sm">
                  <KeyRound className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="text-muted-foreground">Passcode</span>
                  <code className="ml-auto select-all font-mono text-xs font-semibold text-foreground">
                    {passcode}
                  </code>
                  <button
                    type="button"
                    className="rounded-md p-1 text-muted-foreground transition hover:bg-background hover:text-foreground"
                    onClick={() => void copyCredential("Passcode", passcode)}
                    aria-label="Copy webinar passcode"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {unlocked && joinUrl && phase !== "past" && (
          <Button
            asChild
            className="h-10 w-full gap-2 rounded-xl bg-[#ff6545] text-white hover:bg-[#ed5638]"
          >
            <a href={joinUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" />
              Join webinar
            </a>
          </Button>
        )}

        {unlocked && !joinUrl && phase !== "past" && (
          <p className="text-center text-sm text-muted-foreground">
            Join link appears when the host goes live
          </p>
        )}

        {unlocked && phase === "past" && (
          <p className="text-center text-sm text-muted-foreground">Session ended · access recorded</p>
        )}
      </div>
    </article>
  );
}

function WebinarGrid({
  webinars,
  registrationsByWebinar,
  emptyText,
  onRegister,
}: {
  webinars: DBWebinar[];
  registrationsByWebinar: Map<string, MyRegistration>;
  emptyText: string;
  onRegister: (webinar: DBWebinar) => void;
}) {
  if (webinars.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-4 py-12 text-center text-sm text-muted-foreground">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {webinars.map((webinar) => (
        <WebinarCard
          key={webinar.id}
          webinar={webinar}
          registration={registrationsByWebinar.get(webinar.id)}
          onRegister={onRegister}
        />
      ))}
    </div>
  );
}

export default function MyWebinars() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState<MyRegistration[]>([]);
  const [registrationsLoading, setRegistrationsLoading] = useState(true);
  const [selectedWebinar, setSelectedWebinar] = useState<DBWebinar | null>(null);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const { data: webinars = [], isLoading: webinarsLoading } = usePublicWebinars();

  const loadRegistrations = useCallback(async () => {
    try {
      setRegistrationsLoading(true);
      const { data } = await api.get("/webinars/me");
      setRegistrations(Array.isArray(data) ? data : []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to load your webinars");
      setRegistrations([]);
    } finally {
      setRegistrationsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRegistrations();
  }, [loadRegistrations]);

  const registrationPrefill = useMemo<Partial<RegistrationFormValues>>(() => {
    const latest = registrations[0];
    return {
      fullName: latest?.fullName || user?.name || "",
      email: latest?.email || user?.email || "",
      mobileNumber: latest?.mobile || user?.phone || "",
      collegeName: latest?.collegeName || user?.organization?.name || "",
      graduationYear: latest?.graduationYear || "2026",
      currentStatus: latest?.currentStatus || "Student",
    };
  }, [registrations, user]);

  const openRegistration = useCallback((webinar: DBWebinar) => {
    setSelectedWebinar(webinar);
    setRegisterModalOpen(true);
  }, []);

  const handleRegistrationModal = useCallback(
    (open: boolean) => {
      setRegisterModalOpen(open);
      if (!open) void loadRegistrations();
    },
    [loadRegistrations]
  );

  const registrationsByWebinar = useMemo(
    () =>
      new Map(
        registrations
          .filter((registration) => registration.webinar?.id)
          .map((registration) => [registration.webinar!.id, registration])
      ),
    [registrations]
  );

  // Only paid/unlocked webinars in "My Registered"
  const paidRegistrations = registrations.filter((r) => isWebinarUnlocked(r));
  const unlockedWebinars = paidRegistrations
    .map((registration) => registration.webinar)
    .filter((webinar): webinar is NonNullable<MyRegistration["webinar"]> => Boolean(webinar));

  const pendingRegistrations = registrations.filter((r) => !isWebinarUnlocked(r));

  const sortedWebinars = useMemo(
    () =>
      [...webinars].sort(
        (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()
      ),
    [webinars]
  );
  const upcomingWebinars = sortedWebinars.filter(
    (webinar) => getWebinarPhase(webinar) !== "past"
  );
  const pastWebinars = sortedWebinars
    .filter((webinar) => getWebinarPhase(webinar) === "past")
    .reverse();

  return (
    <div className="space-y-8 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Webinars</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Your paid seats first. Webinar payment never unlocks programs — buy programs separately under
          My Programs.
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Video className="h-5 w-5 text-[#ff6545]" />
            My unlocked webinars
          </CardTitle>
          <CardDescription>
            Sessions you have paid for. Join link appears only after successful payment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {registrationsLoading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>
          ) : (
            <WebinarGrid
              webinars={unlockedWebinars}
              registrationsByWebinar={registrationsByWebinar}
              emptyText="No paid webinars yet. Register and pay for a session below to unlock access."
              onRegister={openRegistration}
            />
          )}
        </CardContent>
      </Card>

      {pendingRegistrations.length > 0 && (
        <Card className="border-amber-500/25 bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-foreground">
              <Lock className="h-5 w-5 text-amber-600" />
              Pending payment
            </CardTitle>
            <CardDescription>
              You started registration but have not paid yet — these webinars stay locked.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WebinarGrid
              webinars={pendingRegistrations
                .map((r) => r.webinar)
                .filter((w): w is NonNullable<MyRegistration["webinar"]> => Boolean(w))}
              registrationsByWebinar={registrationsByWebinar}
              emptyText=""
              onRegister={openRegistration}
            />
          </CardContent>
        </Card>
      )}

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Radio className="h-5 w-5 text-[#ff6545]" />
            Browse webinars
          </CardTitle>
          <CardDescription>
            Upcoming and past sessions. Locked until you pay the registration fee.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {webinarsLoading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>
          ) : (
            <Tabs defaultValue="all">
              <TabsList className="mb-4">
                <TabsTrigger value="all">All ({sortedWebinars.length})</TabsTrigger>
                <TabsTrigger value="upcoming">
                  Upcoming ({upcomingWebinars.length})
                </TabsTrigger>
                <TabsTrigger value="past">
                  <History className="mr-1.5 h-3.5 w-3.5" />
                  Past ({pastWebinars.length})
                </TabsTrigger>
              </TabsList>
              <TabsContent value="all">
                <WebinarGrid
                  webinars={sortedWebinars}
                  registrationsByWebinar={registrationsByWebinar}
                  emptyText="No published webinars are available."
                  onRegister={openRegistration}
                />
              </TabsContent>
              <TabsContent value="upcoming">
                <WebinarGrid
                  webinars={upcomingWebinars}
                  registrationsByWebinar={registrationsByWebinar}
                  emptyText="No upcoming webinars are scheduled."
                  onRegister={openRegistration}
                />
              </TabsContent>
              <TabsContent value="past">
                <WebinarGrid
                  webinars={pastWebinars}
                  registrationsByWebinar={registrationsByWebinar}
                  emptyText="No past webinars are available."
                  onRegister={openRegistration}
                />
              </TabsContent>
            </Tabs>
          )}
        </CardContent>
      </Card>

      {selectedWebinar && (
        <WebinarRegistrationModal
          open={registerModalOpen}
          onOpenChange={handleRegistrationModal}
          webinarSlug={selectedWebinar.slug}
          webinarTitle={selectedWebinar.title}
          webinarDate={formatWebinarDate(selectedWebinar.startsAt)}
          priceInr={selectedWebinar.priceInr}
          initialValues={registrationPrefill}
        />
      )}
    </div>
  );
}
