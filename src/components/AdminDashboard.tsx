import { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import type { Banner, Category, CouponInfo, OrderRecord, Product, ProductReview, UserProfile } from '../types';
import { formatDateIN, formatINR } from '../lib/format';

type AdminTab =
  | 'overview'
  | 'products'
  | 'inventory'
  | 'categories'
  | 'orders'
  | 'coupons'
  | 'customers'
  | 'reviews'
  | 'settings';

interface AnalyticsPayload {
  stats: {
    totalSales: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    pendingOrders: number;
    completedOrders: number;
    monthlyRevenue: number;
  };
  monthlySeries: Array<{ month: string; revenue: number; orders: number }>;
  paymentSplit: Array<{ method: string; amount: number }>;
  lowStockItems: Array<{
    id: number;
    productName: string;
    weightLabel: string;
    sku: string;
    stockQuantity: number;
    lowStockThreshold: number;
  }>;
  pendingReviewsCount: number;
  unreadMessagesCount: number;
}

const IMAGE_PRESETS = [
  { label: 'Garam Masala Brass Bowl', url: '/src/assets/images/spice_garam_masala_1796576310552.jpg' },
  { label: 'Alleppey Golden Turmeric', url: '/src/assets/images/spice_turmeric_golden_1796576311270.jpg' },
  { label: 'Kashmiri Red Chilli', url: '/src/assets/images/spice_kashmiri_chilli_1796576313030.jpg' },
  { label: 'Shahi Dum Biryani & Masala', url: '/src/assets/images/spice_biryani_masala_1796576314202.jpg' },
  { label: 'Brass Masala Dabba Collection', url: '/src/assets/images/spice_whole_collection_1796576313361.jpg' },
];

export function AdminDashboard({
  user,
  token,
  settings,
  onOpenAdminAuth,
  onOpenInvoice,
  onDataMutated,
}: {
  user: UserProfile | null;
  token: string | null;
  settings: Record<string, string>;
  onOpenAdminAuth: () => void;
  onOpenInvoice: (order: OrderRecord) => void;
  onDataMutated: () => void;
}) {
  const isAdmin = Boolean(user && ['admin', 'super_admin', 'manager'].includes(user.role));
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponInfo[]>([]);
  const [customers, setCustomers] = useState<Array<UserProfile & { createdAt: string }>>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [messages, setMessages] = useState<Array<{ id: number; name: string; email: string; subject: string; message: string; createdAt: string }>>([]);
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>(settings);

  // Add product form state
  const [newProd, setNewProd] = useState({
    nameEn: '',
    nameMr: '',
    categoryId: 1,
    sku: '',
    basePrice: 165,
    stockQuantity: 45,
    origin: 'Kolhapur, Maharashtra',
    heatLevel: 'Medium',
    descriptionEn: '',
    ingredientsEn: '',
    imageUrl: IMAGE_PRESETS[0].url,
  });

  // Add category form state
  const [newCat, setNewCat] = useState({ nameEn: '', nameMr: '', descriptionEn: '' });

  // Add coupon form state
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    description: '',
    discountType: 'percent' as 'percent' | 'flat',
    discountValue: 15,
    minOrderAmount: 499,
    maxDiscount: 300,
  });

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const flash = (msg: string) => {
    setNotice(msg);
    setError('');
    window.setTimeout(() => setNotice(''), 3000);
  };

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token || ''}`,
    }),
    [token]
  );

  const loadTabData = useCallback(async () => {
    if (!isAdmin || !token) return;
    setLoading(true);
    setError('');
    try {
      const h = { Authorization: `Bearer ${token}` };
      if (tab === 'overview') {
        const r = await fetch('/api/admin/analytics', { headers: h });
        if (r.ok) setAnalytics(await r.json());
      } else if (tab === 'products' || tab === 'inventory') {
        const [pr, cr] = await Promise.all([
          fetch('/api/admin/products', { headers: h }),
          fetch('/api/admin/categories', { headers: h }),
        ]);
        if (pr.ok) setProducts((await pr.json()).products || []);
        if (cr.ok) setCategories((await cr.json()).categories || []);
      } else if (tab === 'categories') {
        const r = await fetch('/api/admin/categories', { headers: h });
        if (r.ok) setCategories((await r.json()).categories || []);
      } else if (tab === 'orders') {
        const r = await fetch('/api/admin/orders', { headers: h });
        if (r.ok) setOrders((await r.json()).orders || []);
      } else if (tab === 'coupons') {
        const r = await fetch('/api/admin/coupons', { headers: h });
        if (r.ok) setCoupons((await r.json()).coupons || []);
      } else if (tab === 'customers') {
        const r = await fetch('/api/admin/customers', { headers: h });
        if (r.ok) setCustomers((await r.json()).users || []);
      } else if (tab === 'reviews') {
        const r = await fetch('/api/admin/reviews', { headers: h });
        if (r.ok) setReviews((await r.json()).reviews || []);
      } else if (tab === 'settings') {
        const [br, mr] = await Promise.all([
          fetch('/api/admin/banners', { headers: h }),
          fetch('/api/admin/messages', { headers: h }),
        ]);
        if (br.ok) setBanners((await br.json()).banners || []);
        if (mr.ok) setMessages((await mr.json()).messages || []);
      }
    } catch {
      setError('Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, token, tab]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const downloadCsv = async (path: string, filename: string) => {
    if (!token) return;
    const res = await fetch(path, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20">
        <div className="bg-white border border-[#E4DBD0] rounded-lg p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#9B1C1C] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#1F1712]">Admin Dashboard</h1>
          <p className="text-sm text-[#5C4B3E]">
            Sign in with administrator credentials (or claim first-run admin access) to manage products, inventory, orders, coupons, GST settings, and CSV reports.
          </p>
          <button
            type="button"
            onClick={onOpenAdminAuth}
            className="px-6 py-2.5 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md"
          >
            Admin Sign In / Setup
          </button>
        </div>
      </div>
    );
  }

  const maxRev = Math.max(1, ...(analytics?.monthlySeries.map((m) => m.revenue) ?? [1]));

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'orders', label: 'Orders' },
    { id: 'products', label: 'Products' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'categories', label: 'Categories' },
    { id: 'coupons', label: 'Coupons' },
    { id: 'customers', label: 'Customers' },
    { id: 'reviews', label: 'Reviews' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4DBD0] pb-5">
        <div>
          <p className="text-xs text-[#5C4B3E]">
            Signed in as {user?.email} · {user?.role}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1F1712] mt-0.5">
            Store Administration
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadCsv('/api/admin/export/orders.csv', 'swadista-orders.csv')}
            className="px-3.5 py-2 text-xs font-medium border border-[#D8CEC1] bg-white rounded-md hover:border-[#1F1712] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Orders CSV
          </button>
          <button
            type="button"
            onClick={() => downloadCsv('/api/admin/export/inventory.csv', 'swadista-inventory.csv')}
            className="px-3.5 py-2 text-xs font-medium border border-[#D8CEC1] bg-white rounded-md hover:border-[#1F1712] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Inventory CSV
          </button>
          <button
            type="button"
            onClick={loadTabData}
            className="px-3 py-2 text-xs font-medium bg-[#1F1712] text-white rounded-md inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex items-center gap-1 overflow-x-auto p-1 bg-[#EFE8DC] rounded-lg">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id ? 'bg-white text-[#1F1712] shadow-sm' : 'text-[#5C4B3E] hover:text-[#1F1712]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="text-xs text-[#1E5A3B] bg-[#1E5A3B]/10 border border-[#1E5A3B]/20 rounded-md px-4 py-2.5">
          {notice}
        </p>
      )}
      {error && (
        <p className="text-xs text-[#9B1C1C] bg-[#9B1C1C]/10 border border-[#9B1C1C]/20 rounded-md px-4 py-2.5">
          {error}
        </p>
      )}

      {/* OVERVIEW */}
      {tab === 'overview' && analytics && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Sales', val: formatINR(analytics.stats.totalSales) },
              { label: 'Monthly Revenue', val: formatINR(analytics.stats.monthlyRevenue) },
              { label: 'Total Orders', val: String(analytics.stats.totalOrders) },
              { label: 'Pending / In-Transit', val: String(analytics.stats.pendingOrders) },
              { label: 'Completed Orders', val: String(analytics.stats.completedOrders) },
              { label: 'Active Products', val: String(analytics.stats.totalProducts) },
              { label: 'Low-Stock Packs', val: String(analytics.stats.lowStockCount), alert: analytics.stats.lowStockCount > 0 },
              { label: 'Registered Customers', val: String(analytics.stats.totalCustomers) },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-white border border-[#E4DBD0] rounded-lg p-5">
                <p className="text-xs text-[#5C4B3E]">{kpi.label}</p>
                <p className={`font-mono text-2xl font-semibold mt-1.5 tabular-nums ${kpi.alert ? 'text-[#9B1C1C]' : 'text-[#1F1712]'}`}>
                  {kpi.val}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 6-month revenue chart */}
            <div className="lg:col-span-8 bg-white border border-[#E4DBD0] rounded-lg p-6">
              <h2 className="font-display text-lg font-semibold text-[#1F1712] mb-6">
                Monthly Revenue (Last 6 Months)
              </h2>
              <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
                {analytics.monthlySeries.map((m) => {
                  const pct = Math.max(4, Math.round((m.revenue / maxRev) * 100));
                  return (
                    <div key={m.month} className="flex flex-col items-center h-full justify-end gap-2">
                      <span className="font-mono text-[10px] text-[#5C4B3E] tabular-nums">
                        {m.revenue > 0 ? formatINR(m.revenue) : '₹0'}
                      </span>
                      <div
                        className="w-full max-w-[44px] bg-[#9B1C1C] rounded-t transition-all"
                        style={{ height: `${pct}%` }}
                      />
                      <span className="text-[11px] text-[#5C4B3E] whitespace-nowrap">{m.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment Split */}
            <div className="lg:col-span-4 bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1712]">Payment Mix</h2>
              <div className="space-y-3 text-sm">
                {analytics.paymentSplit.map((p) => {
                  const totalRev = analytics.stats.totalSales || 1;
                  const pct = Math.round((p.amount / totalRev) * 100);
                  return (
                    <div key={p.method} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#1F1712]">{p.method}</span>
                        <span className="font-mono tabular-nums text-[#5C4B3E]">
                          {formatINR(p.amount)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-[#EFE8DC] rounded-full overflow-hidden">
                        <div className="h-full bg-[#C47A16]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pt-4 border-t border-[#EFE8DC] text-xs text-[#5C4B3E] space-y-1">
                <p>Pending reviews: <strong className="text-[#1F1712]">{analytics.pendingReviewsCount}</strong></p>
                <p>Unread enquiries: <strong className="text-[#1F1712]">{analytics.unreadMessagesCount}</strong></p>
              </div>
            </div>
          </div>

          {/* Low stock table */}
          <div className="bg-white border border-[#E4DBD0] rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-semibold text-[#1F1712]">Low-Stock Alert Packs</h2>
              <button type="button" onClick={() => setTab('inventory')} className="text-xs underline text-[#9B1C1C]">
                Manage full inventory
              </button>
            </div>
            {analytics.lowStockItems.length === 0 ? (
              <p className="text-sm text-[#1E5A3B]">All spice pack variations are comfortably stocked.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E4DBD0] text-left text-[#5C4B3E]">
                      <th className="py-2">Product</th>
                      <th className="py-2">Pack</th>
                      <th className="py-2">SKU</th>
                      <th className="py-2 text-right">Stock</th>
                      <th className="py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE8DC]">
                    {analytics.lowStockItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 font-medium text-[#1F1712]">{item.productName}</td>
                        <td className="py-2.5">{item.weightLabel}</td>
                        <td className="py-2.5 font-mono text-[#5C4B3E]">{item.sku}</td>
                        <td className="py-2.5 text-right font-mono font-semibold text-[#9B1C1C] tabular-nums">
                          {item.stockQuantity} / {item.lowStockThreshold}
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              await fetch(`/api/admin/variations/${item.id}/stock`, {
                                method: 'PATCH',
                                headers: authHeaders(),
                                body: JSON.stringify({ stockQuantity: item.stockQuantity + 40 }),
                              });
                              flash(`Restocked ${item.sku} (+40 packs).`);
                              loadTabData();
                              onDataMutated();
                            }}
                            className="px-2.5 py-1 text-[11px] font-semibold bg-[#1E5A3B] text-white rounded"
                          >
                            +40 Restock
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="bg-white border border-[#E4DBD0] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4DBD0] bg-[#FDFBF7] text-left text-[#5C4B3E]">
                <th className="p-3">Order</th>
                <th className="p-3">Customer</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Delivery Status</th>
                <th className="p-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="p-3">
                    <p className="font-mono font-semibold text-[#1F1712]">{o.orderNumber}</p>
                    <p className="text-[#5C4B3E]">{formatDateIN(o.createdAt)}</p>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-[#1F1712]">{o.customerName}</p>
                    <p className="text-[#5C4B3E]">{o.customerPhone} · {o.pincode}</p>
                  </td>
                  <td className="p-3 text-right font-mono font-semibold tabular-nums">
                    {formatINR(o.totalAmount)}
                  </td>
                  <td className="p-3">
                    <div className="space-y-1">
                      <span className="block text-[11px] text-[#5C4B3E]">{o.paymentMethod}</span>
                      <select
                        value={o.paymentStatus}
                        onChange={async (e) => {
                          await fetch(`/api/admin/orders/${o.id}`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ paymentStatus: e.target.value }),
                          });
                          flash(`Updated payment status for ${o.orderNumber}.`);
                          loadTabData();
                        }}
                        className="px-2 py-1 border border-[#D8CEC1] rounded bg-white text-[11px]"
                      >
                        {['PENDING', 'PAID', 'FAILED', 'REFUNDED'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="p-3">
                    <select
                      value={o.orderStatus}
                      onChange={async (e) => {
                        await fetch(`/api/admin/orders/${o.id}`, {
                          method: 'PATCH',
                          headers: authHeaders(),
                          body: JSON.stringify({ orderStatus: e.target.value }),
                        });
                        flash(`Order ${o.orderNumber} marked ${e.target.value}.`);
                        loadTabData();
                      }}
                      className="px-2 py-1 border border-[#D8CEC1] rounded bg-white text-[11px] font-medium"
                    >
                      {['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(o)}
                      className="px-2.5 py-1.5 border border-[#D8CEC1] rounded inline-flex items-center gap-1 hover:border-[#1F1712]"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      GST Bill
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PRODUCTS */}
      {tab === 'products' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/products', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify(newProd),
              });
              const d = await res.json();
              if (!res.ok) {
                setError(d.error || 'Could not add product.');
                return;
              }
              flash(`Added "${newProd.nameEn}" with 5 weight variations (50g–1kg).`);
              setNewProd({ ...newProd, nameEn: '', nameMr: '', sku: '', descriptionEn: '', ingredientsEn: '' });
              loadTabData();
              onDataMutated();
            }}
            className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-semibold text-[#1F1712] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#9B1C1C]" />
              Add New Masala / Spice Product
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <input required placeholder="Product Name (English) *" value={newProd.nameEn} onChange={(e) => setNewProd({ ...newProd, nameEn: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
              <input placeholder="Product Name (Marathi)" value={newProd.nameMr} onChange={(e) => setNewProd({ ...newProd, nameMr: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
              <select value={newProd.categoryId} onChange={(e) => setNewProd({ ...newProd, categoryId: Number(e.target.value) })} className="px-3 py-2 border border-[#D8CEC1] rounded-md bg-white">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
              </select>
              <input placeholder="SKU (e.g. SWD-GOD-019)" value={newProd.sku} onChange={(e) => setNewProd({ ...newProd, sku: e.target.value.toUpperCase() })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              <input type="number" min={10} required placeholder="100g Selling Price (₹)" value={newProd.basePrice} onChange={(e) => setNewProd({ ...newProd, basePrice: Number(e.target.value) })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              <select value={newProd.imageUrl} onChange={(e) => setNewProd({ ...newProd, imageUrl: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md bg-white">
                {IMAGE_PRESETS.map((img) => <option key={img.url} value={img.url}>{img.label}</option>)}
              </select>
              <input placeholder="Origin (e.g. Pune, Maharashtra)" value={newProd.origin} onChange={(e) => setNewProd({ ...newProd, origin: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
              <select value={newProd.heatLevel} onChange={(e) => setNewProd({ ...newProd, heatLevel: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md bg-white">
                {['Mild', 'Medium', 'Bold', 'Aromatic'].map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
              <input type="number" min={0} placeholder="Initial Stock per pack" value={newProd.stockQuantity} onChange={(e) => setNewProd({ ...newProd, stockQuantity: Number(e.target.value) })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <input placeholder="Short description" value={newProd.descriptionEn} onChange={(e) => setNewProd({ ...newProd, descriptionEn: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
              <input placeholder="Ingredients list" value={newProd.ingredientsEn} onChange={(e) => setNewProd({ ...newProd, ingredientsEn: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
            </div>
            <button type="submit" className="px-5 py-2 text-xs font-semibold bg-[#9B1C1C] text-white rounded-md hover:bg-[#7A1414]">
              Create Product &amp; Variations
            </button>
          </form>

          <div className="bg-white border border-[#E4DBD0] rounded-lg overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E4DBD0] bg-[#FDFBF7] text-left text-[#5C4B3E]">
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">SKU</th>
                  <th className="p-3 text-right">100g Price</th>
                  <th className="p-3 text-right">Total Stock</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-medium text-[#1F1712]">{p.nameEn}</td>
                    <td className="p-3 text-[#5C4B3E]">{p.categoryNameEn}</td>
                    <td className="p-3 font-mono text-[#5C4B3E]">{p.sku}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatINR(p.basePrice)}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{p.totalStock}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/products/${p.id}`, {
                            method: 'PUT',
                            headers: authHeaders(),
                            body: JSON.stringify({ isActive: !p.isActive }),
                          });
                          flash(`Updated visibility for ${p.nameEn}.`);
                          loadTabData();
                          onDataMutated();
                        }}
                        className={`underline font-medium ${p.isActive ? 'text-[#1E5A3B]' : 'text-[#8A796B]'}`}
                      >
                        {p.isActive ? 'Active' : 'Hidden'}
                      </button>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        aria-label={`Delete ${p.nameEn}`}
                        onClick={async () => {
                          await fetch(`/api/admin/products/${p.id}`, {
                            method: 'DELETE',
                            headers: authHeaders(),
                          });
                          flash(`Deleted ${p.nameEn}.`);
                          loadTabData();
                          onDataMutated();
                        }}
                        className="text-[#8A796B] hover:text-[#9B1C1C] p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* INVENTORY */}
      {tab === 'inventory' && (
        <div className="bg-white border border-[#E4DBD0] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4DBD0] bg-[#FDFBF7] text-left text-[#5C4B3E]">
                <th className="p-3">Product</th>
                <th className="p-3">Pack</th>
                <th className="p-3">SKU</th>
                <th className="p-3 text-right">Price (₹)</th>
                <th className="p-3 text-right">Stock</th>
                <th className="p-3 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {products.flatMap((p) =>
                p.variations.map((v) => (
                  <tr key={v.id}>
                    <td className="p-3 font-medium text-[#1F1712]">{p.nameEn}</td>
                    <td className="p-3">{v.weightLabel}</td>
                    <td className="p-3 font-mono text-[#5C4B3E]">{v.sku}</td>
                    <td className="p-3 text-right font-mono tabular-nums">{formatINR(v.sellingPrice)}</td>
                    <td className={`p-3 text-right font-mono font-semibold tabular-nums ${v.stockQuantity <= v.lowStockThreshold ? 'text-[#9B1C1C]' : 'text-[#1F1712]'}`}>
                      {v.stockQuantity}
                    </td>
                    <td className="p-3 text-right space-x-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/variations/${v.id}/stock`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ stockQuantity: v.stockQuantity + 25 }),
                          });
                          flash(`Added 25 packs to ${v.sku}.`);
                          loadTabData();
                          onDataMutated();
                        }}
                        className="px-2 py-1 border border-[#D8CEC1] rounded hover:border-[#1F1712]"
                      >
                        +25
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/variations/${v.id}/stock`, {
                            method: 'PATCH',
                            headers: authHeaders(),
                            body: JSON.stringify({ stockQuantity: Math.max(0, v.stockQuantity - 5) }),
                          });
                          flash(`Adjusted ${v.sku} (-5).`);
                          loadTabData();
                          onDataMutated();
                        }}
                        className="px-2 py-1 border border-[#D8CEC1] rounded hover:border-[#1F1712]"
                      >
                        -5
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/categories', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify(newCat),
              });
              const d = await res.json();
              if (!res.ok) {
                setError(d.error || 'Could not create category.');
                return;
              }
              flash(`Created category "${newCat.nameEn}".`);
              setNewCat({ nameEn: '', nameMr: '', descriptionEn: '' });
              loadTabData();
              onDataMutated();
            }}
            className="bg-white border border-[#E4DBD0] rounded-lg p-6 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs"
          >
            <input required placeholder="Category Name (English) *" value={newCat.nameEn} onChange={(e) => setNewCat({ ...newCat, nameEn: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
            <input placeholder="Category Name (Marathi)" value={newCat.nameMr} onChange={(e) => setNewCat({ ...newCat, nameMr: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
            <input placeholder="Short description" value={newCat.descriptionEn} onChange={(e) => setNewCat({ ...newCat, descriptionEn: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
            <button type="submit" className="px-4 py-2 bg-[#9B1C1C] text-white font-semibold rounded-md hover:bg-[#7A1414]">
              Add Category
            </button>
          </form>

          <div className="bg-white border border-[#E4DBD0] rounded-lg divide-y divide-[#EFE8DC] text-xs">
            {categories.map((c) => (
              <div key={c.id} className="p-3.5 flex items-center justify-between gap-4">
                <div>
                  <span className="font-semibold text-[#1F1712]">{c.nameEn}</span>
                  <span className="text-[#5C4B3E]"> · {c.nameMr} · </span>
                  <span className="font-mono text-[#8A796B]">/{c.slug}</span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch(`/api/admin/categories/${c.id}`, {
                      method: 'DELETE',
                      headers: authHeaders(),
                    });
                    const d = await res.json();
                    if (!res.ok) setError(d.error || 'Cannot delete.');
                    else {
                      flash(`Deleted category ${c.nameEn}.`);
                      loadTabData();
                      onDataMutated();
                    }
                  }}
                  className="text-[#8A796B] hover:text-[#9B1C1C]"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === 'coupons' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/coupons', {
                method: 'POST',
                headers: authHeaders(),
                body: JSON.stringify(newCoupon),
              });
              const d = await res.json();
              if (!res.ok) {
                setError(d.error || 'Could not create coupon.');
                return;
              }
              flash(`Coupon ${newCoupon.code.toUpperCase()} added.`);
              setNewCoupon({ ...newCoupon, code: '', description: '' });
              loadTabData();
              onDataMutated();
            }}
            className="bg-white border border-[#E4DBD0] rounded-lg p-6 grid grid-cols-1 md:grid-cols-6 gap-3 text-xs"
          >
            <input required placeholder="CODE *" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
            <input placeholder="Description" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} className="px-3 py-2 border border-[#D8CEC1] rounded-md" />
            <select value={newCoupon.discountType} onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value as 'percent' | 'flat' })} className="px-3 py-2 border border-[#D8CEC1] rounded-md bg-white">
              <option value="percent">Percent (%)</option>
              <option value="flat">Flat (₹)</option>
            </select>
            <input type="number" min={1} required value={newCoupon.discountValue} onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
            <input type="number" min={0} placeholder="Min order (₹)" value={newCoupon.minOrderAmount} onChange={(e) => setNewCoupon({ ...newCoupon, minOrderAmount: Number(e.target.value) })} className="px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
            <button type="submit" className="px-4 py-2 bg-[#9B1C1C] text-white font-semibold rounded-md">Add Coupon</button>
          </form>

          <div className="bg-white border border-[#E4DBD0] rounded-lg divide-y divide-[#EFE8DC] text-xs">
            {coupons.map((c) => (
              <div key={c.id || c.code} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-mono font-semibold text-sm text-[#1F1712]">{c.code}</span>
                  <span className="text-[#5C4B3E]">
                    {' '}· {c.discountType === 'percent' ? `${c.discountValue}% off` : `${formatINR(c.discountValue)} off`} · Min {formatINR(c.minOrderAmount)} · Used {c.usedCount ?? 0}/{c.usageLimit ?? 500}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/coupons/${c.id}`, {
                        method: 'PATCH',
                        headers: authHeaders(),
                        body: JSON.stringify({ isActive: !c.isActive }),
                      });
                      loadTabData();
                      onDataMutated();
                    }}
                    className={`underline font-medium ${c.isActive ? 'text-[#1E5A3B]' : 'text-[#8A796B]'}`}
                  >
                    {c.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE', headers: authHeaders() });
                      loadTabData();
                      onDataMutated();
                    }}
                    className="text-[#9B1C1C] underline"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CUSTOMERS & ROLES */}
      {tab === 'customers' && (
        <div className="bg-white border border-[#E4DBD0] rounded-lg overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E4DBD0] bg-[#FDFBF7] text-left text-[#5C4B3E]">
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Role (RBAC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DC]">
              {customers.map((u) => (
                <tr key={u.id}>
                  <td className="p-3 font-medium text-[#1F1712]">{u.name || '—'}</td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3 font-mono text-[#5C4B3E]">{u.phone || '—'}</td>
                  <td className="p-3 text-[#5C4B3E]">{formatDateIN(u.createdAt)}</td>
                  <td className="p-3">
                    <select
                      value={u.role}
                      onChange={async (e) => {
                        await fetch(`/api/admin/users/${u.id}/role`, {
                          method: 'PATCH',
                          headers: authHeaders(),
                          body: JSON.stringify({ role: e.target.value }),
                        });
                        flash(`Updated role for ${u.email}.`);
                        loadTabData();
                      }}
                      className="px-2 py-1 border border-[#D8CEC1] rounded bg-white text-[11px]"
                    >
                      {['customer', 'manager', 'admin', 'super_admin'].map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* REVIEWS */}
      {tab === 'reviews' && (
        <div className="bg-white border border-[#E4DBD0] rounded-lg divide-y divide-[#EFE8DC] text-xs">
          {reviews.map((r) => (
            <div key={r.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <p className="text-[#5C4B3E]">
                  <strong className="text-[#1F1712]">{r.authorName}</strong> ({r.authorCity}) · {r.productNameEn} · {r.rating}/5
                </p>
                {r.title && <p className="font-semibold text-[#1F1712]">{r.title}</p>}
                <p className="text-[#3A2D25]">{r.comment}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/reviews/${r.id}`, {
                      method: 'PATCH',
                      headers: authHeaders(),
                      body: JSON.stringify({ isApproved: !r.isApproved }),
                    });
                    loadTabData();
                  }}
                  className={`underline font-medium ${r.isApproved ? 'text-[#1E5A3B]' : 'text-[#C47A16]'}`}
                >
                  {r.isApproved ? 'Approved' : 'Hidden'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/reviews/${r.id}`, { method: 'DELETE', headers: authHeaders() });
                    loadTabData();
                  }}
                  className="text-[#9B1C1C] underline"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SETTINGS & BANNERS */}
      {tab === 'settings' && (
        <div className="space-y-8">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await fetch('/api/admin/settings', {
                method: 'PUT',
                headers: authHeaders(),
                body: JSON.stringify({ settings: settingsDraft }),
              });
              flash('Store GST, shipping, and payment settings saved.');
              onDataMutated();
            }}
            className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4 text-xs"
          >
            <h2 className="font-display text-lg font-semibold text-[#1F1712]">
              GST, Shipping &amp; Payment Configuration
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-medium mb-1">Default GST Rate (%)</label>
                <input value={settingsDraft.default_gst_rate ?? '5'} onChange={(e) => setSettingsDraft({ ...settingsDraft, default_gst_rate: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Free Shipping Above (₹)</label>
                <input value={settingsDraft.free_shipping_threshold ?? '499'} onChange={(e) => setSettingsDraft({ ...settingsDraft, free_shipping_threshold: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Flat Shipping Charge (₹)</label>
                <input value={settingsDraft.flat_shipping_charge ?? '49'} onChange={(e) => setSettingsDraft({ ...settingsDraft, flat_shipping_charge: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Store GSTIN</label>
                <input value={settingsDraft.store_gstin ?? '27AABCS4829K1Z5'} onChange={(e) => setSettingsDraft({ ...settingsDraft, store_gstin: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Store UPI ID</label>
                <input value={settingsDraft.store_upi_id ?? 'swadista.masala@upi'} onChange={(e) => setSettingsDraft({ ...settingsDraft, store_upi_id: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md font-mono" />
              </div>
              <div>
                <label className="block font-medium mb-1">Announcement Bar (English)</label>
                <input value={settingsDraft.announcement_en ?? 'Free delivery on orders above ₹499 · Use code SWAD10 for 10% off'} onChange={(e) => setSettingsDraft({ ...settingsDraft, announcement_en: e.target.value })} className="w-full px-3 py-2 border border-[#D8CEC1] rounded-md" />
              </div>
            </div>
            <div className="flex flex-wrap gap-6 pt-2">
              {[
                { key: 'payment_cod_enabled', label: 'Cash on Delivery (COD)' },
                { key: 'payment_upi_enabled', label: 'Direct UPI' },
                { key: 'payment_razorpay_enabled', label: 'Razorpay Gateway' },
              ].map((pm) => (
                <label key={pm.key} className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settingsDraft[pm.key] !== 'false'}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, [pm.key]: e.target.checked ? 'true' : 'false' })}
                  />
                  {pm.label}
                </label>
              ))}
            </div>
            <button type="submit" className="px-5 py-2 bg-[#9B1C1C] text-white font-semibold rounded-md">
              Save Settings
            </button>
          </form>

          {/* Banners */}
          <div className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4 text-xs">
            <h2 className="font-display text-lg font-semibold text-[#1F1712]">Homepage Banners</h2>
            {banners.map((b) => (
              <div key={b.id} className="p-4 border border-[#EFE8DC] rounded-md space-y-2">
                <p className="font-mono text-[11px] text-[#5C4B3E]">Slot: {b.slot}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <input
                    defaultValue={b.titleEn}
                    onBlur={async (e) => {
                      await fetch(`/api/admin/banners/${b.id}`, {
                        method: 'PUT',
                        headers: authHeaders(),
                        body: JSON.stringify({ ...b, titleEn: e.target.value }),
                      });
                      flash('Updated banner title.');
                      onDataMutated();
                    }}
                    className="px-3 py-2 border border-[#D8CEC1] rounded-md"
                  />
                  <input
                    defaultValue={b.subtitleEn}
                    onBlur={async (e) => {
                      await fetch(`/api/admin/banners/${b.id}`, {
                        method: 'PUT',
                        headers: authHeaders(),
                        body: JSON.stringify({ ...b, subtitleEn: e.target.value }),
                      });
                      flash('Updated banner subtitle.');
                      onDataMutated();
                    }}
                    className="px-3 py-2 border border-[#D8CEC1] rounded-md"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Contact Enquiries */}
          <div className="bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-3 text-xs">
            <h2 className="font-display text-lg font-semibold text-[#1F1712]">Recent Contact Enquiries ({messages.length})</h2>
            {messages.length === 0 ? (
              <p className="text-[#5C4B3E]">No customer enquiries yet.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-3 border border-[#EFE8DC] rounded-md">
                  <p className="font-semibold text-[#1F1712]">{m.subject} — {m.name} ({m.email})</p>
                  <p className="text-[#3A2D25] mt-1">{m.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
