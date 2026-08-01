import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { siteContent } from "@/data/siteContent";

const SUPPORT = siteContent.brand.email || "support@skylent.live";
const COMPANY = siteContent.brand.companyName || "Skylent Global Pvt. Ltd.";

export default function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Privacy Policy"
      description="How Skylent Education collects, uses and protects personal information for accounts, learning and Google Sign-In."
      path="/privacy"
      lastUpdated="28 July 2026"
    >
      <p>
        This Privacy Policy explains how <strong className="text-white/90">{COMPANY}</strong>{" "}
        (&quot;Skylent&quot;, &quot;we&quot;, &quot;us&quot;) collects, uses, stores and shares
        personal information when you use{" "}
        <a href="https://www.skylent.live" className="text-[#ff8068] hover:text-white">
          www.skylent.live
        </a>
        , related subdomains, and our learning products (the &quot;Services&quot;).
      </p>
      <p>
        By using the Services you agree to this policy. If you do not agree, please do not use
        the Services. For questions, contact{" "}
        <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
          {SUPPORT}
        </a>
        .
      </p>

      <LegalSection title="1. Who this policy applies to">
        <LegalList
          items={[
            "Website visitors and webinar registrants",
            "Self-serve learners and certificate course students",
            "College / institution users (students, faculty, admins) on our LMS",
            "People who contact us or sign in with Google",
          ]}
        />
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <p>
          <strong className="text-white/90">Account & identity:</strong> name, email address,
          phone number, password (stored as a secure hash), role, organisation or college
          affiliation when applicable.
        </p>
        <p>
          <strong className="text-white/90">Google Sign-In:</strong> when you choose Google, we
          receive a verified Google ID, email, name and profile picture from Google (as permitted
          by your Google account and Google&apos;s policies). We store a Google account identifier
          to recognise you on later visits. We do not receive your Google password.
        </p>
        <p>
          <strong className="text-white/90">Webinar & registration:</strong> college name,
          graduation year, current status, and marketing/UTM parameters if present in the URL.
        </p>
        <p>
          <strong className="text-white/90">OTP verification:</strong> mobile number and email used
          to send one-time codes via SMS and/or email providers.
        </p>
        <p>
          <strong className="text-white/90">Payments:</strong> amount, currency, payment status,
          provider reference IDs (e.g. Instamojo / Razorpay). Card or UPI details are processed by
          the payment provider; we do not store full card numbers.
        </p>
        <p>
          <strong className="text-white/90">Learning & platform data:</strong> course progress,
          assignments, attendance, certificates, wallet credits related to webinars, and support
          messages you send us.
        </p>
        <p>
          <strong className="text-white/90">Technical data:</strong> IP address, browser type,
          device information, cookies or local storage tokens needed for login sessions, and
          basic server logs for security and reliability.
        </p>
      </LegalSection>

      <LegalSection title="3. How we use information">
        <LegalList
          items={[
            "Create and secure your account (including Google Sign-In)",
            "Register you for webinars and deliver join links after payment",
            "Verify phone/email with OTP",
            "Process payments and issue receipts/references",
            "Provide LMS learning, certificates and organisation admin tools",
            "Credit and unlock wallet balances linked to webinar attendance rules",
            "Send transactional messages (OTP, payment, enrolment, important service notices)",
            "Prevent fraud, abuse and unauthorised access",
            "Improve the product and measure reliability (aggregated/analytics where used)",
            "Comply with law and enforce our Terms",
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Legal bases (where applicable)">
        <p>
          Depending on your location, we process data based on: contract performance (providing
          the Services you request), legitimate interests (security, product improvement),
          consent (e.g. optional marketing if we offer it), and legal obligations.
        </p>
      </LegalSection>

      <LegalSection title="5. Google user data">
        <p>
          Our use of information received from Google APIs adheres to the{" "}
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            className="text-[#ff8068] hover:text-white"
            target="_blank"
            rel="noreferrer"
          >
            Google API Services User Data Policy
          </a>
          , including the Limited Use requirements.
        </p>
        <p>
          We use Google Sign-In data only to authenticate you, create or link your Skylent
          account, personalise your profile, and keep you signed in. We do not sell Google user
          data. We do not use Google user data for advertising. We do not allow humans to read
          Google user data except with your consent, for security/compliance, or as required by
          law.
        </p>
      </LegalSection>

      <LegalSection title="6. Sharing of information">
        <p>We may share data with:</p>
        <LegalList
          items={[
            "Infrastructure providers (hosting, database) that process data on our instructions",
            "Email providers (e.g. Resend) to deliver OTPs and transactional mail",
            "SMS providers (e.g. MSG91) to deliver OTP SMS",
            "Payment gateways (e.g. Instamojo, Razorpay) to complete transactions",
            "Your institution or organisation admins if you use a college LMS account",
            "Professional advisors or authorities when required by law",
          ]}
        />
        <p>We do not sell your personal information.</p>
      </LegalSection>

      <LegalSection title="7. Cookies and local storage">
        <p>
          We use essential cookies/local storage for authentication tokens and session
          continuity. These are required for login and security. We may use similar technologies
          for basic site preferences. You can clear storage in your browser; doing so will sign
          you out.
        </p>
      </LegalSection>

      <LegalSection title="8. Data retention">
        <p>
          We keep account and learning records while your account is active and as needed for
          legal, tax, dispute and security purposes. OTP codes are short-lived. Payment records
          are retained as required for financial and compliance reasons. You may request
          deletion of account data subject to legal holds and institutional requirements.
        </p>
      </LegalSection>

      <LegalSection title="9. Security">
        <p>
          We use industry-standard measures such as HTTPS, hashed passwords, access controls and
          server-side session tokens. No method of transmission or storage is 100% secure; please
          use a strong unique password and protect your devices.
        </p>
      </LegalSection>

      <LegalSection title="10. Children">
        <p>
          The Services are directed to learners and institutions. If you believe a child has
          provided personal data without appropriate consent, contact us and we will take
          reasonable steps to delete it where required.
        </p>
      </LegalSection>

      <LegalSection title="11. Your rights">
        <p>
          Subject to applicable law, you may request access, correction, deletion, or restriction
          of your personal data, or object to certain processing. Contact{" "}
          <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
            {SUPPORT}
          </a>
          . You may also close your account where the product allows, or ask us to deactivate it.
        </p>
      </LegalSection>

      <LegalSection title="12. International transfers">
        <p>
          Our infrastructure may process data in India and/or other countries where our providers
          operate. Where required, we use appropriate safeguards for cross-border transfers.
        </p>
      </LegalSection>

      <LegalSection title="13. Changes">
        <p>
          We may update this policy from time to time. The &quot;Last updated&quot; date at the
          top will change. Continued use of the Services after changes means you accept the
          updated policy where permitted by law.
        </p>
      </LegalSection>

      <LegalSection title="14. Contact">
        <p>
          {COMPANY}
          <br />
          Email:{" "}
          <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
            {SUPPORT}
          </a>
          <br />
          Website:{" "}
          <a href="https://www.skylent.live/contact" className="text-[#ff8068] hover:text-white">
            Contact form
          </a>
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
