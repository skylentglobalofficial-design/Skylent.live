import { Link } from "react-router";
import { Mail, Phone, MapPin } from "lucide-react";
import { siteContent } from "@/data/siteContent";
import DynamicLogo from "@/components/DynamicLogo";

const { brand, footer } = siteContent;
const contact = {
  email: import.meta.env.VITE_PUBLIC_CONTACT_EMAIL?.trim() || brand.email,
  phone: import.meta.env.VITE_PUBLIC_CONTACT_PHONE?.trim() || brand.phone,
  address: import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS?.trim() ?? "",
};

const Footer = () => (
  <footer className="bg-[#050609] border-t border-white/10 py-14">
    <div className="container mx-auto px-6 max-w-7xl">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-10">
        <div className="lg:col-span-1 sm:col-span-2">
          <Link to="/" className="inline-block mb-4">
            <DynamicLogo />
          </Link>
          <p className="text-sm text-white/55 mb-2 leading-relaxed">{brand.tagline}</p>
          <p className="text-xs text-white/35 mb-4">{brand.companyName}</p>
          <div className="flex flex-col gap-3">
            {contact.email && (
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-2 text-sm text-white/60 hover:text-[#ff8068] transition-colors"
              >
                <Mail className="w-4 h-4 shrink-0 text-[#ff8068]" /> {contact.email}
              </a>
            )}
            {contact.phone && (
              <a
                href={`tel:${contact.phone}`}
                className="flex items-center gap-2 text-sm text-white/60 hover:text-[#ff8068] transition-colors"
              >
                <Phone className="w-4 h-4 shrink-0 text-[#ff8068]" /> {contact.phone}
              </a>
            )}
            {contact.address && (
              <div className="flex items-start gap-2 text-sm text-white/60">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#ff8068]" /> {contact.address}
              </div>
            )}
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-4">Explore</h4>
          <div className="flex flex-col gap-2.5">
            <Link to="/programs" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Programs
            </Link>
            <Link to="/workshops" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Workshops & Webinars
            </Link>
            <Link to="/webinars" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Webinars
            </Link>
            <Link to="/about" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              About Skylent
            </Link>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-4">Portals & Account</h4>
          <div className="flex flex-col gap-2.5">
            <Link to="/login" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Sign In
            </Link>
            <Link to="/register-open" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Open Learner Signup
            </Link>
            <Link to="/contact" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Contact Support
            </Link>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-4">Legal</h4>
          <div className="flex flex-col gap-2.5">
            <Link to="/privacy" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Terms of Service
            </Link>
            <Link to="/refunds" className="text-sm text-white/60 hover:text-[#ff8068] transition-colors">
              Refund Policy
            </Link>
          </div>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-4">Google Sign-In</h4>
          <p className="text-sm text-white/55 leading-relaxed">
            We use Google only to sign you in. See how we handle Google account data in our{" "}
            <Link to="/privacy" className="text-[#ff8068] hover:text-white">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-white/40 text-center sm:text-left">
          © {new Date().getFullYear()} {footer.copyright}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-white/40">
          <Link to="/privacy" className="hover:text-[#ff8068] transition-colors">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-[#ff8068] transition-colors">
            Terms
          </Link>
          <Link to="/refunds" className="hover:text-[#ff8068] transition-colors">
            Refunds
          </Link>
          <Link to="/contact" className="hover:text-[#ff8068] transition-colors">
            Contact
          </Link>
        </div>
      </div>
    </div>
  </footer>
);

export default Footer;
