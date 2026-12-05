'use client';

import { Fragment } from 'react';
import Link from 'next/link';
import AdSlotClient from './ads/AdSlotClient';
import { feedPositions, type FeedPlacement } from '../lib/ad-feed';
import type { AdFeed } from '../lib/ads';
import CollegeDecisionCard from './CollegeDecisionCard';
import type { LinkableEntity } from '../lib/auto-link-entities';

export type ListedCollege = {
  id: number;
  full_name: string;
  display_name: string | null;
  slug: string;
  published_slug?: string | null;
  institute_type: string | null;
  logo?: string | null;
  city: string | null;
  state: string | null;
  programme_count: number;
  course_names?: string | null;
  programme_id: number | null;
  course_id: number | null;
  programme_name: string | null;
  duration: string | number | null;
  eligibility: string | null;
  lowest_fee: number | string | null;
  average_year_fee: number | string | null;
  average_package: number | string | null;
  highest_package: number | string | null;
  nirf_rank: number | string | null;
  nirf_out_of: number | string | null;
  nirf_year?: number | string | null;
  nirf_category?: string | null;
  nirf_band?: string | null;
  nirf_label?: string | null;
  review_count: number | string | null;
  average_rating: number | string | null;
  admission_routes: string | null;
};

export type ListPagination = { page: number; perPage: number; total: number; totalPages: number };

export function CollegeListResults({ colleges, total, linkableEntities, adFeed = null, adPlacement, anchorPrefix = 'college' }: { colleges: ListedCollege[]; total: number; linkableEntities: LinkableEntity[]; adFeed?: AdFeed | null; adPlacement?: FeedPlacement; /** id prefix for each card (college-1, college-2...); set it when two lists share a page. */ anchorPrefix?: string }) {
  // Default: after card 5, then every feedEvery cards. Course listings pass adPlacement to cap density.
  const adPositions = feedPositions(adFeed, colleges.length, adPlacement?.first ?? 5, adPlacement);
  return <div className="decision-results-list">
    {colleges.length ? colleges.map((college, index) => <Fragment key={college.id}>{(
      college.programme_id && college.course_id ? <div id={`${anchorPrefix}-${index + 1}`} key={college.id}><CollegeDecisionCard showReviews={false} showCompare={total > 1} feeLabel="Total fees" item={{
        instituteId: college.id,
        courseId: Number(college.course_id || 0),
        programmeId: Number(college.programme_id || 0),
        instituteName: college.display_name || college.full_name,
        publishedSlug: college.published_slug,
        instituteType: college.institute_type,
        logo: college.logo,
        city: college.city,
        state: college.state,
        programmeName: college.programme_name || college.course_names || 'College programmes',
        // course_names lists every matching course; only a single name is safe to show as the applied course.
        courseName: college.course_names && !college.course_names.includes(',') ? college.course_names : null,
        duration: college.duration === null || college.duration === undefined ? null : String(college.duration),
        lowestFee: college.lowest_fee,
        averageYearFee: college.average_year_fee,
        averagePackage: college.average_package,
        highestPackage: college.highest_package,
        nirfRank: college.nirf_rank,
        nirfOutOf: college.nirf_out_of,
        nirfYear: college.nirf_year,
        nirfCategory: college.nirf_category,
        nirfBand: college.nirf_band,
        nirfLabel: college.nirf_label,
        reviewCount: college.review_count,
        averageRating: college.average_rating,
        eligibility: college.eligibility,
        admissionRoutes: college.admission_routes
      }} linkableEntities={linkableEntities} /></div> : <article className="article-card" id={`${anchorPrefix}-${index + 1}`} key={college.id}><div className="article-card-top"><span className="pill">{college.institute_type || 'College'}</span><span className="muted">Programme data pending</span></div><h2>{college.display_name || college.full_name}</h2><p>{[college.city, college.state].filter(Boolean).join(', ') || 'India'}</p><p className="muted">Programme, fee and admission details are not listed yet.</p></article>
    )}{adPositions.has(index + 1) && adFeed && <AdSlotClient slot={adFeed.slot} settings={adFeed.settings} className="ad-in-list" />}</Fragment>) : <div className="card"><h2>College list unavailable</h2><p>Please try again shortly.</p></div>}
  </div>;
}

