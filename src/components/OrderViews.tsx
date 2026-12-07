import { useEffect, useState } from 'react';
import { FileText, Package, Search } from 'lucide-react';
import type { Language, OrderRecord, Product, ProductVariation, UserProfile } from '../types';
import { formatDateIN, formatINR } from '../lib/format';
import { ProductCard } from './ProductCard';

const STATUS_STEPS = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED'] as const;

export function TrackOrderView({
  initialOrderNumber,
  onOpenInvoice,
}: {
  initialOrderNumber?: string;
  onOpenInvoice: (order: OrderRecord) => void;
}) {
  const [query, setQuery] = useState(initialOrderNumber || '');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = async (code: string) => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setOrder(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Order not found.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Could not check order right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber) {
      setQuery(initialOrderNumber);
      lookup(initialOrderNumber);
    }
  }, [initialOrderNumber]);

  const currentIdx = order
    ? STATUS_STEPS.indexOf(order.orderStatus as (typeof STATUS_STEPS)[number])
    : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-14 space-y-8">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712]">Track Your Order</h1>
        <p className="text-sm text-[#5C4B3E] mt-2">
          Enter your Swadista order number to check live stone-mill packing and courier progress.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookup(query);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value.toUpperCase())}
          placeholder="e.g. SWD-2026-1003"
          className="flex-1 px-4 py-3 text-sm font-mono bg-white border border-[#D8CEC1] rounded-md"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Search className="w-4 h-4" />
          {loading ? 'Checking…' : 'Track'}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C4B3E]">
        <span>Sample orders:</span>
        {['SWD-2026-1001', 'SWD-2026-1003', 'SWD-2026-1004'].map((num) => (
          <button
            key={num}
            type="button"
            onClick={() => {
              setQuery(num);
              lookup(num);
            }}
            className="font-mono underline hover:text-[#9B1C1C]"
          >
            {num}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-[#9B1C1C] bg-[#9B1C1C]/8 border border-[#9B1C1C]/20 rounded-md px-4 py-3">
          {error}
        </p>
      )}

      {order && (
        <div className="bg-white border border-[#E4DBD0] rounded-lg p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFE8DC] pb-4">
            <div>
              <p className="font-mono text-sm font-semibold text-[#1F1712]">{order.orderNumber}</p>
              <p className="text-xs text-[#5C4B3E] mt-0.5">
                Placed {formatDateIN(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenInvoice(order)}
              className="px-3.5 py-2 text-xs font-semibold border border-[#1F1712] rounded-md inline-flex items-center gap-1.5 hover:bg-[#1F1712] hover:text-white transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              View GST Invoice
            </button>
          </div>

          {order.orderStatus === 'CANCELLED' ? (
            <p className="text-sm font-medium text-[#9B1C1C]">This order was cancelled.</p>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {STATUS_STEPS.map((step, i) => {
                const reached = i <= currentIdx;
                return (
                  <div key={step} className="space-y-2">
                    <div className={`h-1.5 rounded-full ${reached ? 'bg-[#1E5A3B]' : 'bg-[#EFE8DC]'}`} />
                    <p className={`text-[11px] font-medium ${reached ? 'text-[#1F1712]' : 'text-[#8A796B]'}`}>
                      {step.charAt(0) + step.slice(1).toLowerCase()}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-sm text-[#3A2D25] bg-[#FDFBF7] border border-[#EFE8DC] rounded-md p-4">
            {order.trackingNote}
          </p>

          <div className="divide-y divide-[#EFE8DC] text-sm">
            {(order.items ?? []).map((item) => (
              <div key={item.id} className="py-2.5 flex justify-between">
                <span>
                  {item.productName} <span className="text-[#5C4B3E]">({item.weightLabel}) × {item.quantity}</span>
                </span>
                <span className="font-mono tabular-nums">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
            <div className="pt-3 flex justify-between font-semibold">
              <span>Total Paid / Payable</span>
              <span className="font-mono tabular-nums">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function MyOrdersView({
  user,
  token,
  onSignIn,
  onOpenInvoice,
  onTrack,
}: {
  user: UserProfile | null;
  token: string | null;
  onSignIn: () => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onTrack: (orderNumber: string) => void;
}) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    fetch('/api/me/orders', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [token]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <Package className="w-10 h-10 text-[#B4A698] mx-auto" />
        <h1 className="font-display text-3xl font-semibold">Sign in to view your orders</h1>
        <p className="text-sm text-[#5C4B3E]">Access order history, live tracking, and GST tax invoices.</p>
        <button
          type="button"
          onClick={onSignIn}
          className="px-5 py-2.5 bg-[#9B1C1C] text-white text-sm font-semibold rounded-md"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-14 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1712]">My Orders</h1>
        <p className="text-sm text-[#5C4B3E] mt-1">Signed in as {user.email}</p>
      </div>

      {loading ? (
        <p className="text-sm text-[#5C4B3E]">Loading your orders…</p>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-[#E4DBD0] rounded-lg p-10 text-center text-sm text-[#5C4B3E]">
          You have not placed any orders with this email yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((o) => (
            <div key={o.id} className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-sm font-semibold text-[#1F1712]">{o.orderNumber}</p>
                  <p className="text-xs text-[#5C4B3E]">
                    {formatDateIN(o.createdAt)} · {o.orderStatus} · {o.paymentMethod} ({o.paymentStatus})
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-base font-semibold tabular-nums">{formatINR(o.totalAmount)}</span>
                  <button
                    type="button"
                    onClick={() => onOpenInvoice(o)}
                    className="px-3 py-1.5 text-xs font-medium border border-[#D8CEC1] rounded-md hover:border-[#1F1712]"
                  >
                    GST Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrack(o.orderNumber)}
                    className="px-3 py-1.5 text-xs font-medium bg-[#1F1712] text-white rounded-md"
                  >
                    Track
                  </button>
                </div>
              </div>
              <p className="text-xs text-[#5C4B3E]">
                {(o.items ?? []).map((i) => `${i.productName} (${i.weightLabel}) × ${i.quantity}`).join(' · ')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function WishlistView({
  products,
  wishlistIds,
  lang,
  onToggleWishlist,
  onOpenProduct,
  onAddToBag,
  onBrowseShop,
}: {
  products: Product[];
  wishlistIds: number[];
  lang: Language;
  onToggleWishlist: (id: number) => void;
  onOpenProduct: (slug: string) => void;
  onAddToBag: (p: Product, v: ProductVariation, q: number) => void;
  onBrowseShop: () => void;
}) {
  const saved = products.filter((p) => wishlistIds.includes(p.id));
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#1F1712]">Saved Wishlist</h1>
        <p className="text-sm text-[#5C4B3E] mt-1">{saved.length} spice(s) saved for later.</p>
      </div>
      {saved.length === 0 ? (
        <div className="bg-white border border-[#E4DBD0] rounded-lg p-12 text-center">
          <p className="text-sm text-[#5C4B3E]">Tap the heart icon on any spice to save it here.</p>
          <button
            type="button"
            onClick={onBrowseShop}
            className="mt-4 px-5 py-2.5 bg-[#9B1C1C] text-white text-sm font-semibold rounded-md"
          >
            Explore Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {saved.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              lang={lang}
              isWishlisted
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={onOpenProduct}
              onAddToBag={onAddToBag}
            />
          ))}
        </div>
      )}
    </div>
  );
}
