import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  X,
  Calendar,
  Clock,
  ArrowRight,
  Video,
  Award,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePublicWebinars } from "@/hooks/useWebinars";

export default function WebinarPromoModal() {
  const navigate = useNavigate();
  const location = useLocation();
  const { data: webinars = [] } = usePublicWebinars();
  const [open, setOpen] = useState<boolean>(false);

  const webinar = webinars.find((item) => {
    const endTime =
      new Date(item.startsAt).getTime() + item.durationMinutes * 60_000;
    return item.status === "LIVE" || endTime >= Date.now();
  });

  const isHomePage = location.pathname === "/";
  const isWebinarPage =
    location.pathname === "/webinars" ||
    location.pathname === "/webinar" ||
    location.pathname.startsWith("/webinar");

  useEffect(() => {
    if (!webinar) return;
    if (isHomePage) {
      // 1. Home Page Popup (only once per session)
      const homeShown = sessionStorage.getItem("webinar_home_popup_shown");
      if (!homeShown) {
        const timer = setTimeout(() => {
          setOpen(true);
          sessionStorage.setItem("webinar_home_popup_shown", "done");
        }, 1500);
        return () => clearTimeout(timer);
      }
    } else if (isWebinarPage) {
      // 2. Webinar Page Popup (only once per session)
      const webinarShown = sessionStorage.getItem("webinar_page_popup_shown");
      if (!webinarShown) {
        const timer = setTimeout(() => {
          setOpen(true);
          sessionStorage.setItem("webinar_page_popup_shown", "done");
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [isHomePage, isWebinarPage, location.pathname, webinar]);

  // Do not render anything on any other pages
  if ((!isHomePage && !isWebinarPage) || !webinar) {
    return null;
  }

  const startsAt = new Date(webinar.startsAt);
  const endsAt = new Date(
    startsAt.getTime() + webinar.durationMinutes * 60_000
  );
  const dateLabel = startsAt.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const timeLabel = `${startsAt.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  })} - ${endsAt.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  })} IST`;

  const handleRedirect = () => {
    setOpen(false);
    navigate("/webinars#upcoming-webinars");
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleReopen = () => {
    setOpen(true);
  };

  return (
    <>
      {/* 1. Backdrop-Blur Promo Modal */}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-300">
          {/* Backdrop Blur Overlay */}
          <div
            className="absolute inset-0 bg-black/75 backdrop-blur-md transition-opacity"
            onClick={handleClose}
            aria-hidden="true"
          />

          {/* Modal Container */}
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-[#12141f] via-[#0a0c14] to-[#050609] p-6 sm:p-8 shadow-[0_25px_70px_rgba(0,0,0,0.85)] text-white">
            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute top-5 right-5 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 hover:bg-white/15 hover:text-white transition-all cursor-pointer"
              aria-label="Close webinar modal"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Glowing Top Accent Pill */}
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ff6545]/40 bg-[#ff6545]/15 px-3.5 py-1 text-xs font-semibold text-[#ff8068] shadow-[0_0_20px_rgba(255,101,69,0.25)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ff6545] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ff6545]"></span>
              </span>
              <span>Live Masterclass Announcement</span>
            </div>

            {/* Content */}
            <div className="mt-5 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                {webinar.title}
              </h2>
              <p className="text-sm text-white/70 leading-relaxed">
                {webinar.description ||
                  webinar.subtitle ||
                  "Join a focused live Skylent session built around practical learning and guided application."}
              </p>
            </div>

            {/* Key Event Highlights Box */}
            <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5 text-xs text-white/80">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-[#ff6545] shrink-0" />
                <span className="font-medium">{dateLabel}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-[#ff6545] shrink-0" />
                <span>{timeLabel} ({webinar.durationMinutes} minutes)</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Award className="h-4 w-4 text-[#ff6545] shrink-0" />
                <span>Verified Certificate of Participation Provided</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                onClick={handleRedirect}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-semibold shadow-[0_10px_30px_rgba(255,101,69,0.4)] hover:shadow-[0_14px_45px_rgba(255,101,69,0.55)] border border-white/20 transition-all gap-2 cursor-pointer"
              >
                <span>Continue to Webinar Page</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                onClick={handleClose}
                className="w-full h-10 rounded-xl text-white/60 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Floating Corner Notification Icon (Shows when closed/dismissed) */}
      {!open && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce-slow">
          <button
            onClick={handleReopen}
            className="group relative flex items-center gap-3 rounded-full border border-[#ff6545]/40 bg-[#0a0c14]/95 p-3 sm:px-4 sm:py-3 text-white shadow-[0_10px_35px_rgba(0,0,0,0.6)] backdrop-blur-xl hover:border-[#ff6545] hover:bg-[#121522] hover:scale-[1.05] transition-all cursor-pointer"
            title="Open Webinar Masterclass Announcement"
            aria-label="Open Webinar Masterclass Announcement"
          >
            {/* Glowing Badge Indicator */}
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#ff6545] to-[#ed5638] text-white shadow-[0_0_15px_rgba(255,101,69,0.5)]">
              <Video className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-[#0a0c14]"></span>
              </span>
            </span>

            {/* Label text visible on tablet/desktop or hover */}
            <div className="hidden sm:flex flex-col text-left pr-1">
              <span className="text-[10px] uppercase font-bold tracking-wider text-[#ff8068]">
                Upcoming Webinar
              </span>
              <span className="text-xs font-semibold text-white group-hover:text-white transition-colors">
                {webinar.title}
              </span>
            </div>
          </button>
        </div>
      )}
    </>
  );
}
