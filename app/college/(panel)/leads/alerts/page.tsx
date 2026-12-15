import type { Metadata } from 'next';
import LeadAlertsSettings, { type AlertSettings } from '../../../../../components/college-panel/leads/LeadAlertsSettings';
import { getLeadsDashboard, getPanelContext, panelFetch } from '../../../../../lib/college-panel';

export const metadata: Metadata = { title: 'Lead alerts', robots: { index: false, follow: false } };

/** Lead alert emails (Phase 5A, #59-#72): on/off, verified alert email, Self/City, Instant/Daily. */
export default async function Page() {
  const ctx = (await getPanelContext())!;
  const dash = await getLeadsDashboard(ctx.college.id);
  if (!dash.ok) {
    return <>
      <div className="cpn-head"><div><h1>Lead alerts</h1></div></div>
      <div className="cpn-card"><h2>Leads are not open for your college yet</h2><p className="muted">{dash.error || 'Please refresh the page.'}</p></div>
    </>;
  }
  const settings = await panelFetch<{ data: AlertSettings }>(`/institutes/${ctx.college.id}/leads/alerts/settings`);
  return <>
    <div className="cpn-head"><div>
      <h1>Lead alerts</h1>
      <p>Get an email when new students are interested in {ctx.college.name}. Alerts are off until you verify an email and turn them on.</p>
    </div></div>
    <LeadAlertsSettings instituteId={ctx.college.id} initial={settings.status === 200 ? settings.body?.data ?? null : null} suggestedEmail={ctx.user.email} />
  </>;
}
