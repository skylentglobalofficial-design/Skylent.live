import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { CheckCircle, Loader2, Sparkles, Send } from "lucide-react";
import { useCourses } from "@/hooks/useCourses";
import { getPublicCourses } from "@/lib/publicCourses";
import { api } from "@/lib/api";

interface ProgramEnquiryDialogProps {
  open: boolean;
  onClose: () => void;
  preselectedCourse?: string;
}

/**
 * Public “Request plan details” / programme enquiry.
 * Saves to contact_submissions + emails admin (SMTP) via POST /api/contact.
 * This is NOT checkout / payment — counsellor follow-up only.
 */
export default function ProgramEnquiryDialog({
  open,
  onClose,
  preselectedCourse,
}: ProgramEnquiryDialogProps) {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    course: preselectedCourse ?? "",
  });
  const { data: courses } = useCourses();
  const publicCourses = getPublicCourses(courses);

  // Keep program of interest in sync when opening from a course page
  useEffect(() => {
    if (open) {
      setSubmitted(false);
      setForm((f) => ({
        ...f,
        course: preselectedCourse || f.course || "",
      }));
    }
  }, [open, preselectedCourse]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.course) {
      toast.error("Please fill all required fields");
      return;
    }
    setLoading(true);
    try {
      await api.post("/contact", {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        course_interest: form.course,
        message: "Program information request",
      });
      setSubmitted(true);
      toast.success("Enquiry sent successfully");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
          "Could not send enquiry. Please try again or use the Contact page."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      onClose();
      setTimeout(() => {
        setSubmitted(false);
        setForm({
          name: "",
          email: "",
          phone: "",
          course: preselectedCourse ?? "",
        });
      }, 300);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md bg-[#0c0d12]/95 border border-white/15 text-white rounded-3xl p-6 sm:p-7 shadow-[0_30px_90px_rgba(0,0,0,0.75)] backdrop-blur-2xl">
        {submitted ? (
          <div className="text-center py-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#ff6545]/15 border border-[#ff6545]/30">
              <CheckCircle className="w-8 h-8 text-[#ff8068]" />
            </div>
            <h3 className="font-bold text-white text-xl mb-2">Enquiry received</h3>
            <p className="text-sm text-white/60 mb-6 leading-relaxed">
              Thanks for your interest. Our counsellor will contact you shortly
              using the details you provided.
            </p>
            <Button
              onClick={() => handleOpenChange(false)}
              className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-semibold shadow-md hover:scale-[1.01] transition-all cursor-pointer"
            >
              Close
            </Button>
          </div>
        ) : (
          <>
            <DialogHeader className="space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#ff8068]" />
                <DialogTitle className="font-semibold text-white text-xl">
                  Request programme information
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-white/55 leading-relaxed">
                Fill in your details and our counsellor will guide you through
                the program curriculum and fee structure. This is not a payment
                — it is an information request only.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div>
                <Label
                  htmlFor="pq-name"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff8068] mb-1.5 block"
                >
                  Full Name <span className="text-[#ff6545]">*</span>
                </Label>
                <Input
                  id="pq-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  required
                  className="h-11 rounded-xl border border-white/12 bg-black/40 px-3.5 text-sm text-white placeholder:text-white/30 focus-visible:ring-2 focus-visible:ring-[#ff7558]/40 focus-visible:border-[#ff6545]/60 transition-all"
                />
              </div>

              <div>
                <Label
                  htmlFor="pq-phone"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff8068] mb-1.5 block"
                >
                  Phone <span className="text-[#ff6545]">*</span>
                </Label>
                <Input
                  id="pq-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone number"
                  required
                  className="h-11 rounded-xl border border-white/12 bg-black/40 px-3.5 text-sm text-white placeholder:text-white/30 focus-visible:ring-2 focus-visible:ring-[#ff7558]/40 focus-visible:border-[#ff6545]/60 transition-all"
                />
              </div>

              <div>
                <Label
                  htmlFor="pq-email"
                  className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff8068] mb-1.5 block"
                >
                  Email <span className="text-[#ff6545]">*</span>
                </Label>
                <Input
                  id="pq-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@example.com"
                  required
                  className="h-11 rounded-xl border border-white/12 bg-black/40 px-3.5 text-sm text-white placeholder:text-white/30 focus-visible:ring-2 focus-visible:ring-[#ff7558]/40 focus-visible:border-[#ff6545]/60 transition-all"
                />
              </div>

              <div>
                <Label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#ff8068] mb-1.5 block">
                  Program of Interest <span className="text-[#ff6545]">*</span>
                </Label>
                <Select
                  value={form.course}
                  onValueChange={(v) => setForm({ ...form, course: v })}
                >
                  <SelectTrigger className="h-11 rounded-xl border border-white/12 bg-black/40 px-3.5 text-sm text-white focus:ring-2 focus:ring-[#ff7558]/40 focus:border-[#ff6545]/60 transition-all cursor-pointer">
                    <SelectValue placeholder="Select a program" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#0f1118] border border-white/15 text-white p-1 shadow-2xl backdrop-blur-2xl">
                    {publicCourses.map((c) => (
                      <SelectItem
                        key={c.slug}
                        value={c.title}
                        className="text-xs text-white focus:bg-[#ff6545]/20 focus:text-white cursor-pointer rounded-lg"
                      >
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                className="h-12 w-full mt-2 gap-2 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-sm font-semibold text-white shadow-[0_10px_30px_rgba(255,101,69,0.32)] transition-all duration-300 hover:shadow-[0_14px_40px_rgba(255,101,69,0.45)] hover:scale-[1.01] active:scale-[0.98] border border-white/20 cursor-pointer"
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Send enquiry
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
