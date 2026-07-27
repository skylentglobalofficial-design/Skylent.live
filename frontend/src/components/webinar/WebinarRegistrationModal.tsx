import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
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
import {
  Calendar,
  Clock,
  Sparkles,
  Ticket,
  UserCheck,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

const registrationSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  mobileNumber: z.string().min(10, "Enter a valid 10-digit mobile number"),
  collegeName: z.string().min(2, "College/Institute name is required"),
  graduationYear: z.string().min(4, "Select your graduation year"),
  currentStatus: z.string().min(1, "Select your current status"),
});

export type RegistrationFormValues = z.infer<typeof registrationSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  webinarTitle?: string;
  webinarDate?: string;
}

const STORAGE_KEY = "skylent_webinar_registrations";

export default function WebinarRegistrationModal({
  open,
  onOpenChange,
  webinarTitle = "AI & Next-Gen Cloud Architecture Masterclass 2026",
  webinarDate = "Saturday, August 15, 2026 • 6:00 PM IST",
}: Props) {
  const [step, setStep] = useState<"form" | "success">("form");
  const [ticketData, setTicketData] = useState<RegistrationFormValues & { ticketId: string } | null>(null);

  const form = useForm<RegistrationFormValues>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      mobileNumber: "",
      collegeName: "",
      graduationYear: "2026",
      currentStatus: "Student",
    },
  });

  const getExistingRegistrations = (): (RegistrationFormValues & { ticketId: string })[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  };

  const onSubmit = (values: RegistrationFormValues) => {
    const existing = getExistingRegistrations();
    
    // Duplicate registration check
    const duplicate = existing.find(
      (item) => item.email.toLowerCase() === values.email.toLowerCase()
    );

    if (duplicate) {
      toast.info("You are already registered for this webinar!", {
        description: `Ticket Reference ID: ${duplicate.ticketId}`,
      });
      setTicketData(duplicate);
      setStep("success");
      return;
    }

    // Generate unique ticket ID
    const ticketId = `SKY-WEB-${Math.floor(100000 + Math.random() * 900000)}`;
    const newRecord = { ...values, ticketId };
    
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...existing, newRecord]));
    } catch (e) {
      console.error(e);
    }

    setTicketData(newRecord);
    setStep("success");
    toast.success("Webinar registration successful!", {
      description: `Your pass #${ticketId} has been generated.`,
    });
  };

  const handleReset = () => {
    setStep("form");
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg border-white/10 bg-[#0a0c12]/95 backdrop-blur-2xl text-white rounded-3xl p-6 sm:p-8 shadow-2xl overflow-hidden">
        <DialogHeader className="text-left space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ff6545]/30 bg-[#ff6545]/10 px-3 py-1 text-xs font-semibold text-[#ff8068] w-fit">
            <Sparkles className="h-3.5 w-3.5 text-[#ff6545]" />
            <span>Exclusive Live Webinar</span>
          </div>
          <DialogTitle className="text-2xl font-semibold tracking-tight text-white">
            {step === "form" ? "Register for Webinar" : "Registration Confirmed!"}
          </DialogTitle>
          <DialogDescription className="text-sm text-white/60">
            {step === "form"
              ? webinarTitle
              : "Save your official entry ticket pass below."}
          </DialogDescription>
        </DialogHeader>

        {step === "form" ? (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="fullName" className="text-xs font-medium text-white/80">
                Full Name *
              </Label>
              <Input
                id="fullName"
                placeholder="e.g. Alex Johnson"
                {...form.register("fullName")}
                className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
              />
              {form.formState.errors.fullName && (
                <p className="text-xs text-red-400">{form.formState.errors.fullName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-white/80">
                  Email Address *
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="alex@college.edu"
                  {...form.register("email")}
                  className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-red-400">{form.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mobileNumber" className="text-xs font-medium text-white/80">
                  Mobile Number *
                </Label>
                <Input
                  id="mobileNumber"
                  placeholder="10-digit number"
                  {...form.register("mobileNumber")}
                  className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
                />
                {form.formState.errors.mobileNumber && (
                  <p className="text-xs text-red-400">{form.formState.errors.mobileNumber.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="collegeName" className="text-xs font-medium text-white/80">
                College / Institute Name *
              </Label>
              <Input
                id="collegeName"
                placeholder="e.g. Stanford University / Tech Institute"
                {...form.register("collegeName")}
                className="h-11 bg-black/40 border-white/10 text-white placeholder:text-white/30 focus-visible:ring-[#ff6545]/50 rounded-xl"
              />
              {form.formState.errors.collegeName && (
                <p className="text-xs text-red-400">{form.formState.errors.collegeName.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="graduationYear" className="text-xs font-medium text-white/80">
                  Graduation Year *
                </Label>
                <Select
                  defaultValue={form.getValues("graduationYear")}
                  onValueChange={(val) => form.setValue("graduationYear", val)}
                >
                  <SelectTrigger className="h-11 bg-black/40 border-white/10 text-white rounded-xl">
                    <SelectValue placeholder="Select Year" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#12141d] border-white/10 text-white">
                    {["2024", "2025", "2026", "2027", "2028", "2029+"].map((yr) => (
                      <SelectItem key={yr} value={yr}>
                        {yr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currentStatus" className="text-xs font-medium text-white/80">
                  Current Status *
                </Label>
                <Select
                  defaultValue={form.getValues("currentStatus")}
                  onValueChange={(val) => form.setValue("currentStatus", val)}
                >
                  <SelectTrigger className="h-11 bg-black/40 border-white/10 text-white rounded-xl">
                    <SelectValue placeholder="Select Status" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#12141d] border-white/10 text-white">
                    <SelectItem value="Student">Student</SelectItem>
                    <SelectItem value="Working Professional">Working Professional</SelectItem>
                    <SelectItem value="Job Seeker">Job Seeker</SelectItem>
                    <SelectItem value="Educator/Faculty">Educator / Faculty</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                className="w-full h-12 rounded-xl bg-gradient-to-r from-[#ff6545] via-[#ff7558] to-[#ed5638] text-white font-semibold shadow-[0_10px_30px_rgba(255,101,69,0.35)] hover:shadow-[0_14px_40px_rgba(255,101,69,0.48)] border border-white/20 transition-all gap-2 cursor-pointer"
              >
                <span>Continue to Registration Pass</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>

            <p className="text-[11px] text-center text-white/40 pt-1 flex items-center justify-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Instant pass issuance • Verified Registration
            </p>
          </form>
        ) : (
          <div className="space-y-5 pt-2">
            <div className="relative rounded-2xl border border-[#ff6545]/30 bg-gradient-to-br from-[#181116] via-[#0d0f17] to-[#07080c] p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2">
                  <Ticket className="h-5 w-5 text-[#ff6545]" />
                  <span className="font-mono text-xs tracking-wider text-white/70">
                    PASS #{ticketData?.ticketId}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
                  <UserCheck className="h-3 w-3" /> Confirmed
                </span>
              </div>

              <div className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-white/40">Attendee</p>
                <p className="text-lg font-bold text-white">{ticketData?.fullName}</p>
                <p className="text-xs text-white/60">{ticketData?.email} • {ticketData?.collegeName}</p>
              </div>

              <div className="rounded-xl bg-black/40 p-3 text-xs space-y-2 border border-white/5">
                <div className="flex items-center gap-2 text-white/80">
                  <Calendar className="h-4 w-4 text-[#ff6545]" />
                  <span>{webinarDate}</span>
                </div>
                <div className="flex items-center gap-2 text-white/80">
                  <Clock className="h-4 w-4 text-[#ff6545]" />
                  <span>Duration: 90 Minutes (Includes Live Q&A)</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={handleReset}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#ff6545] to-[#ed5638] text-white font-semibold cursor-pointer"
              >
                Done & Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
