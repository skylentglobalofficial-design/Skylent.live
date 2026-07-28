import { Link } from "react-router";
import { BookOpen, LayoutDashboard, ShieldCheck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Explicit product purpose + Google Sign-In disclosure for Google brand verification.
 * Keep this section visible on the marketing homepage (https://www.skylent.live).
 */
export default function AppPurposeSection() {
  return (
    <section
      id="about-app"
      aria-labelledby="app-purpose-heading"
      className="border-y border-white/10 bg-[#08090e] py-14 md:py-18"
    >
      <div className="container mx-auto max-w-5xl px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">
          About the Skylent app
        </p>
        <h2
          id="app-purpose-heading"
          className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-white md:text-3xl"
        >
          Purpose of Skylent (Skylent Education)
        </h2>

        <div className="mt-5 space-y-4 text-[15px] leading-7 text-white/70 md:text-base">
          <p>
            <strong className="font-semibold text-white">Skylent</strong> — also branded as{" "}
            <strong className="font-semibold text-white">Skylent Education</strong> — is the
            application name for this website and learning product, operated by Skylent Global
            Pvt. Ltd. The purpose of the Skylent app is to deliver professional courses, live
            webinars, workshops, certificate programs, and institutional LMS access for colleges
            and organisations.
          </p>
          <p>
            With the Skylent app, learners can create an account or{" "}
            <strong className="font-semibold text-white">sign in with Google</strong> to register
            for webinars, open their learning dashboard, manage certificate courses, track
            progress, and use role-based tools for students, instructors, and admins.
          </p>
          <p>
            When you choose Google Sign-In on Skylent, we use Google only to authenticate your
            identity and obtain your name, email address, and profile photo so we can create or
            open your Skylent account. We do not use Google user data for advertising or sell it.
            See our{" "}
            <Link to="/privacy" className="font-medium text-[#ff8068] hover:text-white">
              Privacy Policy
            </Link>{" "}
            and{" "}
            <Link to="/terms" className="font-medium text-[#ff8068] hover:text-white">
              Terms of Service
            </Link>
            .
          </p>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: BookOpen,
              title: "Courses & certificates",
              body: "Structured programs, progress tracking, and verifiable certificates.",
            },
            {
              icon: Video,
              title: "Webinars & workshops",
              body: "Register, pay securely, and join live sessions with attendance-linked benefits.",
            },
            {
              icon: LayoutDashboard,
              title: "Learning dashboard",
              body: "Sign in to open your personal workspace and continue learning.",
            },
            {
              icon: ShieldCheck,
              title: "Google Sign-In",
              body: "Optional secure login with Google for name, email, and profile only.",
            },
          ].map(({ icon: Icon, title, body }) => (
            <li
              key={title}
              className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff6545]/15 text-[#ff8068]">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-medium text-white">{title}</p>
                <p className="mt-1 text-sm leading-6 text-white/55">{body}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            asChild
            className="rounded-xl bg-[#ff6545] text-white hover:bg-[#ed5638]"
          >
            <Link to="/login">Sign in with Google or email</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="rounded-xl border-white/15 bg-transparent text-white hover:bg-white/10"
          >
            <Link to="/webinars">Browse webinars</Link>
          </Button>
          <Link
            to="/privacy"
            className="text-sm text-white/50 underline-offset-4 hover:text-[#ff8068] hover:underline"
          >
            Privacy
          </Link>
          <Link
            to="/terms"
            className="text-sm text-white/50 underline-offset-4 hover:text-[#ff8068] hover:underline"
          >
            Terms
          </Link>
          <Link
            to="/refunds"
            className="text-sm text-white/50 underline-offset-4 hover:text-[#ff8068] hover:underline"
          >
            Refunds
          </Link>
        </div>
      </div>
    </section>
  );
}
