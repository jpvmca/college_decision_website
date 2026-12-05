'use client';

import { useEffect } from 'react';
import CollegeApply from './CollegeApply';
import type { ApplyCourse } from '../lib/college-apply';

/**
 * Phones only (see app/mobile.css): an Apply bar fixed to the bottom of a college profile.
 * It reuses CollegeApply, so a tap opens the enquiry popup in "apply" mode with this college's
 * courses and the student's interest course pre-selected (registered students get the short confirm).
 * While mounted it flags <html> so the Saathi launcher and the page bottom make room for the bar.
 */
export default function StickyApplyBar({ collegeSlug, collegeName, courses }: { collegeSlug: string; collegeName: string; courses: ApplyCourse[] }) {
  useEffect(() => {
    document.documentElement.classList.add('has-sticky-apply');
    return () => document.documentElement.classList.remove('has-sticky-apply');
  }, []);

  return <div className="cp-sticky-apply" role="region" aria-label={`Apply to ${collegeName}`}>
    <div className="cp-sticky-apply-copy">
      <strong>{collegeName}</strong>
      <span>Free admission counselling</span>
    </div>
    <CollegeApply collegeSlug={collegeSlug} collegeName={collegeName} courses={courses} label="Apply now" source="sticky_bar" />
  </div>;
}
