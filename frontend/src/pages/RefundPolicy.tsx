import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { siteContent } from "@/data/siteContent";

const SUPPORT = siteContent.brand.email || "support@skylent.live";
const COMPANY = siteContent.brand.companyName || "Skylent Global Pvt. Ltd.";

export default function RefundPolicy() {
  return (
    <LegalDocument
      title="Refund Policy"
      description="Refund and cancellation rules for Skylent Education webinars, courses and digital products."
      path="/refunds"
      lastUpdated="28 July 2026"
    >
      <p>
        This Refund Policy applies to paid products offered by{" "}
        <strong className="text-white/90">{COMPANY}</strong> (&quot;Skylent&quot;) on{" "}
        <a href="https://www.skylent.live" className="text-[#ff8068] hover:text-white">
          www.skylent.live
        </a>
        , including webinars and digital learning products. It should be read with our{" "}
        <a href="/terms" className="text-[#ff8068] hover:text-white">
          Terms of Service
        </a>
        .
      </p>

      <LegalSection title="1. Webinar registrations">
        <LegalList
          items={[
            "Webinar fees are generally non-refundable once payment is successful, because seats and live delivery are reserved for you",
            "If Skylent cancels a webinar permanently and does not offer a reschedule, you may request a full refund of the webinar fee paid to us",
            "If we reschedule, your registration typically carries forward to the new date; contact support if you cannot attend",
            "Duplicate accidental charges: contact us with payment IDs; we will investigate with the payment provider",
          ]}
        />
      </LegalSection>

      <LegalSection title="2. Wallet credits">
        <p>
          Some webinars credit a wallet balance that may stay locked until attendance rules are
          met. Credits, locks and unlocks follow product rules shown at registration. Unused or
          locked credits are not automatically cash-refundable unless we state otherwise for a
          specific offer or cancel the underlying product.
        </p>
      </LegalSection>

      <LegalSection title="3. Certificate courses and LMS products">
        <p>
          Digital course access is typically non-refundable after access is granted, unless a
          specific product page states a cooling-off period. Institution-billed products are
          governed by the commercial agreement with the college or organisation.
        </p>
      </LegalSection>

      <LegalSection title="4. How to request a refund">
        <p>Email us within a reasonable time of the issue:</p>
        <LegalList
          items={[
            `Write to ${SUPPORT}`,
            "Include full name, email used at checkout, registration or order code, payment ID, and reason",
            "We aim to respond within 5–7 business days",
            "Approved refunds are returned to the original payment method via the gateway; bank timing varies",
          ]}
        />
      </LegalSection>

      <LegalSection title="5. Chargebacks">
        <p>
          Please contact us before raising a chargeback so we can resolve the issue. Unfounded
          chargebacks may lead to account suspension while we investigate.
        </p>
      </LegalSection>

      <LegalSection title="6. Changes">
        <p>
          We may update this policy; the &quot;Last updated&quot; date will change. Offers with
          explicit written refund terms on a campaign page override this policy for that offer.
        </p>
      </LegalSection>

      <LegalSection title="7. Contact">
        <p>
          {COMPANY}
          <br />
          <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
            {SUPPORT}
          </a>
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
