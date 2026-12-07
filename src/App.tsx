/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
  Star,
  X,
} from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './lib/firebase';
import type {
  AppView,
  Banner,
  CartItem,
  Category,
  CouponInfo,
  Language,
  OrderRecord,
  PolicySlug,
  Product,
  ProductReview,
  ProductVariation,
  UserProfile,
} from './types';
import {
  GALLERY_ITEMS,
  RECIPES,
  UI_COPY,
  WHY_CHOOSE_ITEMS,
} from './data/staticContent';
import { SafeImage } from './components/SafeImage';
import { ProductCard } from './components/ProductCard';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { InvoiceModal } from './components/InvoiceModal';
import { ProductDetailView } from './components/ProductDetailView';
import { CheckoutView } from './components/CheckoutView';
import { MyOrdersView, TrackOrderView, WishlistView } from './components/OrderViews';
import { AboutView, ContactView, PolicyView, RecipesView } from './components/ContentViews';
import { AdminDashboard } from './components/AdminDashboard';

type CollectionKey =
  | 'best-sellers'
  | 'popular'
  | 'new-arrivals'
  | 'special-offers'
  | 'featured'
  | 'all';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [view, setView] = useState<AppView>('home');
  const [activeProductSlug, setActiveProductSlug] = useState<string>('');
  const [activePolicy, setActivePolicy] = useState<PolicySlug>('privacy');
  const [trackOrderNum, setTrackOrderNum] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);

  // Storefront data from Cloud SQL
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [coupons, setCoupons] = useState<CouponInfo[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [featuredReviews, setFeaturedReviews] = useState<ProductReview[]>([]);
  const [loadingStore, setLoadingStore] = useState(true);
  const [storeError, setStoreError] = useState('');

  // Filters
  const [homeCollection, setHomeCollection] = useState<CollectionKey>('best-sellers');
  const [shopCategory, setShopCategory] = useState<string>('all');
  const [shopCollection, setShopCollection] = useState<CollectionKey>('all');
  const [shopSearch, setShopSearch] = useState<string>('');
  const [shopSort, setShopSort] = useState<string>('featured');

  // Auth (Bearer token kept strictly in React memory — never localStorage)
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'admin'>('login');

  // Cart & Wishlist
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem('swadista_cart_v1');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  // Newsletter
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterMsg, setNewsletterMsg] = useState('');

  const copy = UI_COPY[lang];

  useEffect(() => {
    try {
      window.localStorage.setItem('swadista_cart_v1', JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const loadStorefront = useCallback(async () => {
    setStoreError('');
    try {
      const [bootRes, prodRes, revRes] = await Promise.all([
        fetch('/api/bootstrap'),
        fetch('/api/products'),
        fetch('/api/reviews/featured'),
      ]);
      if (!bootRes.ok || !prodRes.ok) {
        throw new Error('Could not connect to catalog service.');
      }
      const boot = await bootRes.json();
      const prod = await prodRes.json();
      const rev = revRes.ok ? await revRes.json() : { reviews: [] };

      setCategories(boot.categories || []);
      setBanners(boot.banners || []);
      setCoupons(boot.coupons || []);
      setSettings(boot.settings || {});
      setProducts(prod.products || []);
      setFeaturedReviews(rev.reviews || []);
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : 'Failed to load catalog.');
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    loadStorefront();
  }, [loadStorefront]);

  // Listen to Firebase Auth state if configured
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      try {
        const idToken = await fbUser.getIdToken();
        const res = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setToken(idToken);
        }
      } catch {
        // Ignore
      }
    });
  }, []);

  // Load wishlist when signed in
  useEffect(() => {
    if (!token) return;
    fetch('/api/me/wishlist', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.productIds) setWishlistIds(d.productIds);
      })
      .catch(() => {});
  }, [token]);

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openProduct = (slug: string) => {
    setActiveProductSlug(slug);
    navigate('product');
  };

  const openCategory = (slug: string) => {
    setShopCategory(slug);
    setShopCollection('all');
    navigate('shop');
  };

  const handleAddToBag = (product: Product, variation: ProductVariation, quantity: number) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.variationId === variation.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(variation.stockQuantity, next[idx].quantity + quantity),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          variationId: variation.id,
          slug: product.slug,
          nameEn: product.nameEn,
          nameMr: product.nameMr,
          weightLabel: variation.weightLabel,
          sku: variation.sku,
          imageUrl: product.images[0]?.imageUrl || '',
          unitPrice: variation.sellingPrice,
          mrp: variation.mrp,
          gstRate: product.gstRate,
          quantity,
          maxStock: variation.stockQuantity,
        },
      ];
    });
  };

  const handleUpdateQty = (variationId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.variationId === variationId
            ? { ...item, quantity: Math.min(item.maxStock, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (variationId: number) => {
    setCart((prev) => prev.filter((item) => item.variationId !== variationId));
  };

  const handleToggleWishlist = async (productId: number) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    if (token) {
      fetch('/api/me/wishlist/toggle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId }),
      }).catch(() => {});
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth).catch(() => {});
    }
    setUser(null);
    setToken(null);
    setWishlistIds([]);
    if (view === 'admin') navigate('home');
  };

  const homeFilteredProducts = useMemo(() => {
    let list = products;
    if (homeCollection === 'best-sellers') list = products.filter((p) => p.isBestSeller);
    else if (homeCollection === 'popular') list = products.filter((p) => p.isPopular);
    else if (homeCollection === 'new-arrivals') list = products.filter((p) => p.isNewArrival);
    else if (homeCollection === 'special-offers') list = products.filter((p) => p.isSpecialOffer);
    else if (homeCollection === 'featured') list = products.filter((p) => p.isFeatured);
    return (list.length > 0 ? list : products).slice(0, 6);
  }, [products, homeCollection]);

  const shopFilteredProducts = useMemo(() => {
    let list = [...products];
    if (shopCategory !== 'all') {
      list = list.filter((p) => p.categorySlug === shopCategory);
    }
    if (shopCollection === 'best-sellers') list = list.filter((p) => p.isBestSeller);
    else if (shopCollection === 'popular') list = list.filter((p) => p.isPopular);
    else if (shopCollection === 'new-arrivals') list = list.filter((p) => p.isNewArrival);
    else if (shopCollection === 'special-offers') list = list.filter((p) => p.isSpecialOffer);
    else if (shopCollection === 'featured') list = list.filter((p) => p.isFeatured);

    if (shopSearch.trim()) {
      const q = shopSearch.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nameEn.toLowerCase().includes(q) ||
          p.nameMr.toLowerCase().includes(q) ||
          p.categoryNameEn.toLowerCase().includes(q) ||
          p.ingredientsEn.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (shopSort === 'price-asc') list.sort((a, b) => a.basePrice - b.basePrice);
    else if (shopSort === 'price-desc') list.sort((a, b) => b.basePrice - a.basePrice);
    else if (shopSort === 'rating') list.sort((a, b) => b.ratingAvg - a.ratingAvg);

    return list;
  }, [products, shopCategory, shopCollection, shopSearch, shopSort]);

  const totalBagItems = cart.reduce((s, i) => s + i.quantity, 0);
  const heroBanner = banners.find((b) => b.slot === 'hero');
  const promoBanner = banners.find((b) => b.slot === 'promo');
  const freeThreshold = Number(settings.free_shipping_threshold || 499);
  const flatShipping = Number(settings.flat_shipping_charge || 49);
  const whatsappNum = settings.whatsapp_number || '919822001234';

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMsg('');
    const res = await fetch('/api/newsletter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: newsletterEmail, language: lang }),
    });
    if (res.ok) {
      setNewsletterEmail('');
      setNewsletterMsg(
        lang === 'mr'
          ? 'धन्यवाद! तुम्ही आमच्या हंगामी पत्राचे सदस्य झाला आहात.'
          : 'Subscribed. Watch your inbox for fresh harvest notes.'
      );
    } else {
      setNewsletterMsg('Please enter a valid email address.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-[#1F1712]">
      {/* Slim Dismissible Announcement Bar (<= 36px) */}
      {!announcementDismissed && (
        <div className="no-print bg-[#1D1410] text-[#F5EFE6] text-[11px] sm:text-xs h-9 px-4 flex items-center justify-between gap-4">
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'en' ? 'mr' : 'en'))}
              className="hover:text-[#F0B44C] transition-colors whitespace-nowrap"
            >
              {lang === 'en' ? 'मराठी' : 'English'}
            </button>
            <span aria-hidden="true" className="opacity-40">·</span>
            <button
              type="button"
              onClick={() => {
                if (user && ['admin', 'super_admin', 'manager'].includes(user.role)) {
                  navigate('admin');
                } else {
                  setAuthModalMode('admin');
                  setAuthModalOpen(true);
                }
              }}
              className="hover:text-[#F0B44C] transition-colors whitespace-nowrap"
            >
              {copy.adminPanel}
            </button>
          </div>

          <p className="truncate text-center flex-1">
            {lang === 'mr'
              ? settings.announcement_mr || '₹४९९ वरील ऑर्डरवर मोफत डिलिव्हरी · SWAD10 कोडवर १०% सूट'
              : settings.announcement_en || 'Free delivery above ₹499 across India · Use code SWAD10 for 10% off'}
          </p>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => navigate('orders')}
                className="hidden sm:inline hover:text-[#F0B44C] whitespace-nowrap"
              >
                {user.name.split(' ')[0]}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode('login');
                  setAuthModalOpen(true);
                }}
                className="hidden sm:inline hover:text-[#F0B44C] whitespace-nowrap"
              >
                {copy.signIn}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss announcement"
              onClick={() => setAnnouncementDismissed(true)}
              className="opacity-70 hover:opacity-100 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-sm border-b border-[#E4DBD0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#9B1C1C] whitespace-nowrap shrink-0"
          >
            Swadista Masala Co.
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C4B3E]">
            <button
              type="button"
              onClick={() => {
                setShopCategory('all');
                setShopCollection('all');
                navigate('shop');
              }}
              className={`hover:text-[#1F1712] transition-colors whitespace-nowrap shrink-0 ${
                view === 'shop' ? 'text-[#9B1C1C] underline underline-offset-8' : ''
              }`}
            >
              {copy.shop}
            </button>
            <button
              type="button"
              onClick={() => navigate('recipes')}
              className={`hover:text-[#1F1712] transition-colors whitespace-nowrap shrink-0 ${
                view === 'recipes' ? 'text-[#9B1C1C] underline underline-offset-8' : ''
              }`}
            >
              {copy.recipes}
            </button>
            <button
              type="button"
              onClick={() => navigate('track')}
              className={`hover:text-[#1F1712] transition-colors whitespace-nowrap shrink-0 ${
                view === 'track' ? 'text-[#9B1C1C] underline underline-offset-8' : ''
              }`}
            >
              {copy.trackOrder}
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className={`hover:text-[#1F1712] transition-colors whitespace-nowrap shrink-0 ${
                view === 'about' ? 'text-[#9B1C1C] underline underline-offset-8' : ''
              }`}
            >
              {copy.about}
            </button>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className={`hover:text-[#1F1712] transition-colors whitespace-nowrap shrink-0 ${
                view === 'contact' ? 'text-[#9B1C1C] underline underline-offset-8' : ''
              }`}
            >
              {copy.contactUs}
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action (Bag) + mobile menu toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-[#9B1C1C] hover:bg-[#7A1414] text-white rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{copy.bag} ({totalBagItems})</span>
            </button>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden h-10 w-10 flex items-center justify-center rounded-md border border-[#E4DBD0]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E4DBD0] bg-[#FDFBF7] px-4 py-4 space-y-2 text-sm">
            {[
              { label: copy.shop, action: () => navigate('shop') },
              { label: copy.recipes, action: () => navigate('recipes') },
              { label: copy.trackOrder, action: () => navigate('track') },
              { label: copy.wishlist, action: () => navigate('wishlist') },
              { label: copy.myOrders, action: () => navigate('orders') },
              { label: copy.about, action: () => navigate('about') },
              { label: copy.contactUs, action: () => navigate('contact') },
              {
                label: copy.adminPanel,
                action: () => {
                  setMobileMenuOpen(false);
                  if (user && ['admin', 'super_admin', 'manager'].includes(user.role)) navigate('admin');
                  else {
                    setAuthModalMode('admin');
                    setAuthModalOpen(true);
                  }
                },
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.action}
                className="block w-full text-left py-2 text-[#1F1712] font-medium border-b border-[#EFE8DC] last:border-b-0"
              >
                {item.label}
              </button>
            ))}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'mr' : 'en'))}
                className="text-xs font-semibold text-[#9B1C1C]"
              >
                Switch to {lang === 'en' ? 'मराठी' : 'English'}
              </button>
              {user ? (
                <button type="button" onClick={handleSignOut} className="text-xs text-[#5C4B3E] underline">
                  {copy.signOut}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalMode('login');
                    setAuthModalOpen(true);
                  }}
                  className="text-xs font-semibold underline"
                >
                  {copy.signIn}
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {storeError && (
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="p-4 bg-[#9B1C1C]/10 border border-[#9B1C1C]/20 rounded-md text-sm text-[#9B1C1C] flex items-center justify-between">
              <span>{storeError}</span>
              <button type="button" onClick={loadStorefront} className="underline font-semibold">
                Retry
              </button>
            </div>
          </div>
        )}

        {/* HOME VIEW */}
        {view === 'home' && (
          <div>
            {/* 1. Large Promotional Hero Banner */}
            <section className="relative w-full min-h-[540px] lg:min-h-[600px] flex items-end overflow-hidden bg-[#1D1410]">
              <SafeImage
                src={heroBanner?.imageUrl || '/src/assets/images/hero_spice_atelier_1796576309913.jpg'}
                alt="Swadista Masala Co. handcrafted brass spice bowls"
                loading="eager"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#160E0A]/90 via-[#160E0A]/45 to-[#160E0A]/15" />

              <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
                <div className="max-w-2xl space-y-5 text-[#FDFBF7]">
                  <p className="text-xs sm:text-sm tracking-wide text-[#F3C677] font-medium">
                    Kolhapur Spice House · Cold Stone-Ground Weekly · FSSAI Certified
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.08] tracking-tight">
                    {lang === 'mr'
                      ? heroBanner?.titleMr || 'भारतातील सर्वोत्तम बागांमधून शुद्ध दगडी गिरणीचे मसाले'
                      : heroBanner?.titleEn || "Stone-ground purity from India's finest spice estates"}
                  </h1>
                  <p className="text-sm sm:text-base text-[#EAE0D5] leading-relaxed max-w-xl">
                    {lang === 'mr'
                      ? heroBanner?.subtitleMr || '४०°C पेक्षा कमी तापमानात दळलेले एकल-उत्पत्तीचे मसाले, थेट तुमच्या स्वयंपाकघरात.'
                      : heroBanner?.subtitleEn || 'Single-origin Alleppey turmeric, Pampore Kashmiri chilli, and heirloom Maharashtrian blends milled under 40°C for peak essential oils.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShopCategory('all');
                        setShopCollection('all');
                        navigate('shop');
                      }}
                      className="px-6 py-3.5 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md inline-flex items-center gap-2 transition-colors"
                    >
                      {lang === 'mr' ? 'मसाले खरेदी करा' : 'Shop Fresh Harvest'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openProduct('heirloom-brass-masala-dabba')}
                      className="text-sm font-medium text-[#FDFBF7] underline underline-offset-4 hover:text-[#F3C677]"
                    >
                      {lang === 'mr' ? 'पितळी मसाला डबा पहा' : 'Explore Brass Masala Dabba'}
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick Search & Account Utility Strip */}
            <section className="border-b border-[#E4DBD0] bg-[#F5EFE6]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    navigate('shop');
                  }}
                  className="flex items-center gap-2 flex-1 max-w-xl bg-white border border-[#D8CEC1] rounded-md px-3 py-1.5"
                >
                  <Search className="w-4 h-4 text-[#5C4B3E] shrink-0" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="flex-1 text-sm bg-transparent border-0 focus:outline-none py-1"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-semibold bg-[#1F1712] text-white rounded hover:bg-[#3A2D25] whitespace-nowrap"
                  >
                    Search
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C4B3E]">
                  <button type="button" onClick={() => navigate('wishlist')} className="hover:text-[#1F1712] whitespace-nowrap">
                    {copy.wishlist} ({wishlistIds.length})
                  </button>
                  <span aria-hidden="true">·</span>
                  <button type="button" onClick={() => navigate('orders')} className="hover:text-[#1F1712] whitespace-nowrap">
                    {copy.myOrders}
                  </button>
                  <span aria-hidden="true">·</span>
                  {user ? (
                    <button type="button" onClick={handleSignOut} className="hover:text-[#9B1C1C] whitespace-nowrap">
                      {copy.signOut} ({user.name.split(' ')[0]})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthModalMode('login');
                        setAuthModalOpen(true);
                      }}
                      className="font-medium text-[#1F1712] hover:text-[#9B1C1C] whitespace-nowrap"
                    >
                      {copy.signIn} / Register
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* 2. Shop by Category (17+ Categories) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                    {copy.shopByCategory}
                  </h2>
                  <p className="text-sm text-[#5C4B3E] mt-1">
                    {categories.length} traditional spice collections, blends, whole spices &amp; gift packs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShopCategory('all');
                    navigate('shop');
                  }}
                  className="text-sm font-medium text-[#9B1C1C] underline underline-offset-4"
                >
                  {copy.viewAll}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {categories.slice(0, 6).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => openCategory(cat.slug)}
                    className="group text-left bg-white border border-[#E4DBD0] rounded-lg overflow-hidden hover:border-[#9B1C1C] transition-colors"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#F5EFE6]">
                      <SafeImage
                        src={cat.imageUrl}
                        alt={cat.nameEn}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-[#1F1712] group-hover:text-[#9B1C1C] truncate">
                        {lang === 'mr' ? cat.nameMr : cat.nameEn}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {categories.length > 6 && (
                <div className="mt-6 pt-5 border-t border-[#EFE8DC] flex flex-wrap gap-x-5 gap-y-2.5 text-sm text-[#5C4B3E]">
                  {categories.slice(6).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => openCategory(cat.slug)}
                      className="hover:text-[#9B1C1C] hover:underline underline-offset-4 transition-colors whitespace-nowrap"
                    >
                      {lang === 'mr' ? cat.nameMr : cat.nameEn}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Signature Masala Collections (Best Sellers / Popular / New / Offers / Featured) */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4DBD0]">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                    {copy.signatureCollections}
                  </h2>
                  <p className="text-sm text-[#5C4B3E] mt-1">
                    Available in 50g, 100g, 200g, 500g, and 1kg resealable UV-shielded pouches.
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#EFE8DC] rounded-lg overflow-x-auto" role="tablist">
                  {(
                    [
                      ['best-sellers', copy.bestSellers],
                      ['popular', copy.popularSpices],
                      ['new-arrivals', copy.newArrivals],
                      ['special-offers', copy.specialOffers],
                      ['featured', copy.featured],
                    ] as Array<[CollectionKey, string]>
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={homeCollection === key}
                      onClick={() => setHomeCollection(key)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        homeCollection === key
                          ? 'bg-white text-[#1F1712] shadow-sm'
                          : 'text-[#5C4B3E] hover:text-[#1F1712]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingStore ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div key={n} className="aspect-[4/5] bg-[#EFE8DC] rounded-lg animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {homeFilteredProducts.map((p) => (
                    <ProductCard
                      key={p.id}
                      product={p}
                      lang={lang}
                      isWishlisted={wishlistIds.includes(p.id)}
                      onToggleWishlist={handleToggleWishlist}
                      onOpenProduct={openProduct}
                      onAddToBag={handleAddToBag}
                    />
                  ))}
                </div>
              )}

              <div className="mt-10 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShopCategory('all');
                    setShopCollection(homeCollection);
                    navigate('shop');
                  }}
                  className="px-6 py-3 text-sm font-semibold border border-[#1F1712] text-[#1F1712] rounded-md hover:bg-[#1F1712] hover:text-white transition-colors"
                >
                  {copy.viewAll} ({products.length})
                </button>
              </div>
            </section>

            {/* 4. Festive Gift Feature Banner (Balanced 2-column split) */}
            <section className="bg-[#F5EFE6] border-y border-[#E4DBD0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#E4DBD0]">
                  <SafeImage
                    src={promoBanner?.imageUrl || '/src/assets/images/spice_whole_collection_1796576313361.jpg'}
                    alt="Heirloom Hammered Brass Masala Dabba"
                    className="w-full h-full min-h-[300px] object-cover"
                  />
                </div>
                <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                  <p className="text-xs font-medium text-[#9B1C1C]">Special Edition · Save 12%</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712] leading-tight">
                    {lang === 'mr'
                      ? promoBanner?.titleMr || 'पारंपरिक पितळी मसाला डबा आणि सणासुदीचा भेट संच'
                      : promoBanner?.titleEn || 'Heirloom Brass Dabba & Festive Gift Box'}
                  </h2>
                  <p className="text-sm sm:text-base text-[#3A2D25] leading-relaxed">
                    Hand-hammered tin-lined brass spice box crafted by Moradabad artisans, filled with 7 weekly stone-ground Swadista essentials and a matching brass measuring spoon.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="button"
                      onClick={() => openProduct('heirloom-brass-masala-dabba')}
                      className="px-6 py-3 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md"
                    >
                      View Brass Dabba · ₹1,290
                    </button>
                    <button
                      type="button"
                      onClick={() => openCategory('combo-packs')}
                      className="text-sm font-medium text-[#1F1712] underline underline-offset-4 hover:text-[#9B1C1C]"
                    >
                      Shop Combo Packs
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 5. Why Choose Our Masalas */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="max-w-2xl mb-10">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                  {copy.whyChooseTitle}
                </h2>
                <p className="text-sm text-[#5C4B3E] mt-1">
                  Traceable single-origin procurement paired with traditional slow granite milling.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {WHY_CHOOSE_ITEMS.map((item) => (
                  <div key={item.num} className="space-y-2.5 pt-4 border-t border-[#E4DBD0]">
                    <p className="font-mono text-xs text-[#9B1C1C] font-semibold">{item.num}.</p>
                    <h3 className="font-display text-lg font-semibold text-[#1F1712]">
                      {lang === 'mr' ? item.titleMr : item.titleEn}
                    </h3>
                    <p className="text-sm text-[#5C4B3E] leading-relaxed">
                      {lang === 'mr' ? item.descMr : item.descEn}
                    </p>
                    <p className="text-xs font-medium text-[#1E5A3B] pt-1">{item.metric}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 6. Traditional Indian Recipes */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-[#E4DBD0]">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                    {copy.recipesTitle}
                  </h2>
                  <p className="text-sm text-[#5C4B3E] mt-1">
                    Regional classics cooked with our freshly roasted masala blends.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('recipes')}
                  className="text-sm font-medium text-[#9B1C1C] underline underline-offset-4"
                >
                  Read Full Recipes
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {RECIPES.map((r) => (
                  <article key={r.id} className="bg-white border border-[#E4DBD0] rounded-lg overflow-hidden flex flex-col">
                    <div className="aspect-[4/3] overflow-hidden bg-[#F5EFE6]">
                      <SafeImage src={r.imageUrl} alt={r.titleEn} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-5 flex-1 flex flex-col gap-2">
                      <p className="text-xs text-[#5C4B3E]">
                        {r.region} · {r.prepTime} · Serves {r.serves}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#1F1712]">
                        {lang === 'mr' ? r.titleMr : r.titleEn}
                      </h3>
                      <p className="text-xs text-[#5C4B3E] leading-relaxed line-clamp-3">
                        {lang === 'mr' ? r.summaryMr : r.summaryEn}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate('recipes')}
                        className="mt-auto pt-3 text-left text-xs font-semibold text-[#9B1C1C] hover:underline"
                      >
                        View method &amp; spice pairing →
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* 7. Verified Customer Reviews */}
            {featuredReviews.length > 0 && (
              <section className="bg-[#F5EFE6] border-y border-[#E4DBD0]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712] mb-8">
                    {copy.reviewsTitle}
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {featuredReviews.slice(0, 6).map((rev) => (
                      <blockquote key={rev.id} className="bg-white border border-[#E4DBD0] rounded-lg p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-2.5">
                          <div className="flex items-center gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating ? 'fill-[#C47A16] text-[#C47A16]' : 'text-[#D8CEC1]'
                                }`}
                              />
                            ))}
                          </div>
                          {rev.title && (
                            <p className="text-sm font-semibold text-[#1F1712]">{rev.title}</p>
                          )}
                          <p className="text-sm text-[#3A2D25] leading-relaxed">“{rev.comment}”</p>
                        </div>
                        <footer className="text-xs text-[#5C4B3E] border-t border-[#EFE8DC] pt-3">
                          <span className="font-semibold text-[#1F1712]">{rev.authorName}</span>
                          <span> · {rev.authorCity}</span>
                          {rev.productNameEn && (
                            <span className="block mt-0.5 text-[#8A796B]">{rev.productNameEn}</span>
                          )}
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* 8. Mill & Instagram Gallery */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                    {copy.galleryTitle}
                  </h2>
                  <p className="text-sm text-[#5C4B3E] mt-1">@swadistamasala · Weekly harvests &amp; copper-pot kitchens</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {GALLERY_ITEMS.map((g) => (
                  <figure key={g.id} className="group overflow-hidden rounded-md border border-[#E4DBD0] bg-[#F5EFE6]">
                    <div className="aspect-square overflow-hidden">
                      <SafeImage
                        src={g.imageUrl}
                        alt={g.captionEn}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  </figure>
                ))}
              </div>
            </section>

            {/* 9. Newsletter */}
            <section className="border-t border-[#E4DBD0] bg-[#EFE8DC]/60">
              <div className="max-w-3xl mx-auto px-4 py-14 text-center space-y-4">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#1F1712]">
                  {copy.newsletterTitle}
                </h2>
                <p className="text-sm text-[#5C4B3E]">{copy.newsletterSubtitle}</p>
                <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-2">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="you@example.in"
                    className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#D8CEC1] rounded-md"
                  />
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md whitespace-nowrap"
                  >
                    {copy.subscribe}
                  </button>
                </form>
                {newsletterMsg && <p className="text-xs text-[#1E5A3B]">{newsletterMsg}</p>}
              </div>
            </section>
          </div>
        )}

        {/* SHOP / CATALOG VIEW */}
        {view === 'shop' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E4DBD0] pb-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712]">
                  {shopCategory === 'all'
                    ? copy.allSpices
                    : categories.find((c) => c.slug === shopCategory)?.[lang === 'mr' ? 'nameMr' : 'nameEn'] || copy.allSpices}
                </h1>
                <p className="text-sm text-[#5C4B3E] mt-1 tabular-nums">
                  Showing {shopFilteredProducts.length} fresh stone-ground product(s)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 bg-white border border-[#D8CEC1] rounded-md px-3 py-2">
                  <Search className="w-4 h-4 text-[#5C4B3E]" />
                  <input
                    type="text"
                    value={shopSearch}
                    onChange={(e) => setShopSearch(e.target.value)}
                    placeholder="Filter spices or SKU…"
                    className="text-sm bg-transparent focus:outline-none w-44 sm:w-56"
                  />
                </div>
                <select
                  value={shopSort}
                  onChange={(e) => setShopSort(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Category sidebar */}
              <aside className="lg:col-span-3 space-y-6">
                <div>
                  <h2 className="text-xs font-semibold text-[#5C4B3E] mb-3">Collections</h2>
                  <div className="space-y-1 text-sm">
                    {(
                      [
                        ['all', copy.allSpices],
                        ['best-sellers', copy.bestSellers],
                        ['popular', copy.popularSpices],
                        ['new-arrivals', copy.newArrivals],
                        ['special-offers', copy.specialOffers],
                        ['featured', copy.featured],
                      ] as Array<[CollectionKey, string]>
                    ).map(([k, lbl]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setShopCollection(k)}
                        className={`block w-full text-left px-3 py-1.5 rounded-md transition-colors ${
                          shopCollection === k
                            ? 'bg-[#1F1712] text-white font-medium'
                            : 'text-[#3A2D25] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#E4DBD0] pt-5">
                  <h2 className="text-xs font-semibold text-[#5C4B3E] mb-3">{copy.categories}</h2>
                  <div className="space-y-1 text-sm max-h-[420px] overflow-y-auto pr-1">
                    <button
                      type="button"
                      onClick={() => setShopCategory('all')}
                      className={`block w-full text-left px-3 py-1.5 rounded-md ${
                        shopCategory === 'all'
                          ? 'bg-[#9B1C1C] text-white font-medium'
                          : 'text-[#3A2D25] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      All Categories ({categories.length})
                    </button>
                    {categories.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setShopCategory(c.slug)}
                        className={`block w-full text-left px-3 py-1.5 rounded-md ${
                          shopCategory === c.slug
                            ? 'bg-[#9B1C1C] text-white font-medium'
                            : 'text-[#3A2D25] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        {lang === 'mr' ? c.nameMr : c.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              </aside>

              {/* Product grid */}
              <div className="lg:col-span-9">
                {shopFilteredProducts.length === 0 ? (
                  <div className="bg-white border border-[#E4DBD0] rounded-lg p-12 text-center space-y-3">
                    <p className="font-display text-xl text-[#1F1712]">No spices match your filter</p>
                    <button
                      type="button"
                      onClick={() => {
                        setShopCategory('all');
                        setShopCollection('all');
                        setShopSearch('');
                      }}
                      className="text-sm font-semibold text-[#9B1C1C] underline"
                    >
                      Reset all filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {shopFilteredProducts.map((p) => (
                      <ProductCard
                        key={p.id}
                        product={p}
                        lang={lang}
                        isWishlisted={wishlistIds.includes(p.id)}
                        onToggleWishlist={handleToggleWishlist}
                        onOpenProduct={openProduct}
                        onAddToBag={handleAddToBag}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PDP */}
        {view === 'product' && (
          <ProductDetailView
            slug={activeProductSlug}
            lang={lang}
            user={user}
            token={token}
            allProducts={products}
            wishlistIds={wishlistIds}
            onBack={() => navigate('shop')}
            onOpenProduct={openProduct}
            onToggleWishlist={handleToggleWishlist}
            onAddToBag={handleAddToBag}
          />
        )}

        {/* CHECKOUT */}
        {view === 'checkout' && (
          <CheckoutView
            items={cart}
            lang={lang}
            user={user}
            token={token}
            coupons={coupons}
            settings={settings}
            onBack={() => navigate('shop')}
            onOrderPlaced={() => {
              setCart([]);
              loadStorefront();
            }}
            onOpenInvoice={(ord) => setInvoiceOrder(ord)}
            onTrackOrder={(num) => {
              setTrackOrderNum(num);
              navigate('track');
            }}
          />
        )}

        {/* ORDER TRACKING */}
        {view === 'track' && (
          <TrackOrderView
            initialOrderNumber={trackOrderNum}
            onOpenInvoice={(ord) => setInvoiceOrder(ord)}
          />
        )}

        {/* MY ORDERS */}
        {view === 'orders' && (
          <MyOrdersView
            user={user}
            token={token}
            onSignIn={() => {
              setAuthModalMode('login');
              setAuthModalOpen(true);
            }}
            onOpenInvoice={(ord) => setInvoiceOrder(ord)}
            onTrack={(num) => {
              setTrackOrderNum(num);
              navigate('track');
            }}
          />
        )}

        {/* WISHLIST */}
        {view === 'wishlist' && (
          <WishlistView
            products={products}
            wishlistIds={wishlistIds}
            lang={lang}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={openProduct}
            onAddToBag={handleAddToBag}
            onBrowseShop={() => navigate('shop')}
          />
        )}

        {/* RECIPES / ABOUT / CONTACT / POLICIES */}
        {view === 'recipes' && <RecipesView lang={lang} onOpenProduct={openProduct} />}
        {view === 'about' && <AboutView lang={lang} onShop={() => navigate('shop')} />}
        {view === 'contact' && <ContactView settings={settings} />}
        {view === 'policy' && <PolicyView slug={activePolicy} />}

        {/* ADMIN DASHBOARD */}
        {view === 'admin' && (
          <AdminDashboard
            user={user}
            token={token}
            settings={settings}
            onOpenAdminAuth={() => {
              setAuthModalMode('admin');
              setAuthModalOpen(true);
            }}
            onOpenInvoice={(ord) => setInvoiceOrder(ord)}
            onDataMutated={loadStorefront}
          />
        )}
      </main>

      {/* Complete Footer */}
      <footer className="no-print bg-[#1D1410] text-[#E8DFD3] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 text-xs leading-relaxed">
          <div className="space-y-3">
            <p className="font-display text-2xl font-bold text-[#FDFBF7]">Swadista Masala Co.</p>
            <p className="text-[#C7B9A8]">
              408 C wing, 4th floor 4th Building, Khadwala sra Datta mandir road near Krishna galaxy, vakola Bridge, Santacruz (E) 55, Krishna galaxy, Mumbai Suburban, Maharashtra-400055
            </p>
            <p className="font-mono text-[11px] text-[#C7B9A8]">
              Contact: {settings.store_phone && settings.store_phone !== '+91 22 4890 3210' ? settings.store_phone : '+91 9819046555'}
            </p>
            <p className="font-mono text-[11px] text-[#A99A88]">
              GSTIN: {settings.store_gstin || '27AABCS4829K1Z5'} · FSSAI: {settings.store_fssai || '11524042000891'}
            </p>
            <a
              href={`https://wa.me/${whatsappNum.replace(/\D/g, '')}?text=${encodeURIComponent('Hello Swadista Masala Co., I would like to enquire about spices.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1E5A3B] text-white font-semibold rounded-md hover:opacity-90 mt-2"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {copy.whatsappEnquiry}
            </a>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#FDFBF7] mb-3">Shop Spices</h3>
            {['garam-masala', 'turmeric-powder', 'red-chilli-powder', 'biryani-masala', 'mutton-masala', 'whole-spices', 'combo-packs'].map((slug) => {
              const cat = categories.find((c) => c.slug === slug);
              if (!cat) return null;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => openCategory(slug)}
                  className="block text-[#C7B9A8] hover:text-[#FDFBF7]"
                >
                  {lang === 'mr' ? cat.nameMr : cat.nameEn}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#FDFBF7] mb-3">Customer Care</h3>
            <button type="button" onClick={() => navigate('track')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">Track Order</button>
            <button type="button" onClick={() => navigate('orders')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">Order History &amp; GST Invoices</button>
            <button type="button" onClick={() => navigate('wishlist')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">Wishlist</button>
            <button type="button" onClick={() => navigate('recipes')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">Traditional Recipes</button>
            <button type="button" onClick={() => navigate('about')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">About Our Mill</button>
            <button type="button" onClick={() => navigate('contact')} className="block text-[#C7B9A8] hover:text-[#FDFBF7]">Contact &amp; Wholesale</button>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#FDFBF7] mb-3">Policies &amp; Docs</h3>
            {(
              [
                ['privacy', 'Privacy Policy'],
                ['terms', 'Terms & Conditions'],
                ['refund', 'Refund & Return Policy'],
                ['shipping', 'Shipping & Delivery Policy'],
                ['mysql-guide', 'MySQL 8+ Reference Schema & Guide'],
              ] as Array<[PolicySlug, string]>
            ).map(([slug, lbl]) => (
              <button
                key={slug}
                type="button"
                onClick={() => {
                  setActivePolicy(slug);
                  navigate('policy');
                }}
                className="block text-[#C7B9A8] hover:text-[#FDFBF7] text-left"
              >
                {lbl}
              </button>
            ))}
            <div className="pt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setLang((l) => (l === 'en' ? 'mr' : 'en'))}
                className="text-[#F3C677] underline"
              >
                {lang === 'en' ? 'मराठी आवृत्ती' : 'English Edition'}
              </button>
              <span aria-hidden="true" className="opacity-40">·</span>
              <button
                type="button"
                onClick={() => {
                  if (user && ['admin', 'super_admin', 'manager'].includes(user.role)) navigate('admin');
                  else {
                    setAuthModalMode('admin');
                    setAuthModalOpen(true);
                  }
                }}
                className="text-[#C7B9A8] hover:text-[#FDFBF7] underline"
              >
                Admin Panel
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#A99A88]">
            <span>© {new Date().getFullYear()} Swadista Masala Co. All rights reserved.</span>
            <span>Currency: INR (₹) · Payments: COD · UPI · Razorpay</span>
          </div>
        </div>
      </footer>

      {/* Overlays */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        lang={lang}
        freeShippingThreshold={freeThreshold}
        flatShippingCharge={flatShipping}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCartItem}
        onCheckout={() => navigate('checkout')}
        onBrowseShop={() => navigate('shop')}
      />

      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(u, t) => {
          setUser(u);
          setToken(t);
          if (authModalMode === 'admin' && ['admin', 'super_admin', 'manager'].includes(u.role)) {
            navigate('admin');
          }
        }}
      />

      <InvoiceModal
        order={invoiceOrder}
        settings={settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </div>
  );
}
