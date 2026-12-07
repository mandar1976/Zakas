import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText, ShieldCheck, Tag } from 'lucide-react';
import type { CartItem, CouponInfo, Language, OrderRecord, UserProfile } from '../types';
import { UI_COPY } from '../data/staticContent';
import { formatINR } from '../lib/format';
import { SafeImage } from './SafeImage';

interface CheckoutViewProps {
  items: CartItem[];
  lang: Language;
  user: UserProfile | null;
  token: string | null;
  coupons: CouponInfo[];
  settings: Record<string, string>;
  onBack: () => void;
  onOrderPlaced: (order: OrderRecord) => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onTrackOrder: (orderNumber: string) => void;
}

const INDIAN_STATES = [
  'Maharashtra', 'Karnataka', 'Gujarat', 'Delhi', 'Tamil Nadu', 'Telangana',
  'Kerala', 'Rajasthan', 'West Bengal', 'Uttar Pradesh', 'Madhya Pradesh',
  'Punjab', 'Haryana', 'Goa', 'Andhra Pradesh', 'Bihar', 'Odisha', 'Assam',
];

export function CheckoutView({
  items,
  lang,
  user,
  token,
  coupons,
  settings,
  onBack,
  onOrderPlaced,
  onOpenInvoice,
  onTrackOrder,
}: CheckoutViewProps) {
  const copy = UI_COPY[lang];
  const freeThreshold = Number(settings.free_shipping_threshold || 499);
  const flatShipping = Number(settings.flat_shipping_charge || 49);
  const gstRate = Number(settings.default_gst_rate || 5);

  const [fullName, setFullName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number; description: string } | null>(null);
  const [couponError, setCouponError] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'UPI' | 'RAZORPAY'>('COD');
  const [upiRef, setUpiRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (!token) return;
    fetch('/api/me/addresses', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        const def = d.addresses?.[0];
        if (def) {
          setFullName(def.fullName || user?.name || '');
          setPhone(def.phone || '');
          setLine1(def.line1 || '');
          setLine2(def.line2 || '');
          setCity(def.city || '');
          setState(def.state || 'Maharashtra');
          setPincode(def.pincode || '');
        }
      })
      .catch(() => {});
  }, [token, user]);

  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const discount = appliedCoupon?.discountAmount ?? 0;
  const discounted = Math.max(0, subtotal - discount);
  const delivery = discounted >= freeThreshold || subtotal === 0 ? 0 : flatShipping;
  const gstAmount = Number(((discounted * gstRate) / (100 + gstRate)).toFixed(2));
  const total = Number((discounted + delivery).toFixed(2));

  const applyCoupon = async (codeToTry?: string) => {
    const code = (codeToTry ?? couponInput).trim().toUpperCase();
    setCouponError('');
    if (!code) return;
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponError(data.error || 'Invalid coupon.');
      return;
    }
    setCouponInput(data.code);
    setAppliedCoupon({
      code: data.code,
      discountAmount: data.discountAmount,
      description: data.description,
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      let gatewayOrderId = '';
      let gatewayPaymentId = '';

      if (paymentMethod === 'RAZORPAY') {
        const r = await fetch('/api/payments/razorpay/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: total }),
        });
        const rData = await r.json();
        if (!r.ok) throw new Error(rData.error || 'Could not initialize Razorpay.');
        gatewayOrderId = rData.gatewayOrderId;
        gatewayPaymentId = rData.mode === 'sandbox' ? `pay_sbx_${Date.now()}` : '';
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: items.map((i) => ({ variationId: i.variationId, quantity: i.quantity })),
          customerEmail,
          shippingAddress: { fullName, phone, line1, line2, city, state, pincode },
          couponCode: appliedCoupon?.code || '',
          paymentMethod,
          upiRef: paymentMethod === 'UPI' ? upiRef : '',
          gatewayOrderId,
          gatewayPaymentId,
          saveAddress,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
        return;
      }
      setConfirmedOrder(data.order);
      onOrderPlaced(data.order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white border border-[#E4DBD0] rounded-lg p-8 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-[#1E5A3B] mx-auto" />
          <div>
            <p className="text-xs font-mono text-[#1E5A3B] font-semibold">
              Order #{confirmedOrder.orderNumber} Confirmed
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#1F1712] mt-1">
              Preparing your fresh spice shipment
            </h1>
            <p className="text-sm text-[#5C4B3E] mt-2">
              An order confirmation and GST summary have been prepared for{' '}
              <span className="font-medium text-[#1F1712]">{confirmedOrder.customerEmail}</span>.
            </p>
          </div>
          <div className="bg-[#FDFBF7] border border-[#EFE8DC] rounded-md p-4 text-left text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#5C4B3E]">Total Payable ({confirmedOrder.paymentMethod})</span>
              <span className="font-mono font-semibold text-[#1F1712] tabular-nums">
                {formatINR(confirmedOrder.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C4B3E]">Payment Status</span>
              <span className="font-medium text-[#1F1712]">{confirmedOrder.paymentStatus}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C4B3E]">Included GST (5%)</span>
              <span className="font-mono tabular-nums">{formatINR(confirmedOrder.gstAmount)}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenInvoice(confirmedOrder)}
              className="px-4 py-2.5 text-sm font-semibold bg-[#1F1712] text-white rounded-md inline-flex items-center gap-2 hover:bg-[#3A2D25]"
            >
              <FileText className="w-4 h-4" />
              {copy.downloadInvoice}
            </button>
            <button
              type="button"
              onClick={() => onTrackOrder(confirmedOrder.orderNumber)}
              className="px-4 py-2.5 text-sm font-semibold border border-[#1F1712] text-[#1F1712] rounded-md hover:bg-[#F5EFE6]"
            >
              Track Shipment
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold">Your bag is empty</h1>
        <p className="text-sm text-[#5C4B3E] mt-2">Add spices to your bag before checking out.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 px-5 py-2.5 bg-[#9B1C1C] text-white text-sm font-semibold rounded-md"
        >
          Browse Spices
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#5C4B3E] hover:text-[#1F1712] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Continue Shopping
      </button>

      <h1 className="font-display text-3xl font-semibold text-[#1F1712] mb-8">Checkout &amp; GST Billing</h1>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Shipping + Payment */}
        <div className="lg:col-span-7 space-y-8">
          <section className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1F1712]">1. Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">10-Digit Mobile *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^\d+]/g, ''))}
                  placeholder="9822011223"
                  className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Email (for GST invoice &amp; updates) *</label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Address Line 1 *</label>
              <input
                type="text"
                required
                value={line1}
                onChange={(e) => setLine1(e.target.value)}
                placeholder="Flat / House No., Building, Street"
                className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Landmark / Area (optional)</label>
              <input
                type="text"
                value={line2}
                onChange={(e) => setLine2(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">State *</label>
                <select
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md bg-white"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Pincode *</label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="411004"
                  className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md font-mono"
                />
              </div>
            </div>
            {user && (
              <label className="flex items-center gap-2 text-xs text-[#5C4B3E] pt-1">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                />
                Save this shipping address to my account
              </label>
            )}
          </section>

          <section className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1F1712]">2. Payment Method</h2>
            <div className="space-y-3">
              {settings.payment_cod_enabled !== 'false' && (
                <label className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer ${paymentMethod === 'COD' ? 'border-[#9B1C1C] bg-[#FDFBF7]' : 'border-[#E4DBD0]'}`}>
                  <input
                    type="radio"
                    name="payMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1F1712]">Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#5C4B3E]">Pay in cash or UPI upon delivery. Available across serviceable Indian pincodes.</p>
                  </div>
                </label>
              )}

              {settings.payment_upi_enabled !== 'false' && (
                <label className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer ${paymentMethod === 'UPI' ? 'border-[#9B1C1C] bg-[#FDFBF7]' : 'border-[#E4DBD0]'}`}>
                  <input
                    type="radio"
                    name="payMethod"
                    checked={paymentMethod === 'UPI'}
                    onChange={() => setPaymentMethod('UPI')}
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#1F1712]">Direct UPI (GPay, PhonePe, Paytm, BHIM)</p>
                    <p className="text-xs text-[#5C4B3E]">
                      Pay to UPI ID <span className="font-mono font-medium text-[#1F1712]">{settings.store_upi_id || 'swadista.masala@upi'}</span> and enter your 12-digit UTR / reference below.
                    </p>
                    {paymentMethod === 'UPI' && (
                      <input
                        type="text"
                        required
                        minLength={6}
                        value={upiRef}
                        onChange={(e) => setUpiRef(e.target.value)}
                        placeholder="Enter UPI UTR / Transaction Reference ID"
                        className="mt-3 w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md font-mono bg-white"
                      />
                    )}
                  </div>
                </label>
              )}

              {settings.payment_razorpay_enabled !== 'false' && (
                <label className={`flex items-start gap-3 p-4 rounded-md border cursor-pointer ${paymentMethod === 'RAZORPAY' ? 'border-[#9B1C1C] bg-[#FDFBF7]' : 'border-[#E4DBD0]'}`}>
                  <input
                    type="radio"
                    name="payMethod"
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1F1712]">Razorpay Secure Gateway (Cards, NetBanking, Wallets)</p>
                    <p className="text-xs text-[#5C4B3E]">
                      Server-verified HMAC signature flow. Card details are never stored on our servers.
                    </p>
                  </div>
                </label>
              )}
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-[#5C4B3E]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1E5A3B]" />
              Zero card details stored. Payment secrets are restricted to server environment variables.
            </p>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#1F1712]">Order Summary</h2>
          <div className="divide-y divide-[#EFE8DC] max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.variationId} className="py-3 first:pt-0 flex items-center gap-3">
                <SafeImage src={item.imageUrl} alt={item.nameEn} className="w-14 h-12 rounded object-cover shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#1F1712] truncate">{lang === 'mr' ? item.nameMr : item.nameEn}</p>
                  <p className="text-xs text-[#5C4B3E] tabular-nums">{item.weightLabel} × {item.quantity}</p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Coupon */}
          <div className="pt-3 border-t border-[#EFE8DC] space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Coupon code (e.g. SWAD10)"
                className="flex-1 px-3 py-2 text-xs font-mono border border-[#D8CEC1] rounded-md"
              />
              <button
                type="button"
                onClick={() => applyCoupon()}
                className="px-4 py-2 text-xs font-semibold border border-[#1F1712] rounded-md hover:bg-[#1F1712] hover:text-white transition-colors"
              >
                Apply
              </button>
            </div>
            {coupons.length > 0 && !appliedCoupon && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5C4B3E]">
                <span className="inline-flex items-center gap-1"><Tag className="w-3 h-3" /> Available:</span>
                {coupons.slice(0, 3).map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => applyCoupon(c.code)}
                    className="font-mono underline text-[#9B1C1C] hover:text-[#7A1414]"
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            )}
            {couponError && <p className="text-xs text-[#9B1C1C]">{couponError}</p>}
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-[#1E5A3B]">
                <span>Applied <strong>{appliedCoupon.code}</strong> (-{formatINR(appliedCoupon.discountAmount)})</span>
                <button type="button" onClick={() => setAppliedCoupon(null)} className="underline text-[#5C4B3E]">Remove</button>
              </div>
            )}
          </div>

          {/* Math */}
          <div className="pt-3 border-t border-[#EFE8DC] space-y-2 text-sm">
            <div className="flex justify-between text-[#5C4B3E]">
              <span>{copy.subtotal}</span>
              <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#1E5A3B]">
                <span>{copy.discount}</span>
                <span className="font-mono tabular-nums">-{formatINR(discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C4B3E] text-xs">
              <span>{copy.gst}</span>
              <span className="font-mono tabular-nums">{formatINR(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-[#5C4B3E]">
              <span>{copy.delivery}</span>
              <span className="font-mono tabular-nums">{delivery === 0 ? copy.free : formatINR(delivery)}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#1F1712] pt-3 border-t border-[#1F1712]">
              <span>{copy.total}</span>
              <span className="font-mono tabular-nums">{formatINR(total)}</span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-[#9B1C1C] bg-[#9B1C1C]/8 border border-[#9B1C1C]/20 rounded-md px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-4 bg-[#9B1C1C] hover:bg-[#7A1414] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors"
          >
            {submitting ? 'Confirming Order…' : `${copy.placeOrder} · ${formatINR(total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
