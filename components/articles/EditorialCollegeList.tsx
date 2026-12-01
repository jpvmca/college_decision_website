import Link from 'next/link';
import { Building2 } from 'lucide-react';
import { CollegeListResults, type ListedCollege } from '../CollegeListResults';
import type { LinkableEntity } from '../../lib/auto-link-entities';
import type { EditorialCollegeListData } from '../../lib/editorial-article';

function money(value: number | string | null | undefined) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}` : '—';
}

const STATUS: Record<string, string> = { government: 'Government-run', aided: 'Government-aided, privately managed' };

/**
 * Live college list inside an editorial article (backend: services/editorial-college-list.service.ts).
 * Every value comes from the API on each render, so the table and cards follow the colleges' current data.
 */
export default function EditorialCollegeList({ list, linkableEntities }: { list: EditorialCollegeListData; linkableEntities: LinkableEntity[] }) {
  const colleges = list.colleges as unknown as ListedCollege[];
  if (!colleges.length) return null;
  const headingId = `college-list-${list.key}`;
  return <section className="editorial-college-list" aria-labelledby={headingId}>
    <div className="ls-head"><p className="ls-eyebrow"><Building2 size={14} aria-hidden="true" /> Live list · {colleges.length} {colleges.length === 1 ? 'college' : 'colleges'}</p><h2 id={headingId}>{list.heading}</h2></div>
    {list.lead ? <p className="article-list-lead">{list.lead}</p> : null}
    <div className="detail-table-wrap">
      <table className="detail-table">
        <caption className="muted">From our college database. Fee = recorded total for the course shown on the card; a dash means it is not in our records yet.</caption>
        <thead><tr><th scope="col">College</th><th scope="col">Status</th><th scope="col">Law courses listed</th><th scope="col">Recorded total fee</th><th scope="col">Admission route</th></tr></thead>
        <tbody>{colleges.map((college) => {
          const name = college.display_name || college.full_name;
          const slug = college.published_slug || college.slug;
          return <tr key={college.id}>
            <th scope="row">{slug ? <Link prefetch={false} href={`/colleges/${slug}`}>{name}</Link> : name}</th>
            <td>{STATUS[list.key] || (college.institute_type === 'public' ? 'Government-run' : 'Private')}</td>
            <td>{college.course_names || college.programme_name || '—'}</td>
            <td>{money(college.lowest_fee)}{college.lowest_fee && college.programme_name ? <span className="muted"> ({college.programme_name})</span> : null}</td>
            <td>{college.admission_routes?.trim() || '—'}</td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    <CollegeListResults colleges={colleges} total={colleges.length} linkableEntities={linkableEntities} anchorPrefix={`${list.key}-college`} />
  </section>;
}
