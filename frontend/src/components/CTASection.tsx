import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { siteContent } from "@/data/siteContent";

const { cta } = siteContent;

const CTASection = () => (
  <section className="py-20 bg-[#050609]">
    <div className="container mx-auto px-6">
      <div className="max-w-4xl mx-auto rounded-3xl bg-[#0a0b10] border border-white/10 px-8 py-14 md:px-12 md:py-16 text-center relative overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.4)]">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#ff6545]/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#ff8068]/10 blur-3xl pointer-events-none" />
        <h2 className="relative text-2xl md:text-4xl font-semibold text-white mb-4">
          {cta.title}
        </h2>
        <p className="relative text-sm md:text-base text-white/60 max-w-xl mx-auto mb-8">
          {cta.subtitle}
        </p>

        <Button
          asChild
          size="lg"
          className="bg-[#ff6545] hover:bg-[#ed5638] text-white gap-2 h-12 px-7 rounded-xl shadow-[0_14px_40px_rgba(255,101,69,0.25)] transition-all"
        >
          <Link to={cta.buttonHref}>
            {cta.buttonLabel} <ArrowRight className="w-4 h-4" />
          </Link>
        </Button>
      </div>
    </div>
  </section>
);

export default CTASection;
