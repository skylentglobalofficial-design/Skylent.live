import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import { ContactForm } from "@/components/contact/ContactForm";
import { siteContent } from "@/data/siteContent";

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
 * Contact page layout mirrors Skylent-platform apps/marketing contact page:
 * hero, 3+2 grid (form + reach-us sidebar), response-time notice.
 */
export default function Contact() {
  return (
    <Layout>
      <SEO
        title="Contact Us | Skylent Education"
        description="Get in touch with Skylent Global. We'd love to hear from you — whether it's a query, partnership, or feedback."
        path="/contact"
      />

      <main className="min-h-[70vh] text-slate-100" style={{ background: "#071435" }}>
        <div className="relative overflow-hidden px-4 py-16 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute left-1/2 top-1/4 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/15 blur-[120px]" />
          <div className="pointer-events-none absolute right-10 top-1/2 h-[250px] w-[400px] rounded-full bg-indigo-600/10 blur-[100px]" />

          <section className="relative z-10 mx-auto max-w-4xl space-y-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-blue-400">
              <span className="h-2 w-2 animate-pulse rounded-full bg-blue-400" />
              Get In Touch
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
              We&apos;d Love to{" "}
              <span className="bg-gradient-to-r from-blue-400 via-blue-300 to-indigo-400 bg-clip-text text-transparent">
                Hear From You
              </span>
            </h1>
            <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Have a question, want to partner with us, or just want to say hello?
              Fill out the form below and we&apos;ll get back to you within 24 hours.
            </p>
          </section>

          <section className="relative z-10 mx-auto mt-12 max-w-7xl sm:mt-16">
            <div className="grid gap-8 lg:grid-cols-5">
              <div className="lg:col-span-3">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-xl">
                  <h2 className="text-2xl font-bold text-white">Send Us a Message</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    All fields marked with <span className="text-red-400">*</span> are
                    required.
                  </p>
                  <ContactForm />
                </div>
              </div>

              <div className="space-y-6 lg:col-span-2">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 shadow-2xl backdrop-blur-xl">
                  <h3 className="text-xl font-bold text-white">Other Ways to Reach Us</h3>

                  <div className="mt-6 space-y-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-500/15 text-blue-400">
                        <MailIcon />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-200">Email</p>
                        <a
                          href={`mailto:${SUPPORT_EMAIL}`}
                          className="text-sm text-blue-400 transition-colors hover:text-blue-300"
                        >
                          {SUPPORT_EMAIL}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                        <PhoneIcon />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-200">Phone</p>
                        <a
                          href={`tel:${SUPPORT_PHONE_TEL}`}
                          className="text-sm text-slate-300 transition-colors hover:text-white"
                        >
                          {SUPPORT_PHONE_DISPLAY}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-400">
                        <LocationIcon />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-200">Office</p>
                        <p className="text-sm text-slate-300">{OFFICE}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-blue-300">
                      <span aria-hidden>⏰</span> Response Time
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      We typically respond within 24 hours on business days.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </Layout>
  );
}

function MailIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-5 w-5"
      aria-hidden
    >
      <path d="M3 4a2 2 0 0 0-2 2v1.161l8.441 4.221a1.25 1.25 0 0 0 1.118 0L19 7.162V6a2 2 0 0 0-2-2H3Z" />
      <path d="m19 8.839-7.77 3.885a2.75 2.75 0 0 1-2.46 0L1 8.839V14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.839Z" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-5 w-5"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="m3.855 7.286 1.067-.534a1 1 0 0 0 .542-1.046l-.44-2.858A1 1 0 0 0 4.036 2H3a1 1 0 0 0-1 1v.5c0 5.523 3.477 9 9 9h.5a1 1 0 0 0 1-1v-1.036a1 1 0 0 0-.848-.988l-2.858-.44a1 1 0 0 0-1.046.542l-.534 1.067a7.52 7.52 0 0 1-3.36-3.36Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function LocationIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 20 20"
      fill="currentColor"
      className="h-5 w-5"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="m7.539 14.841.003.003.002.002a.755.755 0 0 0 .912 0l.002-.002.003-.003.012-.009a5.57 5.57 0 0 0 .19-.153 15.588 15.588 0 0 0 2.046-2.082c1.101-1.362 2.291-3.342 2.291-5.597A5 5 0 0 0 3 7c0 2.255 1.19 4.235 2.292 5.597a15.591 15.591 0 0 0 2.046 2.082 8.916 8.916 0 0 0 .189.153l.012.01ZM8 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
        clipRule="evenodd"
      />
    </svg>
  );
}
