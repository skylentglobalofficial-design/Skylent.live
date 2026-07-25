import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Video } from "lucide-react";
import { Button } from "@/components/ui/button";

const MOCK_HOMEPAGE_EVENTS = [
  {
    id: "w1",
    title: "Building Microservices with Express & Prisma",
    event_type: "workshop",
    event_date: "2026-08-05T14:00:00.000Z",
  },
  {
    id: "w2",
    title: "Docker & Kubernetes Deployment Bootcamp",
    event_type: "bootcamp",
    event_date: "2026-08-12T16:00:00.000Z",
  },
  {
    id: "w3",
    title: "System Design Essentials for Web Engineers",
    event_type: "webinar",
    event_date: "2026-08-20T15:00:00.000Z",
  },
];

export default function WorkshopsSection() {
  const events = useQuery({
    queryKey: ["home-public-workshops"],
    queryFn: async () => MOCK_HOMEPAGE_EVENTS,
  });

  return (
    <section className="border-y border-white/10 bg-[#07080c] py-20 text-white">
      <div className="mx-auto max-w-7xl px-5">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Live learning</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Workshops, webinars and focused bootcamps.</h2>
            <p className="mt-4 text-sm leading-6 text-white/60">Join scheduled sessions published by the Skylent Education team. Only confirmed sessions appear here.</p>
          </div>
          <Button asChild variant="outline" className="border-white/15 bg-white/5 text-white hover:bg-white/10 rounded-xl"><Link to="/workshops">View all sessions</Link></Button>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {(events.data ?? []).length ? events.data!.map((event) => (
            <Link key={event.id} to="/workshops" className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-1 hover:border-[#ff6545]/50">
              <Video className="h-5 w-5 text-[#ff8068]" />
              <p className="mt-5 text-xs uppercase tracking-wider text-white/50">{event.event_type.replace("_", " ")}</p>
              <h3 className="mt-2 font-semibold text-white">{event.title}</h3>
              <div className="mt-5 flex flex-wrap gap-3 text-xs text-white/50">
                <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{new Date(event.event_date).toLocaleDateString()}</span>
              </div>
            </Link>
          )) : <div className="rounded-2xl border border-dashed border-white/15 p-6 text-sm text-white/55 md:col-span-3">No sessions are scheduled right now. Published workshops and webinars will appear here.</div>}
        </div>
      </div>
    </section>
  );
}
