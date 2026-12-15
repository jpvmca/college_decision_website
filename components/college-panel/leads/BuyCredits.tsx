'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Coins, FileText, Printer, RefreshCw, Star, X } from 'lucide-react';
import { credits } from '../../../lib/college-leads-types';
import { Toasts, useToasts } from './LeadsUi';
import { LeadApiError, leadsApi } from './leads-client';

/* Phase 5B (#73 #74 #75): Buy credits with Razorpay Standard Web Checkout. Only the PUBLIC key id is used here. */

type CreditPackage = {
  id: number; name: string; price_inr: number; base_credits: number; bonus_credits: number; total_credits: number; is_popular: boolean;
  total_payable_inr: number; amount_paise: number;
};
type PackagesResponse = { data: {
  packages: CreditPackage[]; wallet_balance: number; wallet_frozen: boolean; payments_enabled: boolean; test_mode: boolean;
  razorpay_key_id: string | null; billing_defaults: { billing_name: string; billing_address: string };
} };
type CreateOrderResponse = { data: { order_id: string; local_order_id: number; order_number: string; amount: number; currency: 'INR'; key_id: string | null; package_name: string; total_credits: number; total_payable_inr: string } };
type VerifyResponse = { data: { already_paid: boolean; credited: number; wallet_balance: number; invoice_number: string | null }; message: string };
type Order = {
  id: number; order_number: string; package_name: string; total_credits: number; total_payable_inr: number; status: 'pending' | 'success' | 'failed' | 'refunded';
  invoice_number: string | null; created_at: string | null; paid_at: string | null; failed_reason: string | null; gateway_payment_id: string | null;
};
type OrdersResponse = { data: Order[]; meta: { page: number; perPage: number; total: number } };
type InvoiceResponse = { data: { html: string; invoice: { invoice_number: string; title: string } } };

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayFailure = { error?: { code?: string; description?: string; reason?: string; metadata?: { order_id?: string; payment_id?: string } } };
type RazorpayInstance = { open: () => void; on: (event: 'payment.failed', cb: (r: RazorpayFailure) => void) => void };
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;
declare global { interface Window { Razorpay?: RazorpayCtor } }

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
const PUBLIC_KEY_ID = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
const STATUS_LABEL: Record<Order['status'], string> = { pending: 'Pending', success: 'Paid', failed: 'Failed', refunded: 'Refunded' };
const STATUS_TONE: Record<Order['status'], string> = { pending: 'muted', success: 'ok', failed: 'err', refunded: 'warn' };

let checkoutPromise: Promise<boolean> | null = null;
function loadCheckout(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (checkoutPromise) return checkoutPromise;
  checkoutPromise = new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = CHECKOUT_SRC;
    s.async = true;
    s.onload = () => resolve(Boolean(window.Razorpay));
    s.onerror = () => { checkoutPromise = null; s.remove(); resolve(false); };
    document.body.appendChild(s);
  });
  return checkoutPromise;
}

