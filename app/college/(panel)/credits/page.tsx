import type { Metadata } from 'next';
import { getLeadsDashboard, getPanelContext } from '../../../../lib/college-panel';
import BuyCredits from '../../../../components/college-panel/leads/BuyCredits';

export const metadata: Metadata = { title: 'Buy credits', robots: { index: false, follow: false } };

/** "Buy credits" (#73 #74 #75 #79 #84): credit packages, Razorpay checkout, purchase history and payment receipts. */
export default async function Page() {
  const ctx = (await getPanelContext())!;
  const dash = await getLeadsDashboard(ctx.college.id);
  return <BuyCredits
    instituteId={ctx.college.id}
    collegeName={ctx.college.name}
    userName={ctx.user.name}
    userEmail={ctx.user.email}
    initialBalance={dash.ok ? dash.data.wallet.balance : 0}
  />;
}
