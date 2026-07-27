import { useEffect } from "react";
import { useLocation } from "react-router";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WebinarPromoModal from "@/components/webinar/WebinarPromoModal";

const Layout = ({ children }: { children: React.ReactNode }) => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, hash]);

  return (
    <div className="public-experience">
      <div className="public-ambient" aria-hidden="true">
        <span className="public-ambient__orb public-ambient__orb--one" />
        <span className="public-ambient__orb public-ambient__orb--two" />
        <span className="public-ambient__ring" />
      </div>
      <Navbar />
      <main className="relative z-[1] pt-16">{children}</main>
      <WebinarPromoModal />
      <Footer />
    </div>
  );
};

export default Layout;
