'use client';

import { openEnquiryPopup } from '../../lib/college-apply';

/** Enquiry call to action inside an article; opens the existing site enquiry popup (course pre-selected by ArticleLeadCourse). */
export default function ArticleLeadCta({ courseName }: { courseName: string }) {
  const label = courseName.split('/')[0].trim() || courseName;
  return <aside className="editorial-lead-cta" aria-label={`${label} admission guidance`}>
    <div>
      <strong>Get {label} admission guidance</strong>
      <p>Not sure which colleges, exams or specialisation fit you? Share your details and a counsellor will help you shortlist.</p>
    </div>
    <button type="button" className="button primary" onClick={openEnquiryPopup}>Get free guidance</button>
  </aside>;
}
