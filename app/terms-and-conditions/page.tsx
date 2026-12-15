import type { Metadata } from 'next';
import Link from 'next/link';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: 'Terms and Conditions',
  description: 'Read the Terms and Conditions for using CollegeDecision.in college research guides and website services.',
  alternates: { canonical: '/terms-and-conditions' }
};

export default function TermsPage() {
  return <main className="section ls-page"><div className="wrap">
    <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><span aria-current="page">Terms and Conditions</span></nav>
    <section className="ls-hero">
      <div className="ls-hero-inner is-solo">
        <div className="ls-hero-copy">
          <span className="ls-kicker"><FileText size={15} aria-hidden="true" /> Legal information</span>
          <h1>Terms and Conditions</h1>
          <p>By using CollegeDecision.in, you agree to use the website responsibly and to read these terms. If you do not agree, please do not use the website.</p>
        </div>
      </div>
    </section>
    <div className="ls-prose">
    <p className="ls-date">Last updated: 11 December 2026</p>
    <h2>Purpose of the website</h2>
    <p>CollegeDecision.in provides college and course research material to help students compare options. It is not an educational institution, admission authority, counselling service, employment agency or legal adviser.</p>
    <h2>Use of our content</h2>
    <p>You may read and share links to our pages for personal, non-commercial research. Do not copy, republish, scrape, sell or present our original explanations as your own without written permission. Official college names, course names and factual figures may belong to their respective owners.</p>
    <h2>Copyright concerns</h2>
    <p>If you believe content on CollegeDecision.in infringes your copyright, email <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a> with the original work, the page URL, an explanation of the concern and your contact details. We may remove or restrict access to material while a good-faith complaint is reviewed.</p>
    <h2>Accuracy and changes</h2>
    <p>We work to present useful, source-aware information, but college fees, eligibility, seats, exams, placements and admission rules can change. We may correct, update, remove or reorganise content without notice. Always confirm important details with the institution’s current official notice.</p>
    <h2>Acceptable use</h2>
    <ul><li>Do not use the website to mislead applicants or impersonate an institution.</li><li>Do not interfere with website security, availability or access controls.</li><li>Do not submit unlawful, abusive, deceptive or confidential material.</li><li>Do not use automated requests in a way that overloads the service.</li></ul>
    <h2>Student registration</h2>
    <p>When you submit the student registration form, you confirm that the details are your own and correct, and you agree that colleges on CollegeDecision.in that offer your chosen course may contact you about admission by phone, SMS, WhatsApp or email, as described in our <Link prefetch={false} href="/privacy-policy">Privacy Policy</Link>. Mobile number verification by OTP is optional. You can ask us at any time to stop sharing your enquiry or to delete your data.</p>
    <h2>College panel, credits and student leads</h2>
    <p>These terms apply to colleges and their representatives who use the college panel.</p>
    <ul><li><strong>Accounts:</strong> only authorised representatives of a college may claim and manage its page. You are responsible for activity under your sign-in.</li><li><strong>Credits:</strong> credits are bought in packages from the Buy credits page. Prices are in Indian rupees and you pay exactly the price shown at checkout. Credits are added after the payment is confirmed, are used only to unlock student leads, have no cash value and cannot be transferred. Payments and refunds follow our <Link prefetch={false} href="/refund-policy">Refund Policy</Link>.</li><li><strong>Lead prices and offers:</strong> the credits needed to unlock a lead are shown before you confirm. Prices can differ by lead type and by whether the student&apos;s mobile number is verified, and may be reduced by an offer for a limited period. The price shown when you unlock is the price charged.</li><li><strong>Use of student details:</strong> details from unlocked leads may be used only to contact that student about admission to your own college. You must not sell, share or publish them, add them to unrelated marketing lists, or keep contacting a student who asks you to stop. You must follow applicable data protection and telecom rules, including Do Not Disturb preferences.</li><li><strong>Lead quality:</strong> students provide their own details and we cannot guarantee admissions or responses. Invalid leads can be reported for review within the window shown in the panel; approved requests are refunded as credits.</li><li><strong>Suspension:</strong> we may freeze a wallet or suspend panel access if these terms are misused, for example for misuse of student details or payment fraud.</li></ul>
    <h2>External links</h2>
    <p>Our pages may link to official college websites or other external resources. We do not control those websites and are not responsible for their content, availability, privacy practices or decisions.</p>
    <h2>Limitation of liability</h2>
    <p>To the extent permitted by law, CollegeDecision.in is not responsible for loss arising from reliance on incomplete, outdated or incorrectly interpreted information, or from an admission, financial or career decision made using the website.</p>
    <h2>Contact</h2>
    <p>Questions about these terms can be sent to <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a>.</p>
    </div>
  </div></main>;
}
