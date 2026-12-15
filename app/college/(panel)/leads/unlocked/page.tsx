import type { Metadata } from 'next';
import UnlockedLeads from '../../../../../components/college-panel/leads/UnlockedLeads';
import { getLeadsDashboard, getPanelContext } from '../../../../../lib/college-panel';

export const metadata: Metadata = { title: 'Unlocked Leads', robots: { index: false, follow: false } };

export default async function Page() {
  const ctx = (await getPanelContext())!;
  const dash = await getLeadsDashboard(ctx.college.id);
  return <>
    <div className="cpn-head"><div>
      <h1>Unlocked Leads</h1>
      <p>Leads you have unlocked, newest first. Call or WhatsApp the student and keep track of each lead&apos;s status, notes and follow-up date.</p>
    </div></div>
    <UnlockedLeads instituteId={ctx.college.id} filterOptions={dash.ok && dash.data.filter_options ? dash.data.filter_options : { courses: [], states: [], cities: [] }} />
  </>;
}
