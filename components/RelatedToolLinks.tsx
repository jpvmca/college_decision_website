import Link from 'next/link';

type ToolLink = { href: string; label: string; description: string };

const PREDICTOR_BY_COURSE: Record<string, ToolLink> = {
  engineering: { href: '/tools/college-predictor/jee-main', label: 'JEE Main College Predictor', description: 'Compare your rank with published engineering cutoff records.' },
  mba: { href: '/tools/college-predictor/cat', label: 'CAT College Predictor', description: 'Check MBA/PGDM percentile cutoffs by category.' },
  law: { href: '/tools/college-predictor/clat', label: 'CLAT College Predictor', description: 'Explore NLU closing ranks from published counselling data.' },
  medical: { href: '/tools/college-predictor/neet', label: 'NEET College Predictor', description: 'Compare your NEET rank with published medical cutoffs.' },
  commerce: { href: '/tools/college-predictor/cuet', label: 'CUET College Predictor', description: 'Compare your CUET score with published university cutoffs.' },
  bba: { href: '/tools/college-predictor/cuet', label: 'CUET College Predictor', description: 'Compare your CUET score with published university cutoffs.' },
  bca: { href: '/tools/college-predictor/cuet', label: 'CUET College Predictor', description: 'Compare your CUET score with published university cutoffs.' }
};

export default function RelatedToolLinks({ courseSlug, courseName }: { courseSlug: string; courseName: string }) {
  const predictor = PREDICTOR_BY_COURSE[courseSlug];
  const links: ToolLink[] = [
    ...(predictor ? [predictor] : []),
    { href: '/tools/education-loan-emi-calculator', label: 'Education Loan EMI Calculator', description: 'Estimate monthly EMI, total interest and repayment.' }
  ];

  return <section className="cp-card cp-related-tools" aria-labelledby="related-tools-heading">
    <div className="cp-section-head">
      <span className="cp-section-icon" aria-hidden="true">↗</span>
      <div><h2 id="related-tools-heading">Useful tools for {courseName}</h2><p>Use these tools while comparing courses, fees and admission options.</p></div>
    </div>
    <div className="cp-related-tools-grid">
      {links.map((tool) => <Link prefetch={false} className="cp-related-tool" href={tool.href} key={tool.href}>
        <strong>{tool.label}</strong><span>{tool.description}</span>
      </Link>)}
    </div>
  </section>;
}
