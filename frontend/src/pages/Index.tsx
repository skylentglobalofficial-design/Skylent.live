import Layout from "@/components/Layout";
import HomeHero from "@/components/home/HomeHero";
import AppPurposeSection from "@/components/home/AppPurposeSection";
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
        title="Skylent Education — Learning Platform, Webinars & Google Sign-In"
        description="Skylent Education is an online learning platform for professional courses, webinars, and institutional LMS access. Sign in with Google or email to access your dashboard, register for webinars, and manage certificate courses."
        path="/"
        jsonLd={[
          {
            "@context": "https://schema.org",
            "@type": "EducationalOrganization",
            name: "Skylent Education",
            url: siteUrl,
            logo: `${siteUrl}/favicon.ico`,
            description:
              "Online learning platform for professional courses, webinars, certificate programs, and institutional LMS. Supports Google Sign-In for account authentication.",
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
      <AppPurposeSection />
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
