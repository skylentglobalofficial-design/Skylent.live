import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { Video, ExternalLink, CalendarDays } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type MyRegistration = {
  id: string;
  status: string;
  registrationCode?: string;
  webinar?: {
    id: string;
    slug: string;
    title: string;
    subtitle?: string | null;
    startsAt: string;
    durationMinutes?: number;
    status?: string;
    zoomJoinUrl?: string | null;
  };
};

export default function MyWebinars() {
  const [items, setItems] = useState<MyRegistration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const { data } = await api.get("/webinars/me");
        setItems(Array.isArray(data) ? data : []);
      } catch (error: any) {
        toast.error(
          error.response?.data?.message || "Failed to load webinars"
        );
        setItems([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          My Webinars
        </h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Webinars you&apos;ve registered for — recordings available for 30 days
          after the event
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-foreground">
            <Video className="h-5 w-5 text-[#ff8068]" />
            Registered Webinars
          </CardTitle>
          <CardDescription>
            Click on a webinar card to access the recording (available post-event
            for 30 days)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Loading…
            </p>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/70 px-4 py-12 text-center">
              <p className="text-sm text-muted-foreground">
                No webinar registrations found. Register for upcoming webinars
                from the Skylent website.
              </p>
              <Button asChild className="mt-4" variant="outline">
                <Link to="/webinars">Browse webinars</Link>
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((reg) => {
                const w = reg.webinar;
                const date = w?.startsAt
                  ? new Date(w.startsAt).toLocaleString(undefined, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—";
                return (
                  <article
                    key={reg.id}
                    className="flex flex-col rounded-2xl border border-border/70 bg-card/60 p-4"
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <h3 className="font-semibold leading-snug">
                        {w?.title || "Webinar"}
                      </h3>
                      <Badge variant="outline" className="shrink-0 capitalize">
                        {reg.status.replace(/_/g, " ").toLowerCase()}
                      </Badge>
                    </div>
                    {w?.subtitle && (
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {w.subtitle}
                      </p>
                    )}
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {date}
                    </p>
                    <div className="mt-auto flex gap-2 pt-4">
                      {w?.zoomJoinUrl ? (
                        <Button asChild size="sm" className="flex-1">
                          <a
                            href={w.zoomJoinUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                            Join / open link
                          </a>
                        </Button>
                      ) : (
                        <Button asChild size="sm" variant="outline" className="flex-1">
                          <Link to="/webinars">View details</Link>
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
