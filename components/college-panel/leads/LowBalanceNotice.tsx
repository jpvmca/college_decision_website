import Link from 'next/link';
import { credits } from '../../../lib/college-leads-types';

/** #84: shown across the panel when the wallet balance is below the admin threshold. */
export default function LowBalanceNotice({ balance, threshold, frozen }: { balance: number; threshold: number; frozen?: boolean }) {
  if (frozen) {
    return <div className="cpl-notice err" role="alert">Your credit wallet is frozen, so leads cannot be unlocked. Please contact <Link href="/college/support">support</Link>.</div>;
  }
  return <div className="cpl-notice warn" role="status">
    <span>Your credit balance is low: <strong>{credits(balance)} credits</strong> left{threshold ? ` (below ${credits(threshold)})` : ''}.</span>
    <Link className="cpn-btn small" href="/college/credits">Buy credits</Link>
  </div>;
}
