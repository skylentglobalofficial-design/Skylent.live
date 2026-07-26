import Layout from "@/components/Layout";
import ContactSection from "@/components/ContactSection";
import SEO from "@/components/SEO";
import AuroraBackdrop from "@/components/AuroraBackdrop";

export default function Contact() {
  return (
    <Layout>
      <SEO
        title="Contact Skylent Education"
        description="Send a program, account or institution enquiry to Skylent Education."
        path="/contact"
      />
      <section className="relative overflow-hidden border-b border-white/10 bg-[#050609]">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto max-w-7xl px-6 py-20 text-center md:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">Contact</p>
          <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-semibold leading-[1.04] tracking-[-0.04em] text-white md:text-6xl">
            Contact Skylent Education.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-white/56">
            Send a program, account or institution enquiry through the form below.
          </p>
        </div>
      </section>
      <ContactSection />
    </Layout>
  );
}
