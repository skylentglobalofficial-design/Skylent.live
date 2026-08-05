import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  History,
  Radio,
  UserRound,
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
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

type MyRegistration = {
  id: string;
  status: string;
  registrationCode?: string;
  fullName: string;
  email: string;
  mobile: string;
  collegeName: string;
  graduationYear: string;
  currentStatus: string;
  webinar?: DBWebinar & { zoomJoinUrl?: string | null };
};

type WebinarPhase = "live" | "upcoming" | "past";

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

function WebinarCard({
  webinar,
  registration,
  onRegister,
}: {
  webinar: DBWebinar & { zoomJoinUrl?: string | null };
  registration?: MyRegistration;
  onRegister: (webinar: DBWebinar) => void;
}) {
  const phase = getWebinarPhase(webinar);
  const description = webinar.description || webinar.subtitle;

  return (
    <article className="flex flex-col rounded-lg border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-semibold leading-snug text-foreground">
            {webinar.title}
          </h3>
          {webinar.speakerName && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <UserRound className="h-3.5 w-3.5" />
              {webinar.speakerName}
              {webinar.speakerTitle ? `, ${webinar.speakerTitle}` : ""}
            </p>
          )}
        </div>
        <Badge
          variant={phase === "past" ? "outline" : phase === "live" ? "destructive" : "secondary"}
          className="shrink-0 capitalize"
        >
          {phase === "live" ? "Live now" : phase}
        </Badge>
      </div>

      {description && (
        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      )}

      <div className="mt-4 space-y-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <CalendarDays className="h-3.5 w-3.5 text-[#ff6545]" />
          {formatWebinarDate(webinar.startsAt)}
        </p>
        <p className="flex items-center gap-2">
          <Clock className="h-3.5 w-3.5 text-[#ff6545]" />
          {webinar.durationMinutes} minutes
          <span className="ml-auto font-medium text-foreground">
            {typeof webinar.priceInr !== "number"
              ? "Price unavailable"
              : webinar.priceInr === 0
                ? "Free"
                : `₹${webinar.priceInr}`}
          </span>
        </p>
      </div>

      <div className="flex items-center gap-2 pt-4">
        {registration ? (
          <Badge variant="outline" className="h-9 px-3 capitalize">
            {registration.status.replace(/_/g, " ").toLowerCase()}
          </Badge>
        ) : phase === "past" ? (
          <span className="text-xs text-muted-foreground">Registration closed</span>
        ) : (
          <Button size="sm" onClick={() => onRegister(webinar)}>
            Register
          </Button>
        )}

        {registration && webinar.zoomJoinUrl && phase !== "past" && (
          <Button asChild size="sm" className="ml-auto">
            <a href={webinar.zoomJoinUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Join
            </a>
          </Button>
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
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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

  const registeredWebinars = registrations
    .map((registration) => registration.webinar)
    .filter((webinar): webinar is NonNullable<MyRegistration["webinar"]> => Boolean(webinar));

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
          Track your registrations and browse every upcoming and past Skylent session.
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Video className="h-5 w-5 text-[#ff6545]" />
            My Registered Webinars
          </CardTitle>
          <CardDescription>
            Your reserved sessions, access links, and registration status.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {registrationsLoading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Loading...</p>
          ) : (
            <WebinarGrid
              webinars={registeredWebinars}
              registrationsByWebinar={registrationsByWebinar}
              emptyText="You have not registered for a webinar yet. Browse the available sessions below."
              onRegister={openRegistration}
            />
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Radio className="h-5 w-5 text-[#ff6545]" />
            All Webinars
          </CardTitle>
          <CardDescription>
            Upcoming, live, and completed webinars managed by Skylent.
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
