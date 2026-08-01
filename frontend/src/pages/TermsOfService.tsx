import LegalDocument, { LegalList, LegalSection } from "@/components/LegalDocument";
import { siteContent } from "@/data/siteContent";

const SUPPORT = siteContent.brand.email || "support@skylent.live";
const LEGAL_EMAIL = "legal@skylent.live";
const COMPANY = "Skylent Global Private Limited";
const CIN = "U85500OD2026PTC054165";
const ADDRESS =
  siteContent.brand.address?.trim() ||
  "Registered office: Odisha, India (full address available on request via support)";
const JURISDICTION = "Odisha, India";

export default function TermsOfService() {
  return (
    <LegalDocument
      title="Terms and Conditions"
      description="Terms governing use of Skylent.live, learning programmes, accounts and related services."
      path="/terms"
      lastUpdated="31 July 2026"
    >
      <p>
        These Terms and Conditions (&quot;Terms&quot;) form a binding agreement between you and{" "}
        <strong className="text-white/90">{COMPANY}</strong> concerning your access to
        Skylent.live and the Services. By creating an account, purchasing or accessing a
        programme, clicking acceptance, or using the Services, you agree to these Terms and the{" "}
        <a href="/privacy" className="text-[#ff8068] hover:text-white">
          Privacy Policy
        </a>
        .
      </p>

      <LegalSection title="1. Acceptance and eligibility">
        <p>
          If you are under 18, you may use the Services only with the involvement and valid
          consent of a parent or lawful guardian. The parent or guardian is responsible for the
          minor&apos;s use of the Services and compliance with these Terms.
        </p>
        <p>
          If you use the Services for an organisation, you confirm that you have authority to
          bind it. If you do not agree, do not access or use the Services.
        </p>
      </LegalSection>

      <LegalSection title="2. Accounts and access">
        <LegalList
          items={[
            "Provide accurate, current and complete information and keep it updated.",
            "Each learner account is personal to the registered user unless a written institutional plan expressly permits otherwise.",
            "You must not share, sell, rent, transfer or expose your credentials, OTPs, session links or paid access to another person.",
            "You are responsible for activity through your account except to the extent caused by Skylent's own breach or failure.",
            "Notify us immediately if you suspect unauthorised access. We may require password reset, identity verification, device re-authorisation or other reasonable security steps.",
            "We may set reasonable limits on registered devices, concurrent sessions, downloads and access duration and may update such controls to protect platform security and licensed content.",
          ]}
        />
      </LegalSection>

      <LegalSection title="3. Course access and educational nature">
        <p>
          Course descriptions, schedules, instructors, modules, assessments and availability may
          be updated for academic, operational, legal or quality reasons. We will take reasonable
          steps to avoid materially reducing a paid programme and will communicate significant
          changes when practicable.
        </p>
        <p>
          Unless expressly stated in writing, enrolment does not guarantee employment, internship,
          admission, salary, promotion, examination success, university credit, government
          recognition or any specific outcome. Results depend on participation, performance,
          eligibility, market conditions and third-party decisions.
        </p>
        <p>
          Certificates may be subject to identity verification, attendance, assessment, fee,
          conduct and completion requirements. We may withhold or revoke a certificate obtained
          through impersonation, cheating, falsified records, piracy or other material misconduct,
          after reasonable review.
        </p>
      </LegalSection>

      <LegalSection title="4. Fees, payments, taxes and refunds">
        <p>
          Prices, instalments, taxes, access periods and inclusions will be displayed or
          communicated before purchase. You authorise the applicable payment provider to process
          the selected transaction. You are responsible for accurate billing information and
          timely instalments.
        </p>
        <p>
          Refund, cancellation, deferment and transfer eligibility will be governed by the{" "}
          <a href="/refunds" className="text-[#ff8068] hover:text-white">
            Refund Policy
          </a>{" "}
          clearly displayed for the specific course or order at the time of purchase, along with
          mandatory rights under applicable law. Where no special course policy is displayed,
          contact support promptly; requests will be assessed against service usage, course
          commencement, digital-content access, costs already incurred and applicable consumer
          law. Nothing in these Terms removes a non-waivable statutory right.
        </p>
        <p>
          Chargebacks or payment disputes made fraudulently may result in temporary restriction
          while the matter is investigated. Genuine billing errors should be reported to support
          first where practicable.
        </p>
      </LegalSection>

      <LegalSection title="5. Limited licence">
        <p>
          Subject to payment and compliance with these Terms, Skylent grants the registered
          learner a limited, personal, revocable, non-exclusive, non-transferable licence to
          access the purchased or assigned content for private learning during the stated access
          period. No ownership or intellectual-property right is transferred.
        </p>
        <p>
          Downloaded materials, if enabled, remain licensed—not sold—and may carry visible or
          forensic identifiers linked to the learner&apos;s account.
        </p>
      </LegalSection>

      <LegalSection title="6. Strict anti-piracy and account-sharing policy">
        <p>You must not, without prior written permission:</p>
        <LegalList
          items={[
            "screen-record, audio-record, photograph, copy, download through unauthorised means, reproduce or capture live classes, recorded videos, question banks, assignments, source files, notes, slides or platform content;",
            "upload, publish, broadcast, transmit, forward, resell, rent, sublicense, mirror or distribute any content through Telegram, WhatsApp, YouTube, social media, websites, drives, torrents, groups, marketplaces or any other channel;",
            "share credentials, OTPs, private class links, access tokens, downloadable files or paid content with another person;",
            "remove, hide, crop, blur, alter or bypass a watermark, copyright notice, access restriction, digital-rights control or anti-capture mechanism;",
            "scrape, crawl, bulk-download, reverse engineer, decompile, probe or interfere with the platform except where a non-waivable law expressly permits it;",
            "use bots, emulators, unauthorised browser extensions, scripts or other tools to extract content or defeat access controls;",
            "sell or claim Skylent content as your own, use it to operate a competing course or train an AI/model without written permission; or",
            "help, encourage or knowingly enable any of the above.",
          ]}
        />
        <p className="mt-3">
          <strong className="text-white/90">Enforcement:</strong> If we reasonably detect or
          receive credible evidence of piracy, credential sharing, circumvention or unauthorised
          distribution, we may immediately restrict access to prevent continuing harm while we
          investigate. Where the violation is confirmed or the evidence reasonably demonstrates a
          serious breach, Skylent may permanently ban the account, revoke course access and
          certificates associated with misconduct, preserve relevant evidence, issue takedown
          notices, notify affected rights holders or institutional partners, and pursue available
          civil or criminal remedies. Except where required by law or expressly approved by
          Skylent, a ban for confirmed piracy or deliberate account sharing will not entitle the
          user to a refund.
        </p>
        <p>
          An enforcement decision will consider available evidence, severity, recurrence and risk.
          A user who believes an action was taken in error may submit one appeal with supporting
          information to{" "}
          <a href={`mailto:${LEGAL_EMAIL}`} className="text-[#ff8068] hover:text-white">
            {LEGAL_EMAIL}
          </a>{" "}
          within 7 days of notice. Skylent may keep access restricted during review.
        </p>
      </LegalSection>

      <LegalSection title="7. Academic integrity and acceptable use">
        <p>
          You must not impersonate another person, arrange proxy attendance or assessments, cheat,
          plagiarise, falsify documents, manipulate results, harass others, post unlawful or
          harmful content, introduce malware, overload systems, probe vulnerabilities without
          written authorisation, or use the Services in a way that violates law or another
          person&apos;s rights.
        </p>
        <p>
          Learner submissions must be owned by the learner or lawfully usable. You grant Skylent a
          limited licence to host, reproduce and review submissions only as necessary to provide,
          assess, secure and improve the Services, unless separate written terms say otherwise.
          You retain ownership of your original work.
        </p>
      </LegalSection>

      <LegalSection title="8. Communications and learner conduct">
        <p>
          Operational communications about classes, payments, security, certificates and account
          administration are part of the Services. Promotional communications will be sent only as
          permitted, and available opt-out methods will be honoured.
        </p>
        <p>
          Learners must behave respectfully toward instructors, staff and other learners. Threats,
          discrimination, sexual harassment, targeted abuse, doxxing or repeated disruption may
          result in removal from a session, suspension or termination after appropriate review.
          Immediate restriction may be used where necessary for safety.
        </p>
      </LegalSection>

      <LegalSection title="9. Intellectual property and reports">
        <p>
          Skylent and its licensors retain all rights in the platform, brand, logos, software,
          course structure, recordings, graphics, assessments, question banks, documents and other
          content. Third-party content remains owned by its respective rights holder.
        </p>
        <p>
          To report suspected infringement, send the URL, description of the work, basis of
          ownership or authority, location of the allegedly infringing material, contact details
          and a good-faith declaration to{" "}
          <a href={`mailto:${LEGAL_EMAIL}`} className="text-[#ff8068] hover:text-white">
            {LEGAL_EMAIL}
          </a>
          . False or abusive reports may lead to action under applicable law.
        </p>
      </LegalSection>

      <LegalSection title="10. Third-party services">
        <p>
          We may use or link to third-party tools for payments, video classes, certification,
          communications or content. Their separate terms may apply. Skylent is not responsible for
          an independent third party&apos;s services, decisions or outages, but this does not
          limit responsibility that cannot lawfully be excluded.
        </p>
      </LegalSection>

      <LegalSection title="11. Suspension and termination">
        <p>
          We may restrict, suspend or terminate access where reasonably necessary because of
          non-payment, security risk, suspected fraud, material breach, piracy, account sharing,
          academic misconduct, unlawful conduct or risk to other users or the platform. Temporary
          restriction may occur without advance notice where delay could enable harm. For less
          urgent breaches, we may provide notice or an opportunity to cure when reasonable.
        </p>
        <p>
          On termination, the licence to use the Services ends. Provisions concerning fees due,
          intellectual property, investigations, disclaimers, liability, disputes and other terms
          that by nature should survive will continue. Termination does not erase statutory rights
          or obligations accrued before termination.
        </p>
      </LegalSection>

      <LegalSection title="12. Platform availability and changes">
        <p>
          We aim to maintain reliable access but do not guarantee uninterrupted or error-free
          operation. Maintenance, internet failures, cyber incidents, third-party outages or events
          outside reasonable control may affect availability. We may modify or discontinue
          features, but will take reasonable steps concerning materially affected paid access,
          consistent with applicable law.
        </p>
      </LegalSection>

      <LegalSection title="13. Disclaimers">
        <p>
          The Services are provided for education, skill development and related support. To the
          maximum extent permitted by law, content is provided on an &quot;as available&quot; basis
          and general information should not be treated as professional legal, medical, investment
          or other regulated advice. We do not exclude warranties, duties or consumer rights that
          cannot lawfully be excluded.
        </p>
      </LegalSection>

      <LegalSection title="14. Limitation of liability">
        <p>
          To the maximum extent permitted by law, Skylent will not be liable for indirect,
          incidental, special, punitive or consequential loss, or loss of profit, opportunity or
          data, arising from use of the Services. Skylent&apos;s aggregate contractual liability
          for a claim relating to a paid course will ordinarily not exceed the amount actually paid
          by the claimant for that course during the 12 months preceding the event giving rise to
          the claim.
        </p>
        <p>
          This limitation does not apply to fraud, wilful misconduct, breach of confidentiality or
          data-protection obligations where liability cannot be limited, personal injury caused by
          negligence, statutory consumer remedies, or any other liability that applicable law does
          not allow to be excluded or limited.
        </p>
      </LegalSection>

      <LegalSection title="15. Indemnity">
        <p>
          To the extent permitted by law, you will indemnify Skylent against third-party claims,
          losses and reasonable costs arising directly from your deliberate unlawful conduct,
          infringement of intellectual property, piracy, unauthorised distribution, credential
          sale or material breach of these Terms. This clause does not require indemnification for
          Skylent&apos;s own negligence, breach or unlawful conduct.
        </p>
      </LegalSection>

      <LegalSection title="16. Governing law and disputes">
        <p>
          These Terms are governed by the laws of India. Before filing a claim, the parties should
          attempt in good faith to resolve the dispute through written notice and discussion for at
          least 30 days, except where urgent injunctive or protective relief is required.
        </p>
        <p>
          Subject to non-waivable consumer rights and the jurisdiction of statutory forums, courts
          at <strong className="text-white/90">{JURISDICTION}</strong> will have jurisdiction.
          Nothing here prevents a consumer from approaching a legally competent consumer commission
          or other statutory authority.
        </p>
      </LegalSection>

      <LegalSection title="17. Changes to these Terms">
        <p>
          We may update these Terms for legal, security, operational or service changes. Updated
          Terms will be posted with a revised date. Material changes affecting existing paid access
          will receive reasonable notice where practicable and will not be applied retroactively in
          a way prohibited by law. Continued use after the effective date constitutes acceptance
          where legally valid.
        </p>
      </LegalSection>

      <LegalSection title="18. General terms">
        <p>
          If a provision is held unenforceable, it will be limited or removed only to the minimum
          necessary, and the remaining provisions will continue. A delay in enforcement is not a
          waiver. You may not assign your account or rights without written consent. Skylent may
          assign this agreement as part of a lawful restructuring, merger or transfer of business,
          subject to applicable rights and notice requirements. These Terms, the Privacy Policy, the
          specific order page and any written programme-specific terms form the agreement for the
          Services.
        </p>
      </LegalSection>

      <LegalSection title="19. Contact">
        <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-white/75">
          <p>
            <strong className="text-white/90">{COMPANY}</strong>
          </p>
          <p>
            <strong className="text-white/90">CIN:</strong> {CIN}
          </p>
          <p>
            <strong className="text-white/90">Registered office:</strong> {ADDRESS}
          </p>
          <p>
            <strong className="text-white/90">Support:</strong>{" "}
            <a href={`mailto:${SUPPORT}`} className="text-[#ff8068] hover:text-white">
              {SUPPORT}
            </a>
          </p>
          <p>
            <strong className="text-white/90">Legal / anti-piracy reports:</strong>{" "}
            <a href={`mailto:${LEGAL_EMAIL}`} className="text-[#ff8068] hover:text-white">
              {LEGAL_EMAIL}
            </a>
          </p>
          <p>
            <strong className="text-white/90">Grievance Officer:</strong> Data Protection Desk —{" "}
            <a
              href="mailto:privacy@skylent.live"
              className="text-[#ff8068] hover:text-white"
            >
              privacy@skylent.live
            </a>
          </p>
        </div>
      </LegalSection>
    </LegalDocument>
  );
}
