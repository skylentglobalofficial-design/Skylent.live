import { GraduationCap } from "lucide-react";
import { Link } from "react-router";

const Footer = () => {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                <GraduationCap className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-semibold text-slate-900">
                SkylentEducation
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-500">
              Campus LMS for academics, assessments, attendance, and career
              outcomes — built for modern institutes.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><a href="#features" className="hover:text-slate-900">Learning tools</a></li>
              <li><a href="#programs" className="hover:text-slate-900">Programs</a></li>
              <li><a href="#impact" className="hover:text-slate-900">Outcomes</a></li>
              <li><Link to="/login" className="hover:text-slate-900">Student portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              For institutes
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><span className="hover:text-slate-900">Faculty workspace</span></li>
              <li><span className="hover:text-slate-900">Timetable & attendance</span></li>
              <li><span className="hover:text-slate-900">Exams & grading</span></li>
              <li><span className="hover:text-slate-900">Fees & placements</span></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Support
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link to="/login" className="hover:text-slate-900">Sign in</Link></li>
              <li><a href="mailto:support@skylent.education" className="hover:text-slate-900">Contact support</a></li>
              <li><span>Privacy</span></li>
              <li><span>Terms</span></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SkylentEducation. All rights reserved.</p>
          <p className="text-slate-400">Secure multi-tenant learning platform</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
