import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import AuroraBackdrop from "@/components/AuroraBackdrop";
import { ContactForm } from "@/components/contact/ContactForm";
import { siteContent } from "@/data/siteContent";
import { Mail, Phone, MapPin, Clock } from "lucide-react";

const SUPPORT_EMAIL =
  import.meta.env.VITE_PUBLIC_CONTACT_EMAIL?.trim() ||
  siteContent.contact.email ||
  "support@skylent.live";

const SUPPORT_PHONE_RAW =
  import.meta.env.VITE_PUBLIC_CONTACT_PHONE?.trim() ||
  siteContent.contact.phone ||
  "6370044001";

const SUPPORT_PHONE_DISPLAY = SUPPORT_PHONE_RAW.startsWith("+")
  ? SUPPORT_PHONE_RAW
  : `+91 ${SUPPORT_PHONE_RAW.replace(/^91/, "")}`;

const SUPPORT_PHONE_TEL = SUPPORT_PHONE_RAW.startsWith("+")
  ? SUPPORT_PHONE_RAW
  : `+91${SUPPORT_PHONE_RAW.replace(/\D/g, "").replace(/^91/, "")}`;

const OFFICE =
  import.meta.env.VITE_PUBLIC_CONTACT_ADDRESS?.trim() ||
  "Bhubaneswar, Odisha, India";

/**
 * Contact page — same structure as marketing (form + sidebar),
 * styled in site orange/black (#050609, #ff6545 / #ff8068).
 */
export default function Contact() {
  return (
    <Layout>
      <SEO
        title="Contact Us | Skylent Education"
        description="Get in touch with Skylent Education. Program enquiries, partnerships, and support."
        path="/contact"
      />

      {/* Hero — matches About / Programs dark pages */}
      <section className="relative overflow-hidden border-b border-white/10 bg-[#050609]">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto max-w-4xl px-6 py-16 text-center md:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">
            Get in touch
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-white md:text-5xl">
            We&apos;d love to{" "}
            <span className="bg-gradient-to-r from-[#ff6545] via-[#ff8068] to-[#ffb199] bg-clip-text text-transparent">
              hear from you
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-white/55 md:text-lg">
            Have a question, want to partner with us, or just want to say hello?
            Fill out the form below and we&apos;ll get back to you within 24 hours.
          </p>
        </div>
      </section>

      <section className="bg-[#050609] px-4 py-14 sm:px-6 lg:px-8 md:py-16">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-5">
            {/* Form */}
            <div className="lg:col-span-3">
              <div className="rounded-2xl border border-white/10 bg-[#0a0b10] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8">
                <h2 className="text-2xl font-semibold tracking-tight text-white">
                  Send us a message
                </h2>
                <p className="mt-1.5 text-sm text-white/45">
                  All fields marked with <span className="text-[#ff8068]">*</span> are
                  required.
                </p>
                <ContactForm />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6 lg:col-span-2">
              <div className="rounded-2xl border border-white/10 bg-[#0a0b10] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-8">
                <h3 className="text-xl font-semibold tracking-tight text-white">
                  Other ways to reach us
                </h3>

                <div className="mt-6 space-y-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ff6545]/30 bg-[#ff6545]/15 text-[#ff8068]">
                      <Mail className="h-5 w-5" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white/90">Email</p>
                      <a
                        href={`mailto:${SUPPORT_EMAIL}`}
                        className="text-sm text-[#ff8068] transition-colors hover:text-white"
                      >
                        {SUPPORT_EMAIL}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ff6545]/30 bg-[#ff6545]/15 text-[#ff8068]">
                      <Phone className="h-5 w-5" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white/90">Phone</p>
                      <a
                        href={`tel:${SUPPORT_PHONE_TEL}`}
                        className="text-sm text-white/65 transition-colors hover:text-white"
                      >
                        {SUPPORT_PHONE_DISPLAY}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ff6545]/30 bg-[#ff6545]/15 text-[#ff8068]">
                      <MapPin className="h-5 w-5" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white/90">Office</p>
                      <p className="text-sm text-white/65">{OFFICE}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-8 rounded-xl border border-[#ff6545]/25 bg-[#ff6545]/10 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-[#ff8068]">
                    <Clock className="h-4 w-4" aria-hidden />
                    Response time
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/55">
                    We typically respond within 24 hours on business days.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
