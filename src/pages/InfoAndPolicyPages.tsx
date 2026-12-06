import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Clock } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatPkr } from '../lib/format';
import { useStore } from '../context/StoreContext';

const FAQS = [
  {
    q: 'Do you deliver gym equipment outside Lahore, Karachi, and Islamabad?',
    a: 'Yes. We deliver nationwide across Pakistan via TCS, Leopards, Trax, and dedicated freight partners. Major metro orders typically arrive in 2–4 business days; regional and nationwide deliveries take 3–8 business days.',
  },
  {
    q: 'When is Cash on Delivery (COD) available?',
    a: 'COD is available on most accessories, dumbbells, resistance kits, and small-to-medium parcels up to city zone limits. Heavy freight equipment such as power racks and motorized treadmills outside major metros require online card payment.',
  },
  {
    q: 'Are your online card payments secure?',
    a: 'All card transactions run through a tokenized payment gateway session supporting Visa, Mastercard, and PayPak. NeonFit Store never collects or stores your raw card number, CVV, or PIN.',
  },
  {
    q: 'How do returns and warranty claims work?',
    a: 'Unused items in original packaging can be returned within 7 days of delivery. Structural frame welds and motorized units carry 1–5 year warranties as listed on each product page.',
  },
];

export function AboutPage() {
  const { storefront, navigate } = useStore();
  const content = storefront?.siteContent;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-14">
      <section className="space-y-4">
        <p className="text-xs font-medium text-[#22D3EE]">About NeonFit Store</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F3F4F6] max-w-3xl" style={{ textWrap: 'balance' }}>
          Built to bring reliable, commercial-grade training equipment to Pakistani homes and studios.
        </h1>
        <p className="text-base text-[#9CA3AF] leading-relaxed max-w-3xl">
          Buying heavy gym hardware online in Pakistan has traditionally meant vague pricing, unverified weights, and unpredictable shipping. NeonFit Store standardizes every order with verified PKR pricing, exact weight and dimension specifications, transparent delivery calculations, and tracked nationwide fulfilment from our Lahore hub.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Verified Specifications</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Every barbell, dumbbell, and steel rack lists exact weight tolerances, steel gauge, and footprint dimensions before checkout.
          </p>
        </div>
        <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Server-Calculated Delivery</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Shipping fees and COD eligibility are calculated transparently by city zone and parcel weight with zero hidden surcharges.
          </p>
        </div>
        <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Direct Support</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Our Lahore dispatch desk handles assembly guidance, warranty claims, and courier tracking from {content?.supportHours || 'Mon–Sat'}.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#F3F4F6]">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <details
              key={item.q}
              className="bg-[#151B23] border border-white/10 rounded-xl p-5 group"
            >
              <summary className="text-sm font-semibold text-[#F3F4F6] cursor-pointer list-none flex items-center justify-between gap-4">
                <span>{item.q}</span>
                <span className="text-[#B6FF3B] font-mono-num text-base">+</span>
              </summary>
              <p className="mt-3 text-sm text-[#9CA3AF] leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <div className="bg-[#151B23] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#F3F4F6]">Ready to outfit your training space?</h2>
          <p className="text-sm text-[#9CA3AF] mt-1">Browse all 8 equipment categories or message our support team.</p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-5 py-2.5 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold"
          >
            Shop Equipment
          </button>
          <button
            type="button"
            onClick={() => navigate('/contact')}
            className="px-5 py-2.5 rounded-lg border border-white/15 text-sm text-[#F3F4F6]"
          >
            Contact Us
          </button>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { storefront } = useStore();
  const content = storefront?.siteContent;

  const [type, setType] = useState<'Contact' | 'Return' | 'Complaint'>('Contact');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest<{ ticket: { id: string } }>('/api/support', {
        method: 'POST',
        body: JSON.stringify({ type, name, phone, email, orderNumber, message }),
      });
      setSubmittedId(res.ticket.id);
      setName('');
      setPhone('');
      setEmail('');
      setOrderNumber('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">Contact &amp; Support</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Reach our Lahore support team for product advice, return/exchange requests, or order assistance.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#B6FF3B] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#9CA3AF]">Phone / WhatsApp Support</p>
                <p className="font-mono-num text-[#F3F4F6] font-medium mt-0.5">
                  {content?.supportPhone || '+92 300 0458210'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#22D3EE] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#9CA3AF]">Email</p>
                <p className="text-[#F3F4F6] font-medium mt-0.5">
                  {content?.supportEmail || 'support@neonfit.pk'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-[#B6FF3B] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#9CA3AF]">Support Hours</p>
                <p className="text-[#F3F4F6] mt-0.5">
                  {content?.supportHours || 'Monday – Saturday, 10:00 AM – 7:00 PM PKT'}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#22D3EE] mt-1 shrink-0" />
              <div>
                <p className="text-xs text-[#9CA3AF]">Fulfilment Warehouse</p>
                <p className="text-[#F3F4F6] mt-0.5 leading-relaxed">
                  {content?.warehouseAddress || 'Plot 14-B, Industrial Sector, Kot Lakhpat, Lahore'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#151B23] border border-white/10 rounded-xl p-6 sm:p-8">
          {submittedId ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#B6FF3B] mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#F3F4F6]">Request Received</h2>
              <p className="text-sm text-[#9CA3AF]">
                Ticket reference <span className="font-mono-num text-[#22D3EE]">{submittedId}</span> has been logged with our support desk.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedId(null)}
                className="mt-2 px-4 py-2 rounded-lg bg-[#1B222C] text-xs font-medium text-[#F3F4F6]"
              >
                Submit Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Send a Request</h2>

              {error && (
                <div className="bg-rose-950/50 border border-rose-500/40 rounded-lg p-3 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs text-[#9CA3AF] mb-1.5">Request Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Contact', 'Return', 'Complaint'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={`py-2 rounded-lg text-xs font-semibold border ${
                        type === t
                          ? 'bg-[#B6FF3B] text-[#0B0F14] border-[#B6FF3B]'
                          : 'bg-[#0B0F14] text-[#D1D5DB] border-white/15'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sup-name" className="block text-xs text-[#9CA3AF] mb-1">
                    Your Name *
                  </label>
                  <input
                    id="sup-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label htmlFor="sup-phone" className="block text-xs text-[#9CA3AF] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    id="sup-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num text-[#F3F4F6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sup-email" className="block text-xs text-[#9CA3AF] mb-1">
                    Email (Optional)
                  </label>
                  <input
                    id="sup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                  />
                </div>
                <div>
                  <label htmlFor="sup-order" className="block text-xs text-[#9CA3AF] mb-1">
                    Order Number (If applicable)
                  </label>
                  <input
                    id="sup-order"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="NF-2026-1001"
                    className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm font-mono-num uppercase text-[#F3F4F6]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="sup-msg" className="block text-xs text-[#9CA3AF] mb-1">
                  Message *
                </label>
                <textarea
                  id="sup-msg"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-[#0B0F14] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-[#F3F4F6]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-lg bg-[#B6FF3B] text-[#0B0F14] text-sm font-semibold hover:bg-[#c8ff66] disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Support Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({ kind }: { kind: 'shipping' | 'returns' | 'privacy' }) {
  const { storefront, navigate } = useStore();
  const content = storefront?.siteContent;
  const rules = storefront?.deliveryRules || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-4">
        <button
          type="button"
          onClick={() => navigate('/policies/shipping')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold ${
            kind === 'shipping' ? 'bg-[#B6FF3B] text-[#0B0F14]' : 'bg-[#151B23] text-[#D1D5DB]'
          }`}
        >
          Shipping &amp; Delivery
        </button>
        <button
          type="button"
          onClick={() => navigate('/policies/returns')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold ${
            kind === 'returns' ? 'bg-[#B6FF3B] text-[#0B0F14]' : 'bg-[#151B23] text-[#D1D5DB]'
          }`}
        >
          Returns, Refunds &amp; Warranty
        </button>
        <button
          type="button"
          onClick={() => navigate('/policies/privacy')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold ${
            kind === 'privacy' ? 'bg-[#B6FF3B] text-[#0B0F14]' : 'bg-[#151B23] text-[#D1D5DB]'
          }`}
        >
          Privacy &amp; Terms
        </button>
      </div>

      {kind === 'shipping' && (
        <div className="space-y-6">
          <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">
            Shipping &amp; Delivery Policy (Pakistan)
          </h1>
          <p className="text-sm text-[#D1D5DB] leading-relaxed">
            {content?.shippingPolicySummary}
          </p>

          <div className="bg-[#151B23] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-white/10 text-sm font-semibold text-[#F3F4F6]">
              Delivery Zone Rates &amp; COD Rules
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0B0F14] text-[#9CA3AF]">
                  <tr>
                    <th className="py-3 px-4">Zone</th>
                    <th className="py-3 px-4">Cities</th>
                    <th className="py-3 px-4">Base Fee</th>
                    <th className="py-3 px-4">Free Standard Over</th>
                    <th className="py-3 px-4">COD Cap</th>
                    <th className="py-3 px-4">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#D1D5DB]">
                  {rules.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-medium text-[#F3F4F6]">{r.zoneName}</td>
                      <td className="py-3 px-4 text-[#9CA3AF]">{r.cities.join(', ')}</td>
                      <td className="py-3 px-4 font-mono-num">{formatPkr(r.baseFeePkr)}</td>
                      <td className="py-3 px-4 font-mono-num">{formatPkr(r.freeDeliveryMinPkr)}</td>
                      <td className="py-3 px-4 font-mono-num">{formatPkr(r.codMaxOrderPkr)}</td>
                      <td className="py-3 px-4">{r.estimatedDays}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {kind === 'returns' && (
        <div className="space-y-6">
          <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">
            Returns, Refunds &amp; Warranty Policy
          </h1>
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Returns &amp; Exchanges</h2>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">{content?.returnPolicySummary}</p>
          </div>
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#F3F4F6]">Equipment Warranty</h2>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">{content?.warrantyPolicySummary}</p>
          </div>
        </div>
      )}

      {kind === 'privacy' && (
        <div className="space-y-6">
          <h1 className="font-display text-3xl font-bold text-[#F3F4F6]">
            Privacy Policy &amp; Terms of Purchase
          </h1>
          <div className="bg-[#151B23] border border-white/10 rounded-xl p-6 space-y-4 text-sm text-[#D1D5DB] leading-relaxed">
            <p>{content?.privacyPolicySummary}</p>
            <p>
              All prices are listed in Pakistani Rupees (PKR). Orders are confirmed subject to real-time stock verification at checkout. NeonFit Store reserves the right to cancel orders with invalid addresses or unreachable phone numbers after verification attempts.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
