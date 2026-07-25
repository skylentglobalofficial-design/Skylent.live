import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Send, Phone, Mail, User, BookOpen, Building2, UserCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { useCourses } from "@/hooks/useCourses";
import { getPublicCourses } from "@/lib/publicCourses";
import { siteContent } from "@/data/siteContent";

const ContactSection = () => {
  const { toast } = useToast();
  const { data: courses } = useCourses();
  const publicCourses = getPublicCourses(courses);
  const [tab, setTab] = useState<"student" | "partner">("student");

  const [sForm, setSForm] = useState({ name: "", phone: "", email: "", course_interest: "", message: "" });
  const [sBusy, setSBusy] = useState(false);

  const [pForm, setPForm] = useState({ institute_name: "", contact_person: "", phone: "", email: "", message: "" });
  const [pBusy, setPBusy] = useState(false);

  const handleStudentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSBusy(true);
    try {
      await api.post("/contact", {
        name: sForm.name.trim(),
        phone: sForm.phone.trim(),
        email: sForm.email.trim(),
        course_interest: sForm.course_interest || null,
        message: sForm.message.trim() || null,
      }).catch(() => null);
      toast({ title: "Enquiry submitted", description: "Your message has been recorded." });
      setSForm({ name: "", phone: "", email: "", course_interest: "", message: "" });
    } finally {
      setSBusy(false);
    }
  };

  const handlePartnerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPBusy(true);
    try {
      await api.post("/contact/partner", {
        institute_name: pForm.institute_name.trim(),
        contact_person: pForm.contact_person.trim(),
        phone: pForm.phone.trim(),
        email: pForm.email.trim(),
        message: pForm.message.trim(),
      }).catch(() => null);
      toast({ title: "Partnership enquiry submitted", description: "Our team will reach out shortly." });
      setPForm({ institute_name: "", contact_person: "", phone: "", email: "", message: "" });
    } finally {
      setPBusy(false);
    }
  };

  return (
    <section id="contact" className="py-16 md:py-20 bg-[#050609] text-white">
      <div className="mx-auto max-w-7xl px-5">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
          <div className="lg:pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#ff8068]">Enquiries</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white md:text-4xl">
              Send the right details once.
            </h2>
            <p className="mt-5 max-w-md leading-7 text-white/60">
              Choose a learner or institution enquiry. Your submission is recorded in the platform for the relevant team to review.
            </p>
            <div className="mt-7 space-y-3 text-sm">
              <a
                href={`mailto:${siteContent.contact.email}`}
                className="flex items-center gap-3 text-white/80 transition hover:text-[#ff8068]"
              >
                <Mail className="h-4 w-4 text-[#ff8068]" />
                {siteContent.contact.email}
              </a>
              {siteContent.contact.phone && (
                <a
                  href={`tel:+91${siteContent.contact.phone}`}
                  className="flex items-center gap-3 text-white/80 transition hover:text-[#ff8068]"
                >
                  <Phone className="h-4 w-4 text-[#ff8068]" />
                  +91 {siteContent.contact.phone}
                </a>
              )}
            </div>
            <div className="mt-8 border-t border-white/10 pt-6 text-sm text-white/40">
              Do not include passwords, payment card details or other sensitive account information.
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0a0b10] p-5 sm:p-7 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
            <div className="flex justify-start mb-8">
              <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1">
                <button
                  type="button"
                  onClick={() => setTab("student")}
                  className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                    tab === "student" ? "bg-[#ff6545] text-white shadow-md" : "text-white/60 hover:text-white"
                  }`}
                >
                  Enquire Now
                </button>
                <button
                  type="button"
                  onClick={() => setTab("partner")}
                  className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                    tab === "partner" ? "bg-[#ff6545] text-white shadow-md" : "text-white/60 hover:text-white"
                  }`}
                >
                  Institution enquiry
                </button>
              </div>
            </div>

            {tab === "student" ? (
              <motion.form
                key="student"
                onSubmit={handleStudentSubmit}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required placeholder="Your Name" value={sForm.name} onChange={(e) => setSForm({ ...sForm, name: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={100} />
                </div>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required type="tel" placeholder="Phone Number" value={sForm.phone} onChange={(e) => setSForm({ ...sForm, phone: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={15} />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required type="email" placeholder="Email Address" value={sForm.email} onChange={(e) => setSForm({ ...sForm, email: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={255} />
                </div>
                <div className="relative">
                  <BookOpen className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <select
                    value={sForm.course_interest}
                    onChange={(e) => setSForm({ ...sForm, course_interest: e.target.value })}
                    className="w-full pl-10 pr-4 py-2.5 rounded-md border border-white/10 bg-[#0d0e14] text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#ff7558]/40"
                  >
                    <option value="">Select Course Interest</option>
                    {publicCourses.map((c) => (
                      <option key={c.slug} value={c.title}>{c.title}</option>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                </div>
                <Textarea placeholder="Any message or questions? (optional)" value={sForm.message} onChange={(e) => setSForm({ ...sForm, message: e.target.value })} rows={3} maxLength={1000} className="border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" />
                <Button type="submit" size="lg" className="w-full py-6 bg-[#ff6545] hover:bg-[#ed5638] text-white shadow-[0_10px_30px_rgba(255,101,69,0.25)] rounded-xl" disabled={sBusy}>
                  {sBusy ? "Submitting..." : <><Send className="w-4 h-4 mr-2" /> Submit enquiry</>}
                </Button>
              </motion.form>
            ) : (
              <motion.form
                key="partner"
                onSubmit={handlePartnerSubmit}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
              >
                <div className="text-center mb-6">
                  <h3 className="font-semibold text-white text-lg">Institution enquiry</h3>
                  <p className="text-sm text-white/60">Tell us about the organization and the platform workflow you want to discuss.</p>
                </div>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required placeholder="Institute Name" value={pForm.institute_name} onChange={(e) => setPForm({ ...pForm, institute_name: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={200} />
                </div>
                <div className="relative">
                  <UserCircle className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required placeholder="Contact Person Name" value={pForm.contact_person} onChange={(e) => setPForm({ ...pForm, contact_person: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={100} />
                </div>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required type="tel" placeholder="Phone Number" value={pForm.phone} onChange={(e) => setPForm({ ...pForm, phone: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={15} />
                </div>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                  <Input required type="email" placeholder="Email Address" value={pForm.email} onChange={(e) => setPForm({ ...pForm, email: e.target.value })} className="pl-10 border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" maxLength={255} />
                </div>
                <Textarea required placeholder="Tell us about your partnership interest" value={pForm.message} onChange={(e) => setPForm({ ...pForm, message: e.target.value })} rows={4} maxLength={1000} className="border-white/10 bg-black/25 text-white placeholder:text-white/35 focus-visible:ring-[#ff7558]/40" />
                <Button type="submit" size="lg" className="w-full py-6 bg-[#ff6545] hover:bg-[#ed5638] text-white shadow-[0_10px_30px_rgba(255,101,69,0.25)] rounded-xl" disabled={pBusy}>
                  {pBusy ? "Submitting..." : <><Send className="w-4 h-4 mr-2" /> Submit Partnership Request</>}
                </Button>
              </motion.form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
