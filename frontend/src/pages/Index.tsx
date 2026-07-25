import Layout from "@/components/Layout";
import HomeHero from "@/components/home/HomeHero";
import FeaturedPrograms from "@/components/home/FeaturedPrograms";
import LearningProcess from "@/components/home/LearningProcess";
import PracticeSection from "@/components/home/PracticeSection";
import VirtualLabsShowcase from "@/components/home/VirtualLabsShowcase";
import WorkshopsSection from "@/components/home/WorkshopsSection";
import FaqSection from "@/components/home/FaqSection";
import CTASection from "@/components/CTASection";
import SEO from "@/components/SEO";

const Index = () => {
  const siteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL || window.location.origin).replace(/\/$/, "");

  return (
    <Layout>
      <SEO
        title="Skylent Education — Programs, Workshops & Career Preparation"
        description="Structured professional courses in technology, business and digital practice. Learn through lessons, assignments, projects and instructor feedback."
        path="/"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            name: "Skylent Education",
            url: siteUrl,
            logo: `${siteUrl}/favicon.ico`,
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "Skylent Education",
            url: siteUrl,
            potentialAction: {
              "@type": "SearchAction",
              target: `${siteUrl}/programs?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          },
        ]}
      />
      <HomeHero />
      <FeaturedPrograms />
      <LearningProcess />
      <PracticeSection />
      <VirtualLabsShowcase />
      <WorkshopsSection />
      <FaqSection />
      <CTASection />
    </Layout>
  );
};

export default Index;
