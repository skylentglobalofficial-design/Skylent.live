import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { siteContent } from "@/data/siteContent";

const SUPPORT = siteContent.brand.email || "support@skylent.live";
const PRIVACY_EMAIL = "privacy@skylent.live";
const COMPANY = "Skylent Global Private Limited";
const CIN = "U85500OD2026PTC054165";
const ADDRESS =
  siteContent.brand.address?.trim() ||
  "Registered office: Odisha, India (full address available on request via support)";

export default function PrivacyPolicy() {
  return (
    <LegalDocument
      title="Privacy Policy"
      description="How Skylent Global Private Limited collects, uses, stores and protects personal data on Skylent.live."
      path="/privacy"
      lastUpdated="31 July 2026"
    >
      <p>
        This Privacy Policy explains how{" "}
        <strong className="text-white/90">{COMPANY}</strong> (&quot;Skylent&quot;,
        &quot;we&quot;, &quot;us&quot; or &quot;our&quot;) collects, uses, stores, discloses
        and protects personal data when a person visits Skylent.live, creates an account,
        purchases or accesses a course, attends a class, takes an assessment, applies for a
        programme, communicates with us, or otherwise uses our learning platform and related
        services (collectively, the &quot;Services&quot;).
      </p>
      <p>
        By using the Services, you acknowledge this Privacy Policy. Where consent is the legal
        basis for processing, we will seek consent through a clear affirmative action and allow
        it to be withdrawn, subject to legal and contractual consequences explained at the time.
      </p>

      <LegalSection title="1. Scope">
        <p>
          This Policy applies to personal data processed in connection with{" "}
          <a
            href="https://www.skylent.live"
            className="text-[#ff8068] hover:text-white"
          >
            Skylent.live
          </a>
          , related subdomains, learner accounts, programmes, webinars, assessments,
          certificates and support channels operated by Skylent.
        </p>
      </LegalSection>

      <LegalSection title="2. Personal data we may collect">
        <p>Depending on how you use the Services, we may collect:</p>
        <LegalList
          items={[
            "Identity and profile data: name, photograph, date of birth or age, gender where voluntarily provided, student or applicant ID, educational background, institution, course, batch and career interests.",
            "Contact data: email address, mobile number, postal address and emergency or parent/guardian contact where applicable.",
            "Account and authentication data: username, encrypted or hashed credentials, login records, device identifiers, session information, account status and security events.",
            "Learning and performance data: enrolments, attendance, class participation, progress, watch history, assignments, projects, quiz and examination responses, scores, certificates, feedback and instructor interactions.",
            "Application and verification data: resume, academic records, identity or eligibility documents and information submitted for admissions, internships, placements, scholarships or certificates.",
            "Payment and transaction data: order details, amount, payment status, invoices, refunds and limited payment references. Card, bank or UPI credentials may be collected and processed directly by authorised payment providers; we do not intentionally store complete card details, CVV or UPI PIN.",
            "Communications: support tickets, emails, calls, chat messages, survey responses, complaints and grievance records.",
            "Technical and usage data: IP address, browser, operating system, device type, approximate location derived from IP, pages viewed, clicks, referral source, cookies, crash reports and diagnostic logs.",
            "Integrity and anti-piracy data: concurrent sessions, device changes, unusual download or streaming activity, watermark identifiers, shared links, unauthorised distribution reports and investigation records.",
            "Information from partners: training partners, colleges, universities, instructors, employers, assessment providers or referral partners, where permitted by law and relevant to the Services.",
          ]}
        />
        <p className="mt-3">
          Please do not submit highly sensitive or unnecessary information in free-text fields.
        </p>
      </LegalSection>

      <LegalSection title="3. How we use personal data">
        <p>We may use personal data to:</p>
        <LegalList
          items={[
            "create, authenticate, administer and secure accounts;",
            "process enrolments, applications, payments, refunds and invoices;",
            "deliver live and recorded classes, course materials, assessments, feedback, certificates and learner support;",
            "track attendance, progress, academic integrity and eligibility for certificates or opportunities;",
            "communicate service notices, schedules, updates, security alerts and support responses;",
            "provide relevant course, event or programme communications where permitted, and honour opt-out choices for promotional messages;",
            "operate placements, internships, mentorships or partner programmes when the learner has applied, requested participation or otherwise been properly informed;",
            "personalise learning, improve content, analyse platform performance and develop new features;",
            "detect, investigate and prevent fraud, account sharing, cheating, piracy, abuse, security incidents and violations of our Terms;",
            "enforce our agreements, protect learners, instructors, partners and our intellectual property, and establish or defend legal claims;",
            "comply with applicable laws, lawful requests, audits, accounting and regulatory obligations; and",
            "create aggregated or de-identified analytics that do not reasonably identify an individual.",
          ]}
        />
        <p className="mt-3">
          We will not use personal data for a new incompatible purpose without providing
          appropriate notice and, where required, obtaining consent.
        </p>
      </LegalSection>

      <LegalSection title="4. Cookies and similar technologies">
        <p>
          We may use essential cookies for login, security, preferences and core platform
          functionality. With appropriate notice or choice where required, we may also use
          analytics or marketing technologies to understand usage and measure campaigns. You may
          control non-essential cookies through available consent controls or browser settings,
          but blocking essential cookies may prevent parts of the Services from working.
        </p>
      </LegalSection>

      <LegalSection title="5. How we share personal data">
        <p>We may share the minimum necessary data with:</p>
        <LegalList
          items={[
            "cloud hosting, content-delivery, communications, customer-support, analytics, security and software service providers acting under contractual restrictions;",
            "payment gateways, banks and billing providers to process transactions and prevent fraud;",
            "instructors, evaluators and authorised team members who need access to deliver the Services;",
            "colleges, universities, certification bodies, training partners or employers when necessary for a programme, certificate, placement or opportunity for which the learner has enrolled, applied or been properly informed;",
            "professional advisers, auditors, insurers and authorities where legally required or reasonably necessary to protect rights and safety;",
            "a successor entity in a merger, financing, acquisition, restructuring or sale, subject to applicable safeguards; and",
            "other parties when the learner gives specific consent.",
          ]}
        />
        <p className="mt-3">
          We do not sell personal data for money. We do not permit service providers to use
          learner data for their own unrelated marketing.
        </p>
      </LegalSection>

      <LegalSection title="6. International processing">
        <p>
          Some service providers may process data outside India. Where this occurs, we will take
          reasonable steps to use contractual and security safeguards and comply with restrictions
          or requirements applicable under Indian law.
        </p>
      </LegalSection>

      <LegalSection title="7. Retention">
        <p>
          We retain personal data only for as long as reasonably necessary for the stated
          purposes, including delivery of Services, maintenance of academic and certificate
          records, fraud and piracy prevention, dispute resolution, accounting and legal
          compliance. Retention periods may vary by data type. When data is no longer required, we
          will delete, anonymise or securely isolate it, unless retention is required by law or
          necessary for a legal claim.
        </p>
        <p>
          Closing an account does not necessarily require immediate deletion of transaction,
          certificate, security, anti-piracy or legal records. We will explain any material
          retention that applies when responding to a valid deletion request.
        </p>
      </LegalSection>

      <LegalSection title="8. Security">
        <p>
          We use reasonable administrative, technical and organisational safeguards appropriate
          to the nature of the data, such as access controls, authentication, encryption in
          transit where supported, logging, backups, vendor controls and incident-response
          procedures. No online system is completely secure. Users must keep credentials
          confidential, use secure devices and notify us promptly of suspected unauthorised
          access.
        </p>
        <p>
          If a personal-data breach occurs, we will assess and respond to it and provide
          notifications to affected individuals and authorities when required by applicable law.
        </p>
      </LegalSection>

      <LegalSection title="9. Your choices and rights">
        <p>
          Subject to applicable law and verification of identity, you may request:
        </p>
        <LegalList
          items={[
            "information about the personal data being processed and relevant sharing;",
            "correction, completion or updating of inaccurate or incomplete data;",
            "erasure of data that is no longer required, subject to lawful retention;",
            "withdrawal of consent where processing is based on consent;",
            "cessation of optional promotional communications; and",
            "grievance redressal concerning our handling of personal data.",
          ]}
        />
        <p className="mt-3">
          Withdrawal of consent does not affect processing already lawfully completed and may
          prevent us from providing a feature that requires the relevant data. To make a request,
          contact the Grievance Officer using the details below. We may ask for reasonable
          verification and will respond within the period required by applicable law.
        </p>
      </LegalSection>

      <LegalSection title="10. Children and learners under 18">
        <p>
          If a learner is under 18, a parent or lawful guardian must review and accept the
          applicable terms and provide verifiable consent where required before the child&apos;s
          personal data is processed. We will not knowingly undertake tracking or behavioural
          monitoring of children or targeted advertising directed at children where prohibited by
          applicable law. Parents or guardians may contact us to exercise applicable rights on
          behalf of the child.
        </p>
        <p>
          If we learn that a child&apos;s personal data was collected without required
          authorisation, we will take reasonable steps to restrict or delete it, subject to law
          and safety requirements.
        </p>
      </LegalSection>

      <LegalSection title="11. Third-party links and integrations">
        <p>
          The Services may contain links to or integrations with third-party websites,
          video-conferencing tools, payment providers or learning resources. Their privacy
          practices are governed by their own policies. Skylent is not responsible for a third
          party&apos;s independent processing, and users should review the relevant notices before
          providing data.
        </p>
      </LegalSection>

      <LegalSection title="12. Changes to this Privacy Policy">
        <p>
          We may update this Policy to reflect changes in law, technology or our Services. The
          revised version will be posted with a new &quot;Last updated&quot; date. Where a change
          materially affects users&apos; rights or our use of personal data, we will provide
          additional notice or seek consent when required.
        </p>
      </LegalSection>

      <LegalSection title="13. Contact and grievance redressal">
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-white/75">
          <p>
            <strong className="text-white/90">Company:</strong> {COMPANY}
          </p>
          <p>
            <strong className="text-white/90">CIN:</strong> {CIN}
          </p>
          <p>
            <strong className="text-white/90">Grievance Officer / Data Protection Contact:</strong>{" "}
            Data Protection Desk
          </p>
          <p>
            <strong className="text-white/90">Email:</strong>{" "}
            <a href={`mailto:${PRIVACY_EMAIL}`} className="text-[#ff8068] hover:text-white">
              {PRIVACY_EMAIL}
            </a>
          </p>
          <p>
            <strong className="text-white/90">Support:</strong>{" "}
            <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
              {SUPPORT}
            </a>
          </p>
          <p>
            <strong className="text-white/90">Postal address:</strong> {ADDRESS}
          </p>
        </div>
        <p className="mt-3">
          Please use the subject line{" "}
          <strong className="text-white/90">&quot;Privacy Request - Skylent.live&quot;</strong>{" "}
          and describe the account and request without sending passwords, OTPs, CVV, UPI PINs or
          unnecessary identity documents.
        </p>
      </LegalSection>
    </LegalDocument>
  );
}
