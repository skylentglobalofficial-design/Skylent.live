import type { ReactNode } from "react";
import { Link } from "react-router";
import Layout from "@/components/Layout";
import SEO from "@/components/SEO";
import AuroraBackdrop from "@/components/AuroraBackdrop";

type Props = {
  title: string;
  description: string;
  path: string;
  lastUpdated: string;
  children: ReactNode;
};

/** Shared chrome for public legal pages (Privacy, Terms, Refunds). */
export default function LegalDocument({
  title,
  description,
  path,
  lastUpdated,
  children,
}: Props) {
  return (
    <Layout>
      <SEO title={`${title} | Skylent Education`} description={description} path={path} />

      <section className="relative overflow-hidden border-b border-white/10 bg-[#050609]">
        <AuroraBackdrop compact />
        <div className="relative z-10 mx-auto max-w-3xl px-6 py-16 md:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#ff8068]">
            Legal
          </p>
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.03em] text-white md:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-sm text-white/50">Last updated: {lastUpdated}</p>
        </div>
      </section>

      <section className="bg-[#050609] px-6 py-12 md:py-16">
        <article className="legal-prose mx-auto max-w-3xl space-y-8 text-[15px] leading-7 text-white/70">
          {children}
          <nav className="flex flex-wrap gap-4 border-t border-white/10 pt-8 text-sm">
            <Link to="/privacy" className="text-[#ff8068] hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-[#ff8068] hover:text-white">
              Terms of Service
            </Link>
            <Link to="/refunds" className="text-[#ff8068] hover:text-white">
              Refund Policy
            </Link>
            <Link to="/contact" className="text-[#ff8068] hover:text-white">
              Contact
            </Link>
          </nav>
        </article>
      </section>
    </Layout>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

export function LegalList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-white/65">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
