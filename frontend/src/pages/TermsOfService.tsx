import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { siteContent } from "@/data/siteContent";

const SUPPORT = siteContent.brand.email || "support@skylent.live";
const COMPANY = siteContent.brand.companyName || "Skylent Global Pvt. Ltd.";

export default function TermsOfService() {
  return (
    <LegalDocument
      title="Terms of Service"
      description="Terms governing use of Skylent Education websites, learning platform, webinars and Google Sign-In."
      path="/terms"
      lastUpdated="28 July 2026"
    >
      <p>
        These Terms of Service (&quot;Terms&quot;) govern access to and use of websites,
        applications and learning products operated by{" "}
        <strong className="text-white/90">{COMPANY}</strong> (&quot;Skylent&quot;,
        &quot;we&quot;, &quot;us&quot;). By creating an account, signing in (including with
        Google), registering for a webinar, or using our Services, you agree to these Terms and
        our{" "}
        <a href="/privacy" className="text-[#ff8068] hover:text-white">
          Privacy Policy
        </a>
        .
      </p>

      <LegalSection title="1. Eligibility">
        <p>
          You must be able to form a binding contract under applicable law. If you use the
          Services on behalf of a college or organisation, you represent that you are authorised
          to do so.
        </p>
      </LegalSection>

      <LegalSection title="2. Accounts">
        <LegalList
          items={[
            "Provide accurate registration information and keep it updated",
            "Keep passwords and session tokens confidential",
            "You are responsible for activity under your account",
            "Notify us promptly of unauthorised access",
            "We may suspend or terminate accounts for abuse, fraud or Terms violations",
          ]}
        />
        <p className="mt-3">
          <strong className="text-white/90">Google Sign-In:</strong> if you sign in with Google,
          you must comply with Google&apos;s terms as well. Linking a Google account must use an
          email you control. College LMS accounts may be restricted from certain consumer Google
          flows to protect institutional data.
        </p>
      </LegalSection>

      <LegalSection title="3. Types of users">
        <LegalList
          items={[
            "Open learners / webinar participants — self-serve consumer accounts",
            "Institutional students, faculty and admins — provisioned under a college or organisation",
            "Platform operators (Skylent super admins)",
          ]}
        />
        <p>
          Features and data access depend on your role. Institutional policies of your college
          may also apply.
        </p>
      </LegalSection>

      <LegalSection title="4. Webinars, courses and content">
        <LegalList
          items={[
            "Webinar seats, schedules, Zoom links and materials are as described at purchase or enrolment",
            "We may reschedule or cancel sessions for operational reasons; we will notify you where practical",
            "Certificates and wallet credits (if offered) are subject to the rules published for that product (e.g. attendance thresholds)",
            "Content is for personal learning unless we grant broader rights in writing",
            "You may not copy, resell, scrape or publicly redistribute our materials without permission",
          ]}
        />
      </LegalSection>

      <LegalSection title="5. Payments">
        <p>
          Fees for webinars or courses are shown at checkout in INR unless stated otherwise.
          Payments are processed by third-party gateways. You authorise the charge for the selected
          product. Taxes may apply as required by law. See our{" "}
          <a href="/refunds" className="text-[#ff8068] hover:text-white">
            Refund Policy
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="6. Acceptable use">
        <p>You agree not to:</p>
        <LegalList
          items={[
            "Break the law or infringe others' rights",
            "Share accounts or attempt to access others' data",
            "Interfere with platform security, rate limits or infrastructure",
            "Upload malware or abusive content",
            "Misuse OTP, payment, or registration systems",
            "Impersonate Skylent staff or other users",
          ]}
        />
      </LegalSection>

      <LegalSection title="7. Intellectual property">
        <p>
          The Services, branding, curriculum and software are owned by Skylent or its licensors.
          You receive a limited, non-exclusive, non-transferable licence to use the Services for
          their intended purpose while your account is in good standing.
        </p>
      </LegalSection>

      <LegalSection title="8. Third-party services">
        <p>
          The Services may integrate Google Sign-In, Zoom, payment providers, email/SMS gateways
          and hosting providers. Their terms and privacy policies apply to their services. We are
          not responsible for third-party outages beyond our reasonable control.
        </p>
      </LegalSection>

      <LegalSection title="9. Disclaimers">
        <p>
          THE SERVICES ARE PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; TO THE MAXIMUM
          EXTENT PERMITTED BY LAW. WE DISCLAIM WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
          PARTICULAR PURPOSE AND NON-INFRINGEMENT. We do not guarantee uninterrupted access,
          specific career outcomes, or that content will meet every learner&apos;s goals.
        </p>
      </LegalSection>

      <LegalSection title="10. Limitation of liability">
        <p>
          TO THE MAXIMUM EXTENT PERMITTED BY LAW, SKYLENT AND ITS AFFILIATES WILL NOT BE LIABLE
          FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES, OR LOST PROFITS
          OR DATA. OUR TOTAL LIABILITY FOR CLAIMS RELATING TO THE SERVICES IS LIMITED TO THE
          AMOUNT YOU PAID US FOR THE SPECIFIC PRODUCT GIVING RISE TO THE CLAIM IN THE THREE (3)
          MONTHS BEFORE THE CLAIM.
        </p>
      </LegalSection>

      <LegalSection title="11. Indemnity">
        <p>
          You will defend and indemnify Skylent against claims arising from your misuse of the
          Services, violation of these Terms, or infringement of third-party rights, except to
          the extent caused by our wilful misconduct.
        </p>
      </LegalSection>

      <LegalSection title="12. Suspension and termination">
        <p>
          We may suspend or terminate access for Terms violations, risk to other users, non-payment
          or legal requirements. You may stop using the Services at any time. Provisions that by
          nature should survive (IP, payments owed, disclaimers, liability limits) will survive.
        </p>
      </LegalSection>

      <LegalSection title="13. Changes to the Terms">
        <p>
          We may update these Terms. Material changes will be indicated by updating the
          &quot;Last updated&quot; date. Continued use after the effective date constitutes
          acceptance where allowed by law.
        </p>
      </LegalSection>

      <LegalSection title="14. Governing law">
        <p>
          These Terms are governed by the laws of India, without regard to conflict-of-law rules.
          Courts in India shall have exclusive jurisdiction, subject to mandatory consumer
          protections that cannot be waived.
        </p>
      </LegalSection>

      <LegalSection title="15. Contact">
        <p>
          {COMPANY}
          <br />
          Email:{" "}
          <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
            {SUPPORT}
          </a>
          <br />
          <a href="https://www.skylent.live/contact" className="text-[#ff8068] hover:text-white">
            Contact form
          </a>
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
