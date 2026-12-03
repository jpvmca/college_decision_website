'use client';

import { useEffect } from 'react';
import { setPageCourseHint } from '../../lib/student-lead';

/** Tells the enquiry popup which course this article is about, so that course is pre-selected. Renders nothing. */
export default function ArticleLeadCourse({ courseSlug }: { courseSlug: string }) {
  useEffect(() => {
    setPageCourseHint(courseSlug);
    return () => setPageCourseHint(null);
  }, [courseSlug]);
  return null;
}
