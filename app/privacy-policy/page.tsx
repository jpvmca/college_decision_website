import type { Metadata } from 'next';
import Link from 'next/link';
import { Shield } from 'lucide-react';

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: 'Privacy Policy',
  description: 'Read the CollegeDecision.in Privacy Policy covering website usage, student registration and enquiry forms, contact messages and technical data.',
  alternates: { canonical: '/privacy-policy' }
};

export default function PrivacyPolicyPage() {
  return <main className="section ls-page"><div className="wrap">
    <nav className="breadcrumb ls-crumb" aria-label="Breadcrumb"><Link prefetch={false} href="/">Home</Link><span aria-hidden="true">›</span><span aria-current="page">Privacy Policy</span></nav>
    <section className="ls-hero">
      <div className="ls-hero-inner is-solo">
        <div className="ls-hero-copy">
          <span className="ls-kicker"><Shield size={15} aria-hidden="true" /> Legal information</span>
          <h1>Privacy Policy</h1>
          <p>This Privacy Policy explains how CollegeDecision.in handles information when you browse our college guides, use search, register for counselling or contact us. We aim to collect only what is needed to operate, protect and improve the website.</p>
        </div>
      </div>
    </section>
    <div className="ls-prose">
    <p className="ls-date">Last updated: 11 December 2026</p>
    <h2>Information you provide</h2>
    <p>If you email us, we receive the information you choose to include, such as your name, email address, message, page URL and supporting source. Please do not send passwords, payment information, government identity documents or sensitive student records.</p>
    <h2>Student registration and enquiry form</h2>
    <p>Our website shows a short registration form so students can get admission guidance. If you submit it, we collect:</p>
    <ul><li>Your name, mobile number and email address.</li><li>The course you are interested in.</li><li>Your approximate location: country, state and city. In India you can choose or edit your state and city; outside India we work them out from your IP address.</li><li>Your IP address, the page you submitted the form on and its page type, and any campaign (UTM) tags in the link that brought you to the site.</li><li>If you submit the form on a college page, the college and course you were viewing, recorded as your interest in that college.</li></ul>
    <h2>Mobile number verification (OTP)</h2>
    <p>You may be asked to confirm your mobile number with a one-time password (OTP) sent by SMS. Verification is optional: your registration is kept even if you skip it or the SMS does not arrive. We record only whether your number was verified and when; OTP codes are stored in a protected form and expire after a short time. Colleges can see whether a number is verified.</p>
    <p>We use these details to respond to your enquiry, provide admission counselling, share information about colleges and courses that match your interest, connect you with colleges as described below, and understand which pages help students. If you submit the form again with the same mobile number or email address, we update your existing record instead of creating a new one.</p>
    <h2>Approximate location from your IP address</h2>
    <p>To pre-fill your location, our server sends your IP address to an IP geolocation provider (ipinfo.io), which returns an approximate country, state and city. We do not use GPS or ask for your device location.</p>
    <h2>Local storage on your device</h2>
    <p>Your browser stores a small record in local storage containing your course interest, your approximate country, state and city, and whether you have submitted or closed the form. This avoids looking up your location again, avoids showing the form repeatedly and lets college pages show your course of interest first. Campaign (UTM) tags are kept in session storage until you close the tab. You can remove this data at any time by clearing your browser&apos;s site data for CollegeDecision.in.</p>
    <h2>Information collected automatically</h2>
    <p>Like most websites, our hosting and security systems may process technical information such as IP address, browser type, device information, referring page and request time. This helps us prevent abuse, diagnose errors and understand general site performance.</p>
    <h2>How we use information</h2>
    <ul><li>To respond to enquiries and provide admission counselling you request through our forms.</li><li>To respond to questions and data-correction requests.</li><li>To investigate security, reliability and performance problems.</li><li>To improve article structure, search, college recommendations, CollegeDecision Saathi and the student experience (including first-party journey analytics described below).</li><li>To comply with applicable legal obligations.</li></ul>
    <h2>Cookies and analytics</h2>
    <p>We use essential cookies and similar technologies needed for security, preferences and basic operation of the site (for example remembering form progress or a visitor identifier so recommendations stay consistent in your browser).</p>
    <p>We also use first-party journey analytics on CollegeDecision.in: pages you open, roughly how long you stay, and similar signals. This helps us improve college recommendations, CollegeDecision Saathi chat and the student experience. These analytics are operated by us (or our hosting providers) for product improvement; we do not sell this browsing data.</p>
    <p>We do not show a separate cookie-consent banner for these essential and first-party analytics. When ads are shown, Google and its advertising partners may set their own cookies, as explained in the Advertising section below. You can clear CollegeDecision.in site data in your browser at any time.</p>
    <h2>Advertising</h2>
    <p>CollegeDecision.in shows ads to help keep our guides free for students. These ads are served by Google AdSense and its partners. We place each ad ourselves in fixed spots on the page; we do not use Google Auto ads, and every ad is labelled &ldquo;Advertisement&rdquo; so you can tell it apart from our own content.</p>
    <ul><li>Google and its vendors use cookies, including the DoubleClick cookie, to show ads based on your visits to this website and other websites on the internet.</li><li>Depending on our ad settings, we may show non-personalised ads, which are based on general context such as the page you are reading rather than your browsing history.</li><li>You can turn off personalised advertising from Google at <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer">Google Ad Settings</a>, and opt out of personalised ads from many other vendors at <a href="https://www.aboutads.info/" target="_blank" rel="noopener noreferrer">www.aboutads.info</a>.</li><li>To learn how Google uses information from sites that use its services, see <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">How Google uses information from sites or apps that use our services</a>.</li></ul>
    <p>We do not sell your personal information to advertisers, and we do not share the details you enter in our registration or contact forms with ad providers. Questions about ads on this site can be sent to <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a>.</p>
    <h2>Sharing your enquiry with colleges</h2>
    <p>When you submit the registration form, your enquiry can be shared with colleges on CollegeDecision.in so that they can contact you about admission. This is how it works:</p>
    <ul><li><strong>Who receives it:</strong> colleges whose official representatives have claimed and verified their college page on CollegeDecision.in and that offer the course you chose. This can be the college whose page you were on, and other colleges offering that course in your city, your state or elsewhere in India.</li><li><strong>What they see first:</strong> your first name and the initial of your last name, course, city and state, whether your mobile number is verified, and a masked phone number and email address (for example 98******10).</li><li><strong>What they see after unlocking:</strong> a college that chooses to unlock your enquiry (using paid credits) sees your full name, mobile number and email address so it can call, WhatsApp or email you. Apart from the college you enquired with, only a limited number of other colleges can unlock the same enquiry.</li><li><strong>How colleges may use it:</strong> only to contact you about admission to their own courses. They may not sell or pass your details to anyone else. Each college that contacts you is responsible for how it handles your details after that.</li></ul>
    <p>If you do not want colleges to contact you, email us (see Your choices below) and we will stop sharing your enquiry. Colleges that have already unlocked it keep the details they received, but you can ask them directly to stop contacting you.</p>
    <h2>Colleges using the college panel</h2>
    <p>For college representatives we keep the name, work email, phone number and role used to sign in, and a record of credit purchases, lead unlocks and refund requests. Payments are processed by Razorpay; we receive the payment status and reference numbers but never card, UPI or bank login details. Billing details you enter (such as billing name and address) are used for payment receipts and accounting records.</p>
    <h2>Sharing with service providers</h2>
    <p>We do not sell personal information. Information may be processed by service providers that host, secure or operate the website, send SMS and email, or process payments, subject to appropriate safeguards.</p>
    <h2>How long we keep information</h2>
    <p>We keep student registration details for up to 24 months after your last registration or enquiry, and then delete or anonymise them, unless you ask us to delete them sooner. Receipts, payment records and the related college account details are kept for as long as tax and accounting laws require. Correspondence is kept only as long as reasonably necessary for the enquiry, records, security or legal obligations.</p>
    <h2>Your choices</h2>
    <p>You may ask what personal information we hold about you, including details submitted through the registration form, and request correction or deletion. You may also ask us to stop contacting you or to stop sharing your enquiry with colleges.</p>
    <p><strong>To delete your data:</strong> email <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a> from the email address you registered with, or include the mobile number you registered with, and write &ldquo;Delete my data&rdquo;. We may ask you to confirm the request before acting on it. Once deleted, your enquiry is no longer shown to any college.</p>
    <h2>Contact</h2>
    <p>Questions about this policy or your data can be sent to <a href="mailto:mail@collegedecision.in">mail@collegedecision.in</a>. Payment and refund questions are covered in our <Link prefetch={false} href="/refund-policy">Refund Policy</Link>.</p>
    <h2>Updates</h2>
    <p>We may revise this policy when the website or applicable requirements change. The “Last updated” date identifies the latest version.</p>
    </div>
  </div></main>;
}
