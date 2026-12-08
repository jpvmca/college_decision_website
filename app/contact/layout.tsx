import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { ogDefaultImage } from '../../lib/og';

export const metadata: Metadata = {
  title: 'Contact CollegeDecision.in',
  description: 'Contact CollegeDecision.in to report an outdated college fee, course detail, admission rule or source.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact CollegeDecision.in',
    description: 'Contact CollegeDecision.in to report an outdated college fee, course detail, admission rule or source.',
    url: '/contact',
    images: [ogDefaultImage()]
  },
  twitter: {
    card: 'summary_large_image',
    images: [ogDefaultImage().url],
    title: 'Contact CollegeDecision.in',
    description: 'Contact CollegeDecision.in to report an outdated college fee, course detail, admission rule or source.'
  }
};

export default function ContactLayout({ children }: { children: ReactNode }) {
  return children;
}
