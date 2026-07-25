import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock3, Presentation, Search } from "lucide-react";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import AuroraBackdrop from "@/components/AuroraBackdrop";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router";

type PublicEvent = {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_type: string;
  course_id: string | null;
  courses: { title: string; slug: string } | null;
};

const MOCK_EVENTS: PublicEvent[] = [
  {
    id: "w1",
    title: "Building Microservices with Express & Prisma",
    description: "Hands-on masterclass on scalable API design, JWT auth and PostgreSQL database schema migrations.",
    event_date: "2026-08-05T14:00:00.000Z",
    event_type: "workshop",
    course_id: "c1",
    courses: { title: "Full Stack Web Development", slug: "full-stack-web-development" },
  },
  {
    id: "w2",
    title: "Docker & Kubernetes Deployment Bootcamp",
    description: "Learn how to containerize web applications and orchestrate deployment pipelines.",
    event_date: "2026-08-12T16:00:00.000Z",
    event_type: "bootcamp",
    course_id: "c2",
    courses: { title: "Cloud & DevOps Engineering", slug: "cloud-devops-engineering" },
  },
  {
    id: "w3",
    title: "System Design Essentials for Web Engineers",
    description: "Interactive session covering caching, load balancing, message queues and database scaling.",
    event_date: "2026-08-20T15:00:00.000Z",
    event_type: "webinar",
    course_id: null,
    courses: null,
  },
];

export default function Workshops() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const events = useQuery({
    queryKey: ["public-learning-events"],
    queryFn: async () => MOCK_EVENTS,
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (events.data ?? []).filter((event) => {
      const matchesType = type === "all" || event.event_type === type;
      const matchesSearch =
        !query ||
        event.title.toLowerCase().includes(query) ||
        (event.description ?? "").toLowerCase().includes(query) ||
        (event.courses?.title ?? "").toLowerCase().includes(query);
      return matchesType && matchesSearch;
    });
  }, [events.data, search, type]);

  const types = Array.from(new Set((events.data ?? []).map((event) => event.event_type).filter(Boolean)));
  const siteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, "");
  const eventJsonLd = filtered.slice(0, 20).map((event) => ({
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.description || undefined,
    startDate: event.event_date,
    eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
    eventStatus: "https://schema.org/EventScheduled",
    organizer: {
      "@type": "Organization",
      name: "Skylent Education",
      url: siteUrl,
    },
    url: `${siteUrl}/workshops`,
  }));

  return (
    <Layout>
      <SEO
        title="Workshops, Webinars & Bootcamps — Skylent Education"
        description="Explore upcoming Skylent Education workshops, webinars, bootcamps and short-term learning sessions."
        path="/workshops"
        jsonLd={eventJsonLd}
      />

      <section className="relative overflow-hidden border-b border-white/10 bg-[#050609]">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto max-w-7xl px-6 py-20 text-center md:py-28">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Live learning</p>
          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-semibold leading-[1.02] tracking-[-0.045em] text-white md:text-6xl">
            Workshops, webinars and focused bootcamps.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-white/56">
            Find scheduled learning sessions connected to real courses and practical topics.
          </p>
        </div>
      </section>

      <main className="min-h-[520px] bg-[#050609] py-14 md:py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search workshop, webinar or topic"
                className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40"
              />
            </div>
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="h-10 rounded-md border border-white/10 bg-[#0a0b10] px-3 text-sm text-white focus:outline-none"
              aria-label="Filter learning sessions"
            >
              <option value="all">All session types</option>
              {types.map((item) => (
                <option key={item} value={item}>{formatEventType(item)}</option>
              ))}
            </select>
          </div>

          <div className="mt-8">
            {events.isLoading ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="h-64 animate-pulse rounded-2xl border border-white/10 bg-white/[0.04]" />
                ))}
              </div>
            ) : events.isError ? (
              <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-center text-sm text-red-300">
                Learning sessions could not be loaded. Please refresh and try again.
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-12 text-center">
                <Presentation className="mx-auto h-10 w-10 text-white/35" />
                <h2 className="mt-4 text-lg font-semibold text-white">No scheduled sessions yet</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-white/60">
                  Upcoming workshops, webinars and bootcamps will appear here after they are published.
                </p>
                <Button asChild variant="outline" className="mt-6 border-white/15 bg-white/5 text-white hover:bg-white/10 rounded-xl">
                  <Link to="/contact">Ask about upcoming sessions</Link>
                </Button>
              </div>
            ) : (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((event) => {
                  const start = new Date(event.event_date);
                  return (
                    <article key={event.id} className="flex min-h-64 flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#ff6545]/50">
                      <div className="flex items-start justify-between gap-4">
                        <Badge className="bg-[#ff6545]/15 text-[#ff8068] border border-[#ff6545]/30">{formatEventType(event.event_type)}</Badge>
                        <Presentation className="h-5 w-5 text-[#ff8068]" />
                      </div>
                      <h2 className="mt-5 text-xl font-semibold text-white">{event.title}</h2>
                      {event.description && (
                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-white/60">{event.description}</p>
                      )}
                      <div className="mt-auto space-y-2 pt-6 text-sm text-white/50">
                        <p className="flex items-center gap-2">
                          <CalendarDays className="h-4 w-4 text-[#ff8068]" />
                          {start.toLocaleDateString("en-IN", { dateStyle: "medium" })}
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock3 className="h-4 w-4 text-[#ff8068]" />
                          {start.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                        {event.courses && (
                          <Link className="inline-flex text-[#ff8068] hover:text-white transition" to={`/courses/${event.courses.slug}`}>
                            Related program: {event.courses.title}
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </Layout>
  );
}

function formatEventType(value: string) {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