const rupees = (v: number | string) => `₹${Number(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const when = (s: string | null) => s ? new Date(s).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
const announce = (balance: number) => window.dispatchEvent(new CustomEvent('cpl-wallet', { detail: { balance } }));

export default function BuyCredits({ instituteId, collegeName, userName, userEmail, initialBalance }: {
  instituteId: number; collegeName: string; userName: string; userEmail: string; initialBalance: number;
}) {
  const base = `institutes/${instituteId}/credits`;
  const { toasts, push, dismiss } = useToasts();
  const [info, setInfo] = useState<PackagesResponse['data'] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [balance, setBalance] = useState(initialBalance);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showBilling, setShowBilling] = useState(false);
  const [billing, setBilling] = useState({ billing_name: '', billing_address: '' });
  const [result, setResult] = useState<{ tone: 'ok' | 'err' | 'warn'; text: string; invoiceOrderId?: number } | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersMeta, setOrdersMeta] = useState({ page: 1, perPage: 10, total: 0 });
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [invoice, setInvoice] = useState<{ title: string; number: string; html: string } | null>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const activeOrder = useRef<{ gatewayId: string; localId: number } | null>(null);
  const failedOrder = useRef<number | null>(null);

  const loadPackages = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await leadsApi<PackagesResponse>(`${base}/packages`);
      setInfo(res.data);
      setBalance(res.data.wallet_balance);
      setBilling((b) => (b.billing_name || b.billing_address ? b : { ...res.data.billing_defaults }));
    } catch (e) {
      setLoadError(e instanceof LeadApiError ? e.message : 'Could not load credit packages. Please refresh the page.');
    }
  }, [base]);

  const loadOrders = useCallback(async (page = 1) => {
    setOrdersLoading(true);
    try {
      const res = await leadsApi<OrdersResponse>(`${base}/orders?page=${page}&per_page=10`);
      setOrders(res.data);
      setOrdersMeta(res.meta);
    } catch { /* table keeps the previous rows */ } finally { setOrdersLoading(false); }
  }, [base]);

  useEffect(() => { void loadPackages(); void loadOrders(1); void loadCheckout(); }, [loadPackages, loadOrders]);

  const markFailed = useCallback(async (localId: number, failure: RazorpayFailure) => {
    const err = failure.error || {};
    try {
      await leadsApi(`${base}/orders/${localId}/mark-failed`, { method: 'POST', body: { code: err.code, description: err.description, reason: err.reason, razorpay_payment_id: err.metadata?.payment_id } });
    } catch { /* the webhook settles the final state anyway */ }
  }, [base]);

  const verify = useCallback(async (response: RazorpayResponse, localId: number) => {
    try {
      const res = await leadsApi<VerifyResponse>(`${base}/verify-payment`, { method: 'POST', body: response });
      setBalance(res.data.wallet_balance);
      announce(res.data.wallet_balance);
      setResult({ tone: 'ok', text: `${res.message}${res.data.invoice_number ? ` Receipt ${res.data.invoice_number}.` : ''}`, invoiceOrderId: localId });
      push(res.data.already_paid ? 'Payment already confirmed.' : `${credits(res.data.credited)} credits added.`, 'ok');
    } catch (e) {
      const msg = e instanceof LeadApiError ? e.message : 'We could not confirm the payment right now.';
      setResult({ tone: 'warn', text: `${msg} If money was deducted, your credits will be added automatically within a few minutes. Payment ID: ${response.razorpay_payment_id}` });
    } finally {
      activeOrder.current = null;
      setBusyId(null);
      void loadOrders(1);
      void loadPackages();
    }
  }, [base, loadOrders, loadPackages, push]);

  async function buy(pkg: CreditPackage) {
    if (busyId) return;
    setResult(null);
    setBusyId(pkg.id);
    const ready = await loadCheckout();
    if (!ready || !window.Razorpay) {
      setBusyId(null);
      setResult({ tone: 'err', text: 'The payment window could not be loaded. Check your internet connection or disable any blocker for checkout.razorpay.com, then try again.' });
      return;
    }
    let order: CreateOrderResponse['data'];
    try {
      const res = await leadsApi<CreateOrderResponse>(`${base}/orders`, { method: 'POST', body: { package_id: pkg.id, billing_name: billing.billing_name, billing_address: billing.billing_address } });
      order = res.data;
    } catch (e) {
      setBusyId(null);
      setResult({ tone: 'err', text: e instanceof LeadApiError ? e.message : 'Could not start the payment. Please try again.' });
      return;
    }
    const key = PUBLIC_KEY_ID || order.key_id;
    if (!key) { setBusyId(null); setResult({ tone: 'err', text: 'Online payments are not set up yet. Please contact support.' }); return; }
    activeOrder.current = { gatewayId: order.order_id, localId: order.local_order_id };
    const rzp = new window.Razorpay({
      key,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: 'College Decision',
      description: `${order.package_name} · ${credits(order.total_credits)} credits`,
      prefill: { name: userName, email: userEmail },
      notes: { order_number: order.order_number, college: collegeName.slice(0, 200) },
      theme: { color: '#2563eb' },
      handler: (response: RazorpayResponse) => { void verify(response, order.local_order_id); },
      modal: {
        ondismiss: () => {
          if (activeOrder.current?.localId !== order.local_order_id) return;
          activeOrder.current = null;
          setBusyId(null);
          // Closed after a failed attempt: keep the failure message instead of "cancelled".
          if (failedOrder.current !== order.local_order_id) setResult({ tone: 'warn', text: 'Payment cancelled. No money was taken and no credits were added. You can try again any time.' });
          void loadOrders(1);
        }
      }
    });
    rzp.on('payment.failed', (failure) => {
      failedOrder.current = order.local_order_id;
      void markFailed(order.local_order_id, failure);
      const reason = failure.error?.description || 'The payment failed.';
      setResult({ tone: 'err', text: `${reason} No credits were added. You can retry in the payment window or choose another payment method.` });
    });
    rzp.open();
  }

  async function openInvoice(orderId: number) {
    try {
      const res = await leadsApi<InvoiceResponse>(`${base}/orders/${orderId}/invoice`);
      setInvoice({ title: res.data.invoice.title, number: res.data.invoice.invoice_number, html: res.data.html });
    } catch (e) {
      push(e instanceof LeadApiError ? e.message : 'Could not open the receipt.', 'err');
    }
  }

  function printInvoice() {
    const w = frameRef.current?.contentWindow;
    if (w) { w.focus(); w.print(); }
  }

  function downloadInvoice() {
    if (!invoice) return;
    const url = URL.createObjectURL(new Blob([invoice.html], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.number}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  const pages = Math.max(1, Math.ceil(ordersMeta.total / ordersMeta.perPage));
  return <>
    <div className="cpn-head">
      <div><h1>Buy credits</h1><p>Credits are used to unlock student leads for {collegeName}.</p></div>
      <div className="cpl-head-actions"><Link className="cpn-btn ghost" href="/college/leads/available">Back to Available Leads</Link></div>
    </div>

    {info?.test_mode ? <div className="cpl-notice warn" role="note"><span><strong>Test mode:</strong> payments use Razorpay test keys. No real money is charged.</span></div> : null}
    {info?.wallet_frozen ? <div className="cpl-notice err" role="alert"><span>Your credit wallet is frozen, so purchases are paused. Please contact <Link href="/college/support">Support</Link>.</span></div> : null}
    {result ? <div className={`cpc-result ${result.tone}`} role={result.tone === 'ok' ? 'status' : 'alert'}>
      {result.tone === 'ok' ? <CheckCircle2 size={18} aria-hidden="true" /> : null}
      <span>{result.text}</span>
      {result.invoiceOrderId ? <button type="button" className="cpn-btn small ghost" onClick={() => void openInvoice(result.invoiceOrderId!)}><FileText size={14} aria-hidden="true" /> View receipt</button> : null}
      <button type="button" className="cpl-icon-btn" aria-label="Dismiss" onClick={() => setResult(null)}><X size={16} /></button>
    </div> : null}

    <section className="cpn-card cpc-balance">
      <div>
        <h2>Your balance</h2>
        <p className="cpl-big-number" data-testid="credit-balance">{credits(balance)} <small>credits</small></p>
      </div>
      <p className="muted small">1 credit is used per credit of lead price. Credits do not expire while your account is active. See our <Link href="/refund-policy">Refund policy</Link>.</p>
    </section>

    <section className="cpn-card">
      <div className="cpc-section-head">
        <h2>Choose a credit package</h2>
        <span className="muted small">All prices are inclusive of GST. No extra charges.</span>
      </div>
      {loadError ? <div className="cpl-notice err"><span>{loadError}</span><button type="button" className="cpn-btn small ghost" onClick={() => void loadPackages()}><RefreshCw size={14} aria-hidden="true" /> Retry</button></div> : null}
      {!info && !loadError ? <div className="cpc-packages">{[0, 1, 2].map((i) => <div key={i} className="cpl-card skeleton" />)}</div> : null}
      {info && !info.payments_enabled ? <div className="cpl-notice warn"><span>Online payments are not set up yet. Our team can add credits for you: raise a request from <Link href="/college/support">Support</Link>.</span></div> : null}
      {info && info.packages.length === 0 ? <p className="muted">No credit packages are available right now. Please check back soon or contact <Link href="/college/support">Support</Link>.</p> : null}
      {info && info.packages.length ? <div className="cpc-packages">
        {info.packages.map((p) => <article key={p.id} className={`cpc-package${p.is_popular ? ' popular' : ''}`} data-testid="credit-package">
          {p.is_popular ? <span className="cpc-popular"><Star size={12} aria-hidden="true" /> Popular</span> : null}
          <h3>{p.name}</h3>
          <p className="cpc-credits"><Coins size={18} aria-hidden="true" /> <strong>{credits(p.total_credits)}</strong> credits</p>
          <p className="cpc-split">{credits(p.base_credits)} credits{p.bonus_credits ? <> + <span className="cpc-bonus">{credits(p.bonus_credits)} bonus</span></> : null}</p>
          <dl className="cpc-price">
            <div className="total"><dt>Price <span className="muted small">(incl. GST)</span></dt><dd>{rupees(p.price_inr)}</dd></div>
          </dl>
          <button type="button" className="cpn-btn cpc-buy" disabled={Boolean(busyId) || !info.payments_enabled || info.wallet_frozen} onClick={() => void buy(p)}>
            {busyId === p.id ? 'Opening payment…' : 'Buy now'}
          </button>
        </article>)}
      </div> : null}

      <details className="cpc-billing" open={showBilling} onToggle={(e) => setShowBilling((e.target as HTMLDetailsElement).open)}>
        <summary>Billing details for the receipt (optional)</summary>
        <div className="cpc-billing-grid">
          <label>Billing name<input value={billing.billing_name} maxLength={200} onChange={(e) => setBilling({ ...billing, billing_name: e.target.value })} placeholder={collegeName} /></label>
          <label className="wide">Billing address<textarea rows={2} maxLength={500} value={billing.billing_address} onChange={(e) => setBilling({ ...billing, billing_address: e.target.value })} /></label>
        </div>
        <p className="muted small">These details are printed on your payment receipt.</p>
      </details>
      <p className="muted small cpc-secure">Payments are processed securely by Razorpay (UPI, cards, net banking, wallets). Credits are added only after the payment is confirmed.</p>
    </section>

    <section className="cpn-card">
      <div className="cpc-section-head">
        <h2>Purchase history</h2>
        <button type="button" className="cpn-btn small ghost" onClick={() => void loadOrders(ordersMeta.page)} disabled={ordersLoading}><RefreshCw size={14} aria-hidden="true" /> Refresh</button>
      </div>
      {orders.length === 0 && !ordersLoading ? <p className="muted">No purchases yet.</p> : null}
      {orders.length ? <div className="cpc-table-wrap"><table className="cpn-table">
        <thead><tr><th>Date</th><th>Order</th><th>Package</th><th>Credits</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead>
        <tbody>{orders.map((o) => <tr key={o.id}>
          <td>{when(o.paid_at || o.created_at)}</td>
          <td>{o.order_number}</td>
          <td>{o.package_name}</td>
          <td>{credits(o.total_credits)}</td>
          <td>{rupees(o.total_payable_inr)}</td>
          <td><span className={`cpl-badge ${STATUS_TONE[o.status]}`} title={o.status === 'failed' && o.failed_reason ? o.failed_reason : undefined}>{STATUS_LABEL[o.status]}</span></td>
          <td>{o.invoice_number ? <button type="button" className="cpn-btn small ghost" onClick={() => void openInvoice(o.id)}><FileText size={14} aria-hidden="true" /> View / Print</button> : <span className="muted">—</span>}</td>
        </tr>)}</tbody>
      </table></div> : null}
      {pages > 1 ? <div className="cpl-pager">
        <button type="button" className="cpn-btn small ghost" disabled={ordersMeta.page <= 1} onClick={() => void loadOrders(ordersMeta.page - 1)}>Previous</button>
        <span className="small">Page {ordersMeta.page} of {pages}</span>
        <button type="button" className="cpn-btn small ghost" disabled={ordersMeta.page >= pages} onClick={() => void loadOrders(ordersMeta.page + 1)}>Next</button>
      </div> : null}
    </section>

    {invoice ? <div className="cpl-modal-backdrop" role="dialog" aria-modal="true" aria-label={invoice.title} onClick={(e) => e.target === e.currentTarget && setInvoice(null)}>
      <div className="cpl-modal cpc-invoice-modal">
        <div className="cpl-modal-head"><h2><FileText size={18} aria-hidden="true" /> {invoice.title} {invoice.number}</h2><button type="button" className="cpl-icon-btn" aria-label="Close" onClick={() => setInvoice(null)}><X size={18} /></button></div>
        <div className="cpl-modal-body"><iframe ref={frameRef} title={`${invoice.title} ${invoice.number}`} className="cpc-invoice-frame" sandbox="allow-same-origin allow-modals" srcDoc={invoice.html} /></div>
        <div className="cpl-modal-foot">
          <button type="button" className="cpn-btn ghost" onClick={downloadInvoice}>Download</button>
          <button type="button" className="cpn-btn" onClick={printInvoice}><Printer size={15} aria-hidden="true" /> Print / Save as PDF</button>
        </div>
      </div>
    </div> : null}
    <Toasts toasts={toasts} dismiss={dismiss} />
  </>;
}
