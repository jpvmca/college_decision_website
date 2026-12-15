import type { Metadata } from 'next';
import UnsubscribeConfirm from '../../../../../components/college-panel/leads/UnsubscribeConfirm';

export const metadata: Metadata = { title: 'Unsubscribe from lead alerts', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/** Public page (no login): the link in every lead alert email. The signed token is the authorisation. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const token = typeof sp.token === 'string' && sp.token.length <= 600 ? sp.token : null;
  return <main className="cpn-page"><div className="wrap cpl-unsub-wrap">
    <UnsubscribeConfirm token={token} />
  </div></main>;
}
