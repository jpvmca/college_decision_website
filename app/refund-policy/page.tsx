import type { Metadata } from 'next';
import Link from 'next/link';
import { ReceiptText } from 'lucide-react';

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: 'Refund Policy',
  description: 'Refund Policy for college credit purchases and lead unlocks on CollegeDecision.in.',
  alternates: { canonical: '/refund-policy' }
};

/** #75 Refund policy for college credit purchases (the only new legal page, D6). */
export default function RefundPolicyPage() {
  return <main className="section ls-page"><div className="wrap">
    <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><span aria-current="page">Refund Policy</span></nav>
    <section className="ls-hero">
      <div className="ls-hero-inner is-solo">
        <div className="ls-hero-copy">
          <span className="ls-kicker"><ReceiptText size={15} aria-hidden="true" /> Legal information</span>
          <h1>Refund Policy</h1>
          <p>This policy explains how payments for college credits and refunds for student lead unlocks work in the CollegeDecision.in college panel. It applies only to colleges that buy credits; students never pay to use CollegeDecision.in.</p>
        </div>
      </div>
    </section>
    <div className="ls-prose">
    <p className="ls-date">Last updated: 11 December 2026</p>
    <h2>Credits and payments</h2>
    <ul>
      <li>Colleges buy credit packages from the <strong>Buy credits</strong> page of the college panel. Prices are shown in Indian rupees and the amount you pay is exactly the price shown for the package.</li>
      <li>Payments are processed by Razorpay. We do not see or store your card, UPI or bank login details.</li>
      <li>Credits are added to your college wallet only after the payment is confirmed. A payment receipt is available in the purchase history and is also sent by email.</li>
      <li>Credits are used only to unlock student leads in the college panel. They have no cash value and cannot be transferred to another college or account.</li>
    </ul>
    <h2>When a payment is refunded</h2>
    <ul>
      <li><strong>Money deducted but no credits added:</strong> most payments are confirmed automatically within a few minutes. If a payment is still not confirmed, write to us with the payment ID; we will either add the credits or refund the full amount to the original payment method.</li>
      <li><strong>Charged twice for the same order:</strong> the duplicate amount is refunded in full to the original payment method.</li>
      <li><strong>Failed or cancelled payments:</strong> if the payment window shows a failure, no credits are added. Any amount held by your bank is released by the bank or refunded by Razorpay.</li>
    </ul>
    <p>Refunds of payments go back to the original payment method. Banks usually take 5 to 7 working days to show the amount after the refund is issued.</p>
    <h2>Purchased credits</h2>
    <p>Credits that have been added to your wallet are generally not refundable as money. If a full purchase is refunded to you (for example after a billing error), the credits from that purchase are removed from your wallet. If some of those credits have already been used, we will contact you to settle the difference.</p>
    <h2>Invalid student leads</h2>
    <p>If an unlocked lead is invalid (for example a wrong or unreachable number, or a duplicate), use <strong>Report invalid lead</strong> on the Unlocked Leads page within the reporting window shown there. Our team reviews every request:</p>
    <ul>
      <li>If approved, the exact credits charged for that unlock are returned to your wallet and the lead is marked <strong>Refunded</strong>.</li>
      <li>If rejected, you will see our note in the panel and no credits are returned.</li>
    </ul>
    <p>Lead refunds are always made as credits, not as money.</p>
    <h2>How to ask for a refund</h2>
    <p>Raise a request from <strong>Support</strong> in the college panel or email <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a> with your college name, order number (for example CD-ORD-000123) and payment ID.</p>
    <h2>Related policies</h2>
    <p>Please also read our <Link href="/terms-and-conditions">Terms and Conditions</Link> and <Link href="/privacy-policy">Privacy Policy</Link>.</p>
    </div>
  </div></main>;
}
