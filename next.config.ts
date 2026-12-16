import path from 'node:path';
import type { NextConfig } from 'next';

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
];

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR lets a production build run in a separate folder (e.g. `.next-build`) while the live
  // server keeps serving `.next`; swap the folders, then restart. Defaults to the usual `.next`.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // ISR/data cache = stock file-system cache + a size cap (oldest runtime entries pruned past
  // CD_NEXT_CACHE_MAX_MB, default 1024). Without it crawlers filled the prod disk (1 Dec 2026).
  cacheHandler: path.join(process.cwd(), 'cache-handler.cjs'),
  poweredByHeader: false,
  // Dev only: Next 16 blocks client chunks requested from an origin it does not list, so a page opened on
  // http://127.0.0.1:3001 never hydrated (tabs, buttons dead). Has no effect on production builds.
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  reactStrictMode: true,
  images: {
    // Upload images are served from S3 (NEXT_PUBLIC_IMAGE_BASE_URL); keep the API origin for the /uploads fallback.
    // Optimised images are keyed by URL; uploads get a new timestamped filename when replaced.
    minimumCacheTTL: 604800,
    remotePatterns: [
      { protocol: 'https', hostname: 'cd-mrd-file-storage.s3.ap-south-1.amazonaws.com', pathname: '/cd/uploads/public/**' },
      { protocol: 'https', hostname: 'api.collegedecision.in', pathname: '/uploads/**' }
    ]
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders
      },
      {
        source: '/articles',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=86400' }]
      },
      {
        source: '/articles/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, s-maxage=300, stale-while-revalidate=86400' }]
      },
      {
        source: '/sitemaps/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=3600' }]
      },
      {
        // Cutoff sitemaps and the index: cached for an hour by browsers/CDNs (data is also cached in Next).
        source: '/sitemaps/:name(cutoffs|cutoff-percentile|cutoff-rank|exam-cutoffs).xml',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' }]
      },
      {
        source: '/sitemap.xml',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400' }]
      },
      {
        // Files in /public (logos, icons, illustrations, fonts). Not content-hashed, so a week rather than immutable.
        source: '/:file((?!_next/|api/).*\\.(?:svg|png|jpg|jpeg|webp|avif|gif|ico|woff|woff2|ttf))',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }]
      },
      {
        source: '/:file(.*hero.*\\.webp)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }]
      }
    ];
  },
  async redirects() {
    return [
      // Common legacy/guessable URLs for the company pages (14 Nov 2026)
      {
        source: '/contact-us',
        destination: '/contact',
        statusCode: 301
      },
      {
        source: '/terms',
        destination: '/terms-and-conditions',
        statusCode: 301
      },
      {
        source: '/physiotherapy-colleges',
        destination: '/bpt-colleges',
        statusCode: 301
      },
      {
        source: '/courses/bpt',
        destination: '/courses/physiotherapy',
        statusCode: 301
      },
      {
        source: '/dental-colleges',
        destination: '/bds-colleges',
        statusCode: 301
      },
      // diploma-in-library-science listing below 15-college minimum (2 published institutes after cleanup, 5 Nov 2026)
      {
        source: '/diploma-in-library-science-colleges',
        destination: '/courses/diploma-library-science',
        statusCode: 301
      },
      // online-mca fell below the 15-college listing minimum after removing campus-only colleges wrongly tagged online (5 Nov 2026)
      {
        // duplicate mass-communication course (id 135, 1 programme) inactivated 5 Nov 2026
        source: '/courses/masscomm',
        destination: '/courses/mass-communication',
        statusCode: 301
      },
      {
        // empty duplicate M.Lib course (id 1228) inactivated 5 Nov 2026 — canonical /courses/m-lib
        source: '/courses/mlibsc',
        destination: '/courses/m-lib',
        statusCode: 301
      },
      {
        // thin BVA course (id 1216, 1 programme) consolidated into BFA 5 Nov 2026
        source: '/courses/bva',
        destination: '/courses/bfa',
        statusCode: 301
      },
      {
        // duplicate MPT course slug inactivated 5 Nov 2026 — point to canonical /courses/mpt
        source: '/courses/master-of-physiotherapy-mpt',
        destination: '/courses/mpt',
        permanent: true,
      },
      {
        source: '/courses/master-of-physiotherapy-mpt/:path*',
        destination: '/courses/mpt',
        permanent: true,
      },
      // aviation-pg / diploma-design listings below threshold or missing (5 Nov 2026)
      {
        source: '/aviation-pg-colleges',
        destination: '/courses/aviation-pg',
        permanent: true,
      },
      {
        source: '/diploma-design-colleges',
        destination: '/courses/diploma-design',
        permanent: true,
      },
      // polytechnic-diploma consolidated into polytechnic; chem-eng listings thin (5 Nov 2026)
      {
        source: '/courses/polytechnic-diploma',
        destination: '/courses/polytechnic',
        permanent: true,
      },
      {
        source: '/courses/polytechnic-diploma/:path*',
        destination: '/courses/polytechnic',
        permanent: true,
      },
      {
        source: '/polytechnic-diploma-colleges',
        destination: '/courses/polytechnic',
        permanent: true,
      },
      {
        source: '/b-chem-eng-colleges',
        destination: '/courses/b-chem-eng',
        permanent: true,
      },
      {
        source: '/m-chem-eng-colleges',
        destination: '/courses/m-chem-eng',
        permanent: true,
      },
      {
        source: '/online-mca-colleges',
        destination: '/courses/online-mca',
        statusCode: 301
      },
      // online-ma / online-msc / mph listings below 15-college minimum after UGC-DEB cleanup (5 Nov 2026)
      {
        source: '/online-ma-colleges',
        destination: '/courses/online-ma',
        statusCode: 301
      },
      {
        source: '/online-msc-colleges',
        destination: '/courses/online-msc',
        statusCode: 301
      },
      {
        source: '/mph-colleges',
        destination: '/courses/mph',
        statusCode: 301
      },
      // BUMS listing too thin (< published colleges); keep URL discoverable
      {
        source: '/bums-colleges',
        destination: '/courses/bums',
        permanent: true,
      },
      // architecture listing slug mismatch: page lives at /barch-colleges
      {
        source: '/architecture-colleges',
        destination: '/barch-colleges',
        statusCode: 301
      },
      {
        source: '/m-ed-colleges',
        destination: '/med-colleges',
        statusCode: 301
      },
      // 9278 is SJCET, Bhandana, Dausa (Rajasthan), not Mysuru: approved slug change
      {
        source: '/colleges/s-j-college-of-engineering-and-technology-karnataka-mysuru/:path*',
        destination: '/colleges/s-j-college-of-engineering-and-technology-rajasthan-dausa/:path*',
        statusCode: 301
      },
      // unpublished duplicates -> published originals (13 Nov 2026): 2421 -> 7286, 69969 -> 15208, 1782 (PWS management dept entry) -> 15208
      {
        source: '/colleges/government-medical-college-karnataka-mysore/:path*',
        destination: '/colleges/mysore-medical-college-karnataka-mysore/:path*',
        statusCode: 301
      },
      {
        source: '/colleges/dr-madhukarrao-wasnik-pws-arts-commerce-college-kamptee-road-nagpur-26-c-18349/:path*',
        destination: '/colleges/pws-arts-and-commerce-college-maharashtra-nagpur/:path*',
        statusCode: 301
      },
      {
        source: '/colleges/pws-college-of-arts-commerce-department-of-management-studies-and-reseach-maharashtra-nagpur/:path*',
        destination: '/colleges/pws-arts-and-commerce-college-maharashtra-nagpur/:path*',
        statusCode: 301
      },
      // GGSCET Bathinda (644) is now Guru Kashi University's Faculty of Engineering & Technology (gku.ac.in) -> 14709
      {
        source: '/colleges/guru-gobind-singh-college-of-engineering-and-technology-punjab-bhatinda/:path*',
        destination: '/colleges/guru-kashi-university-punjab-bhatinda/:path*',
        statusCode: 301
      },
      // Soft-deleted duplicate SSGM College Kopargaon (71098) -> canonical 12151
      {
        source: '/colleges/rayat-shikshan-sansthas-s-s-g-m-science-gautam-arts-sanjeevani-commerce-college-kopargaon-dist-ahmednagar-423601-c-42027/:path*',
        destination: '/colleges/ssgms-gautam-arts-and-sanjivani-commerce-college-maharashtra-ahmednagar/:path*',
        statusCode: 301
      },
      // ITM Business School Bangalore (1522): no official Bengaluru campus -> ITM Business School Navi Mumbai (1728)
      {
        source: '/colleges/itm-business-school-karnataka-bangalore/:path*',
        destination: '/colleges/itm-business-school-maharashtra-mumbai/:path*',
        statusCode: 301
      },
      // KPR School of Business (11778) MBA now runs inside KPRIET -> 13234
      {
        source: '/colleges/kpr-school-of-business-tamil-nadu-coimbatore/:path*',
        destination: '/colleges/kpr-institute-of-engineering-and-technology-tamil-nadu-coimbatore/:path*',
        statusCode: 301
      },
      // SCDL city clone 12513 (one distance-learning institute, HQ Pune) merged into canonical 12506
      {
        source: '/colleges/symbiosis-centre-for-distance-learning-karnataka-bangalore/:path*',
        destination: '/colleges/symbiosis-centre-for-distance-learning-maharashtra-pune/:path*',
        statusCode: 301
      },
      // SCDL city clone 12514 (one distance-learning institute, HQ Pune) merged into canonical 12506
      {
        source: '/colleges/symbiosis-centre-for-distance-learning-delhi-delhi-ncr-delhi/:path*',
        destination: '/colleges/symbiosis-centre-for-distance-learning-maharashtra-pune/:path*',
        statusCode: 301
      },
      // SCDL city clone 12543 (one distance-learning institute, HQ Pune) merged into canonical 12506
      {
        source: '/colleges/symbiosis-centre-for-distance-learning-haryana-gurgaon/:path*',
        destination: '/colleges/symbiosis-centre-for-distance-learning-maharashtra-pune/:path*',
        statusCode: 301
      },
      // SCDL city clone 12516 (one distance-learning institute, HQ Pune) merged into canonical 12506
      {
        source: '/colleges/symbiosis-centre-for-distance-learning-maharashtra-nashik/:path*',
        destination: '/colleges/symbiosis-centre-for-distance-learning-maharashtra-pune/:path*',
        statusCode: 301
      },
      // Unpublished duplicate MRKIT (44103, same Cuddalore college) -> canonical 7564
      {
        source: '/colleges/mrk-institute-of-technology-tamil-nadu-other-tamil-nadu-na/:path*',
        destination: '/colleges/mrk-institute-of-technology-haryana-rewari/:path*',
        statusCode: 301
      },
      // Unpublished duplicate CCET Bhilai (38958) -> canonical 9855
      {
        source: '/colleges/christian-college-of-engineering-and-technology-bhilai-chattisgarh-bhilai/:path*',
        destination: '/colleges/christian-college-of-engineering-and-technology-tamil-nadu-dindigul-9855/:path*',
        statusCode: 301
      },
      // Duplicate college 35726 (IMDR Pune) merged into canonical 1737
      {
        source: '/colleges/imdr-pune-maharashtra-pune/:path*',
        destination: '/colleges/institute-of-management-development-and-research-maharashtra-pune/:path*',
        statusCode: 301
      },
      // Soft-deleted duplicate Regency College Hyderabad (32085) -> canonical 4172
      {
        source: '/colleges/regency-college-of-culinary-arts-and-hotel-management-telangana-hyderabad/:path*',
        destination: '/colleges/regency-college-of-hotel-management-and-catering-technology-telangana-hyderabad/:path*',
        statusCode: 301
      },
      // Soft-deleted duplicate NMIMS Bangalore (3188) -> canonical 20589
      {
        source: '/colleges/narsee-monjee-institute-of-management-studies-karnataka-bangalore/:path*',
        destination: '/colleges/narsee-monjee-institute-of-management-studies-nmims-karnataka-bangalore/:path*',
        statusCode: 301
      },
      // Soft-deleted AISHE clone 64689 (Govt. Dental College, Kozhikkode) -> canonical 41196
      {
        source: '/colleges/govt-dental-college-kozhikkode-c-8121',
        destination: '/colleges/government-dental-college-kozhikode-kerala-kozhikode',
        statusCode: 301
      },
      {
        source: '/colleges/govt-dental-college-kozhikkode-c-8121/:path*',
        destination: '/colleges/government-dental-college-kozhikode-kerala-kozhikode/:path*',
        statusCode: 301
      },

      // Unpublished twin 68190 (same SVKM BNCP campus, AISHE C-33877) -> canonical 19374
      {
        source: '/colleges/shri-vile-parle-kelavani-mandals-dr-bhanuben-nanavati-college-of-pharmacy-gate-no-one-mithibai-college-building-first-floor-v-m-road-vileparle-west-mumbai-c-33877',
        destination: '/colleges/dr-bhanuben-nanavati-college-of-pharmacy-maharashtra-mumbai',
        statusCode: 301
      },
      {
        source: '/colleges/shri-vile-parle-kelavani-mandals-dr-bhanuben-nanavati-college-of-pharmacy-gate-no-one-mithibai-college-building-first-floor-v-m-road-vileparle-west-mumbai-c-33877/:path*',
        destination: '/colleges/dr-bhanuben-nanavati-college-of-pharmacy-maharashtra-mumbai/:path*',
        statusCode: 301
      },

      // Soft-deleted duplicate IIIT Dharwad (61553) -> canonical 17380
      {
        source: '/colleges/indian-institute-of-information-technology-dharwad-c-56451/:path*',
        destination: '/colleges/indian-institute-of-information-technology-iiit-dharwad-karnataka-dharwad/:path*',
        statusCode: 301
      },
      // Soft-deleted duplicate SKNCOE (580, former girls'-only name; co-ed since 2006-07, same AICTE file/address) -> canonical 573
      {
        source: '/colleges/smt-kashibai-navale-college-of-engineering-for-girls-maharashtra-pune/:path*',
        destination: '/colleges/stes-smt-kashibai-navale-college-of-engineering-maharashtra-pune/:path*',
        statusCode: 301
      },
      // AITS Rajkot (227) became a constituent college of Atmiya University in 2018 (GoG letter 06/06/2018) -> 9524
      {
        source: '/colleges/atmiya-institute-of-technology-and-science-gujarat-rajkot/:path*',
        destination: '/colleges/atmiya-university-gujarat-rajkot/:path*',
        statusCode: 301
      },
      // Soft-deleted empty duplicate SKNCOE (71080, same college/address as 573) -> canonical 573
      {
        source: '/colleges/sinhgad-technical-education-societys-smt-kashibai-navale-college-of-engineering-vadgaon-bk-sinhgad-road-pune-41-c-41958/:path*',
        destination: '/colleges/stes-smt-kashibai-navale-college-of-engineering-maharashtra-pune/:path*',
        statusCode: 301
      },
      // Unpublished Surya World (1877; on MRSPTU unapproved list, not in 2025-26 affiliated list) -> Punjab engineering listing
      {
        source: '/colleges/surya-world-punjab-patiala/:path*',
        destination: '/engineering-colleges-in-punjab',
        statusCode: 301
      },
      // MEFGI (11813) faculties were de-affiliated from GTU into Marwadi University (Gujarat Act 9 of 2016) -> canonical 17158
      {
        source: '/colleges/marwadi-education-foundations-group-of-institutions-gujarat-rajkot/:path*',
        destination: '/colleges/marwadi-university-gujarat-rajkot/:path*',
        statusCode: 301
      },
      // DYP-DC Center for Automotive Research (12548) became ADYPU's School of Design in 2015 -> canonical 16773
      {
        source: '/colleges/dyp-dc-center-for-automotive-research-and-studies-maharashtra-pune/:path*',
        destination: '/colleges/ajeenkya-dy-patil-university-maharashtra-pune/:path*',
        statusCode: 301
      },
      // Inactive duplicate / alias exam slugs -> canonical published exam (duplicates consolidated 15 Oct 2026)
      { source: '/exams/neet-ug/:path*', destination: '/exams/neet/:path*', statusCode: 301 },
      { source: '/exams/neet-ug-1/:path*', destination: '/exams/neet/:path*', statusCode: 301 },
      { source: '/exams/mht-cet/:path*', destination: '/exams/mh-cet/:path*', statusCode: 301 },
      { source: '/exams/mht-cet-1/:path*', destination: '/exams/mh-cet/:path*', statusCode: 301 },
      { source: '/exams/mh-cet-1/:path*', destination: '/exams/mh-cet/:path*', statusCode: 301 },
      { source: '/exams/mh-cet-2/:path*', destination: '/exams/mh-cet/:path*', statusCode: 301 },
      // TS EAMCET renamed TG EAPCET; eamcet-2's Telangana data moved to ts-eapcet (AP rows to ap-eapcet)
      { source: '/exams/eamcet-2/:path*', destination: '/exams/ts-eapcet/:path*', statusCode: 301 },
      { source: '/exams/eamcet-1/:path*', destination: '/exams/ts-eapcet/:path*', statusCode: 301 },
      { source: '/exams/comedk/:path*', destination: '/exams/comedk-uget/:path*', statusCode: 301 },
      { source: '/exams/comedk-uget-3/:path*', destination: '/exams/comedk-uget/:path*', statusCode: 301 },
      { source: '/exams/comedk-uget-4/:path*', destination: '/exams/comedk-uget/:path*', statusCode: 301 },
      // LSAT—India (slug lsat) is no longer offered. Official lsatindia.in notice (Wayback 15 Nov 2024): LSAC will no longer offer the exam. 301 to live /exams/clat.
      { source: '/exams/lsat', destination: '/exams/clat', statusCode: 301 },
      { source: '/exams/lsat/:path*', destination: '/exams/clat', statusCode: 301 },
      { source: '/exam/lsat', destination: '/exams/clat', statusCode: 301 },
      { source: '/exam/lsat/:path*', destination: '/exams/clat', statusCode: 301 },
      { source: '/courses/btech', destination: '/courses/engineering', permanent: true },
      // course 160 (d-pharm) had no programmes and duplicated D.Pharma; consolidated 2026-11-05
      { source: '/courses/d-pharm', destination: '/courses/d-pharma-course', permanent: true },
      { source: '/btech-colleges', destination: '/engineering-colleges', permanent: true },
      {
        source: '/articles/chandigarh-university-cu-vs-chitkara-university-chandigarh-engineering-decision-guide',
        destination: '/articles/chandigarh-university-vs-chitkara-university-chandigarh-btech-engineering-decision-guide',
        permanent: true
      },
      {
        source: '/articles/chandigarh-university-cu-chandigarh-vs-chitkara-university-chandigarh-engineering-decision-guide',
        destination: '/articles/chandigarh-university-vs-chitkara-university-chandigarh-btech-engineering-decision-guide',
        permanent: true
      },
      // GPMCE (institute 201): AICTE withdrew approval on 24 June 2014 for 2014-15; Delhi High Court upheld the order on 15 September 2014 (W.P.(C) 4007/2014). Unpublished locally 11 Nov 2026 -> Delhi NCR engineering listing
      {
        source: '/colleges/guru-premsukh-memorial-college-of-engineering-delhi-ncr-delhi',
        destination: '/engineering-colleges-in-delhi-ncr',
        statusCode: 301
      },
      {
        source: '/colleges/guru-premsukh-memorial-college-of-engineering-delhi-ncr-delhi/:path*',
        destination: '/engineering-colleges-in-delhi-ncr',
        statusCode: 301
      },
      // Thin rank-cutoff listing pages (below 15 colleges in the combo; no thicker sibling rank page). 11 Nov 2026
      {
        source: '/barch-colleges-accepting-2000-rank-in-jee-advanced',
        destination: '/exams/jee-advanced/cutoff',
        statusCode: 301
      },
      {
        source: '/barch-colleges-accepting-5000-rank-in-jee-advanced',
        destination: '/exams/jee-advanced/cutoff',
        statusCode: 301
      },
      {
        source: '/barch-colleges-accepting-10000-rank-in-jee-advanced',
        destination: '/exams/jee-advanced/cutoff',
        statusCode: 301
      },
      {
        source: '/barch-colleges-accepting-25000-rank-in-jee-advanced',
        destination: '/exams/jee-advanced/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-500-rank-in-wbjee',
        destination: '/exams/wbjee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-1000-rank-in-wbjee',
        destination: '/exams/wbjee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-2000-rank-in-wbjee',
        destination: '/exams/wbjee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-5000-rank-in-wbjee',
        destination: '/exams/wbjee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-10000-rank-in-wbjee',
        destination: '/exams/wbjee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-100000-rank-in-ojee',
        destination: '/exams/ojee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-200000-rank-in-ojee',
        destination: '/exams/ojee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-500000-rank-in-ojee',
        destination: '/exams/ojee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-1000000-rank-in-ojee',
        destination: '/exams/ojee/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-100-rank-in-cg-pet',
        destination: '/exams/cg-pet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-250-rank-in-cg-pet',
        destination: '/exams/cg-pet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-500-rank-in-cg-pet',
        destination: '/exams/cg-pet/cutoff',
        statusCode: 301
      },
      // Thin GUJCET engineering rank pages (only 4 colleges in the whole combo; data year 2025). 11 Nov 2026 W2z
      {
        source: '/engineering-colleges-accepting-5000-rank-in-gujcet',
        destination: '/exams/gujcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-10000-rank-in-gujcet',
        destination: '/exams/gujcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-25000-rank-in-gujcet',
        destination: '/exams/gujcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-50000-rank-in-gujcet',
        destination: '/exams/gujcet/cutoff',
        statusCode: 301
      },
      // Thin TS EAPCET engineering rank pages (at most 10 colleges in the combo; data year 2025). 11 Nov 2026 W2z
      {
        source: '/engineering-colleges-accepting-10000-rank-in-ts-eapcet',
        destination: '/exams/ts-eapcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-25000-rank-in-ts-eapcet',
        destination: '/exams/ts-eapcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-50000-rank-in-ts-eapcet',
        destination: '/exams/ts-eapcet/cutoff',
        statusCode: 301
      },
      {
        source: '/engineering-colleges-accepting-100000-rank-in-ts-eapcet',
        destination: '/exams/ts-eapcet/cutoff',
        statusCode: 301
      },
      // /compare-colleges had no page (404). The compare tool lives at /compare-colleges-2026.
      {
        source: '/compare-colleges',
        destination: '/compare-colleges-2026',
        statusCode: 301
      },
      // /colleges/compare is the backend compare API path, not a profile; send visitors to the compare tool.
      {
        source: '/colleges/compare',
        destination: '/compare-colleges-2026',
        statusCode: 301
      },
      // Soft-deleted AISHE clone 64616 (Saintgits College of Engineering) -> canonical 433
      {
        source: '/colleges/saintgits-college-of-engineering-kottukulam-hills-pathamuttam-p-o-kottayam-686532-c-11572',
        destination: '/colleges/saintgits-college-of-engineering-kerala-kottayam',
        statusCode: 301
      },
      {
        source: '/colleges/saintgits-college-of-engineering-kottukulam-hills-pathamuttam-p-o-kottayam-686532-c-11572/:path*',
        destination: '/colleges/saintgits-college-of-engineering-kerala-kottayam/:path*',
        statusCode: 301
      },
      // Soft-deleted AISHE clone 71745 (Angel [Agnel] Charities Fr. C. Rodrigues Institute of Technology, Vashi, C-33530) -> canonical FCRIT 492
      {
        source: '/colleges/angel-charities-fr-c-rodrigues-institute-of-technology-vashi-navi-mumbai-c-33530',
        destination: '/colleges/fr-conceicao-rodrigues-institute-of-technology-maharashtra-mumbai',
        statusCode: 301
      },
      {
        source: '/colleges/angel-charities-fr-c-rodrigues-institute-of-technology-vashi-navi-mumbai-c-33530/:path*',
        destination: '/colleges/fr-conceicao-rodrigues-institute-of-technology-maharashtra-mumbai/:path*',
        statusCode: 301
      },
      // Soft-deleted unpublished AISHE clone 65178 (Muthoot Institute of Technology and Science) -> canonical 14509
      {
        source: '/colleges/muthoot-institute-of-technology-and-science-varikoli-p-o-putencruz-682308-ernakulam-c-51533',
        destination: '/colleges/muthoot-institute-of-technology-and-science-kerala-ernakulam',
        statusCode: 301
      },
      {
        source: '/colleges/muthoot-institute-of-technology-and-science-varikoli-p-o-putencruz-682308-ernakulam-c-51533/:path*',
        destination: '/colleges/muthoot-institute-of-technology-and-science-kerala-ernakulam/:path*',
        statusCode: 301
      },
      // Soft-deleted unpublished duplicate NFSU Gandhinagar (42192) -> canonical 14920
      {
        source: '/colleges/national-forensic-sciences-university-gandhinagar-gujarat-gandhinagar',
        destination: '/colleges/gujarat-forensic-sciences-university-gujarat-gandhinagar',
        statusCode: 301
      },
      {
        source: '/colleges/national-forensic-sciences-university-gandhinagar-gujarat-gandhinagar/:path*',
        destination: '/colleges/gujarat-forensic-sciences-university-gujarat-gandhinagar/:path*',
        statusCode: 301
      },
      // Soft-deleted unpublished clone 53112 (Indian Statistical Institute, Kolkata) -> canonical 3878
      {
        source: '/colleges/indian-statistical-institute-kolkata-west-bengal-na',
        destination: '/colleges/indian-statistical-institute-west-bengal-kolkata',
        statusCode: 301
      },
      {
        source: '/colleges/indian-statistical-institute-kolkata-west-bengal-na/:path*',
        destination: '/colleges/indian-statistical-institute-west-bengal-kolkata/:path*',
        statusCode: 301
      },
      // Soft-deleted unpublished duplicate 53097 (CSK HPKV Palampur) -> canonical 14873
      {
        source: '/colleges/chaudhary-sarwan-kumar-himachal-pardesh-krishi-vishvavidyalaya-palampur-himachal-pradesh-na',
        destination: '/colleges/csk-himachal-pradesh-agricultural-university-himachal-pradesh-na',
        statusCode: 301
      },
      {
        source: '/colleges/chaudhary-sarwan-kumar-himachal-pardesh-krishi-vishvavidyalaya-palampur-himachal-pradesh-na/:path*',
        destination: '/colleges/csk-himachal-pradesh-agricultural-university-himachal-pradesh-na/:path*',
        statusCode: 301
      },
      // Soft-deleted unpublished clone 53169 (The English And Foreign Languages University, Hyderabad) -> canonical 14500
      {
        source: '/colleges/the-english-and-foreign-languages-university-hyderabad-telangana-na',
        destination: '/colleges/english-and-foreign-languages-university-telangana-hyderabad',
        statusCode: 301
      },
      {
        source: '/colleges/the-english-and-foreign-languages-university-hyderabad-telangana-na/:path*',
        destination: '/colleges/english-and-foreign-languages-university-telangana-hyderabad/:path*',
        statusCode: 301
      }
    ];
  }
};

export default nextConfig;
