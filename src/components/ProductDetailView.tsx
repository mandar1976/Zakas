import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, Minus, Plus, Star, Truck } from 'lucide-react';
import type { Language, Product, ProductReview, ProductVariation, UserProfile } from '../types';
import { UI_COPY } from '../data/staticContent';
import { formatDateIN, formatINR } from '../lib/format';
import { SafeImage } from './SafeImage';
import { ProductCard } from './ProductCard';

interface ProductDetailViewProps {
  slug: string;
  lang: Language;
  user: UserProfile | null;
  token: string | null;
  allProducts: Product[];
  wishlistIds: number[];
  onBack: () => void;
  onOpenProduct: (slug: string) => void;
  onToggleWishlist: (productId: number) => void;
  onAddToBag: (product: Product, variation: ProductVariation, quantity: number) => void;
}

export function ProductDetailView({
  slug,
  lang,
  user,
  token,
  allProducts,
  wishlistIds,
  onBack,
  onOpenProduct,
  onToggleWishlist,
  onAddToBag,
}: ProductDetailViewProps) {
  const copy = UI_COPY[lang];
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVarId, setSelectedVarId] = useState<number>(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  // Pincode check
  const [pincode, setPincode] = useState('');
  const [pinResult, setPinResult] = useState<{ serviceable: boolean; eta?: string; region?: string; codAvailable?: boolean; error?: string } | null>(null);

  // Review form
  const [revName, setRevName] = useState(user?.name || '');
  const [revCity, setRevCity] = useState('Mumbai');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revStatus, setRevStatus] = useState<string>('');
  const [revError, setRevError] = useState<string>('');
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setActiveImageIdx(0);
    setQty(1);
    fetch(`/api/products/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const p: Product | null = d.product || null;
        setProduct(p);
        if (p) {
          const def = p.variations.find((v) => v.weightLabel === '100g') ?? p.variations[0];
          setSelectedVarId(def?.id ?? 0);
        }
      })
      .catch(() => {
        if (active) setProduct(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (user?.name && !revName) setRevName(user.name);
  }, [user, revName]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
          <div className="lg:col-span-7 aspect-[4/3] bg-[#EFE8DC] rounded-lg" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-5 w-32 bg-[#EFE8DC] rounded" />
            <div className="h-10 w-3/4 bg-[#EFE8DC] rounded" />
            <div className="h-24 w-full bg-[#EFE8DC] rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1F1712]">Spice not found</h1>
        <p className="text-sm text-[#5C4B3E] mt-2">The requested product could not be located.</p>
        <button
          type="button"
          onClick={onBack}
          className="mt-6 px-5 py-2.5 bg-[#9B1C1C] text-white text-sm font-semibold rounded-md"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const activeVar =
    product.variations.find((v) => v.id === selectedVarId) ?? product.variations[0];
  const name = lang === 'mr' ? product.nameMr : product.nameEn;
  const desc = lang === 'mr' ? product.descriptionMr : product.descriptionEn;
  const ingredients = lang === 'mr' ? product.ingredientsMr : product.ingredientsEn;
  const catName = lang === 'mr' ? product.categoryNameMr : product.categoryNameEn;
  const isWishlisted = wishlistIds.includes(product.id);
  const related = allProducts
    .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.isBestSeller))
    .slice(0, 3);

  const checkPincode = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinResult(null);
    const res = await fetch(`/api/pincode/${encodeURIComponent(pincode.trim())}`);
    const data = await res.json();
    setPinResult(data);
  };

  const handleAdd = () => {
    if (!activeVar || !activeVar.isAvailable) return;
    onAddToBag(product, activeVar, qty);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevSubmitting(true);
    setRevError('');
    setRevStatus('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          authorName: revName,
          authorCity: revCity,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRevError(data.error || 'Could not submit review.');
        return;
      }
      const created: ProductReview = data.review;
      setProduct((prev) =>
        prev
          ? {
              ...prev,
              reviewCount: prev.reviewCount + 1,
              reviews: [created, ...(prev.reviews ?? [])],
            }
          : prev
      );
      setRevTitle('');
      setRevComment('');
      setRevStatus('Thank you — your review is now published.');
    } catch {
      setRevError('Network error submitting review.');
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#5C4B3E] hover:text-[#1F1712] mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Spices
      </button>

      {/* Main 2-column PDP */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Multi-Image Gallery */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] rounded-lg overflow-hidden bg-[#F5EFE6] border border-[#E4DBD0]">
            <SafeImage
              src={product.images[activeImageIdx]?.imageUrl}
              alt={product.images[activeImageIdx]?.altText || name}
              fallbackLabel={name}
              loading="eager"
              className="w-full h-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex items-center gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-24 aspect-[4/3] rounded-md overflow-hidden border transition-all ${
                    idx === activeImageIdx
                      ? 'border-[#9B1C1C] ring-2 ring-[#9B1C1C]/20'
                      : 'border-[#E4DBD0] opacity-75 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={img.imageUrl} alt={img.altText || name} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#5C4B3E]">
              <span>{catName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{activeVar?.sku || product.sku}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F1712] mt-2 leading-tight">
              {name}
            </h1>
            <div className="flex items-center gap-2 mt-3 text-sm text-[#5C4B3E]">
              <span className="inline-flex items-center gap-1 font-medium text-[#1F1712] tabular-nums">
                <Star className="w-4 h-4 fill-[#C47A16] text-[#C47A16]" />
                {product.ratingAvg.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <a href="#reviews-section" className="underline underline-offset-4 hover:text-[#9B1C1C]">
                {product.reviewCount} verified reviews
              </a>
              <span aria-hidden="true">·</span>
              <span
                className={
                  !activeVar?.isAvailable
                    ? 'text-[#9B1C1C] font-medium'
                    : activeVar.stockQuantity <= activeVar.lowStockThreshold
                    ? 'text-[#C47A16] font-medium'
                    : 'text-[#1E5A3B] font-medium'
                }
              >
                {!activeVar?.isAvailable
                  ? copy.outOfStock
                  : activeVar.stockQuantity <= activeVar.lowStockThreshold
                  ? `Only ${activeVar.stockQuantity} left`
                  : copy.inStock}
              </span>
            </div>
          </div>

          {/* Price */}
          {activeVar && (
            <div className="py-4 border-y border-[#E4DBD0]">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-3xl font-semibold text-[#1F1712] tabular-nums">
                  {formatINR(activeVar.sellingPrice)}
                </span>
                {activeVar.mrp > activeVar.sellingPrice && (
                  <>
                    <span className="font-mono text-base text-[#8A796B] line-through tabular-nums">
                      MRP {formatINR(activeVar.mrp)}
                    </span>
                    <span className="text-sm font-semibold text-[#1E5A3B] tabular-nums">
                      Save {activeVar.discountPercent}%
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-[#5C4B3E] mt-1">
                {copy.gstIncluded} ({product.gstRate}% GST · HSN 0910)
              </p>
            </div>
          )}

          {/* Weight Variations */}
          <div>
            <p className="text-xs font-semibold text-[#1F1712] mb-2.5">
              Select Pack Weight — <span className="font-normal text-[#5C4B3E]">{activeVar?.weightLabel}</span>
            </p>
            <div className="grid grid-cols-5 gap-2">
              {product.variations.map((v) => {
                const selected = v.id === activeVar?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={!v.isAvailable}
                    onClick={() => {
                      setSelectedVarId(v.id);
                      setQty(1);
                    }}
                    className={`py-2.5 px-1 text-center rounded-md border transition-colors ${
                      selected
                        ? 'bg-[#1F1712] text-white border-[#1F1712]'
                        : v.isAvailable
                        ? 'bg-white text-[#1F1712] border-[#D8CEC1] hover:border-[#1F1712]'
                        : 'bg-[#F5EFE6] text-[#B4A698] border-[#E4DBD0] line-through cursor-not-allowed'
                    }`}
                  >
                    <div className="text-xs font-semibold tabular-nums">{v.weightLabel}</div>
                    <div className={`text-[11px] font-mono tabular-nums ${selected ? 'text-white/80' : 'text-[#5C4B3E]'}`}>
                      {formatINR(v.sellingPrice)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity + Buy CTA */}
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-[#D8CEC1] rounded-md bg-white h-12">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-full flex items-center justify-center hover:bg-[#F5EFE6]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">{qty}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(activeVar?.stockQuantity || 1, q + 1))}
                className="w-10 h-full flex items-center justify-center hover:bg-[#F5EFE6]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVar?.isAvailable}
              onClick={handleAdd}
              className={`flex-1 h-12 px-6 text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-2 ${
                !activeVar?.isAvailable
                  ? 'bg-[#EFE8DC] text-[#8A796B] cursor-not-allowed'
                  : added
                  ? 'bg-[#1E5A3B] text-white'
                  : 'bg-[#9B1C1C] hover:bg-[#7A1414] text-white'
              }`}
            >
              {added ? (
                <>
                  <Check className="w-4 h-4" />
                  {copy.added} to Bag
                </>
              ) : (
                `${copy.addToBag} · ${activeVar ? formatINR(activeVar.sellingPrice * qty) : ''}`
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="h-12 w-12 flex items-center justify-center rounded-md border border-[#D8CEC1] bg-white hover:bg-[#F5EFE6]"
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#9B1C1C] text-[#9B1C1C]' : 'text-[#5C4B3E]'}`} />
            </button>
          </div>

          {/* Pincode delivery checker */}
          <form onSubmit={checkPincode} className="pt-2 space-y-2">
            <label className="text-xs font-semibold text-[#1F1712] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-[#5C4B3E]" />
              Check Delivery Availability
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder={copy.pincodePlaceholder}
                className="flex-1 px-3 py-2 text-sm bg-white border border-[#D8CEC1] rounded-md font-mono tabular-nums"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold border border-[#1F1712] text-[#1F1712] rounded-md hover:bg-[#1F1712] hover:text-white transition-colors"
              >
                {copy.checkPincode}
              </button>
            </div>
            {pinResult && (
              <p className={`text-xs ${pinResult.serviceable ? 'text-[#1E5A3B]' : 'text-[#9B1C1C]'}`}>
                {pinResult.serviceable
                  ? `Deliverable to ${pincode} (${pinResult.region}) in ${pinResult.eta}. ${
                      pinResult.codAvailable ? 'Cash on Delivery available.' : 'Prepaid only.'
                    }`
                  : pinResult.error}
              </p>
            )}
          </form>

          {/* Description & Specs */}
          <div className="pt-4 border-t border-[#E4DBD0] space-y-4 text-sm leading-relaxed text-[#3A2D25]">
            <p>{desc}</p>
            <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs pt-2">
              <div>
                <dt className="text-[#5C4B3E]">{copy.origin}</dt>
                <dd className="font-semibold text-[#1F1712] mt-0.5">{product.origin}</dd>
              </div>
              <div>
                <dt className="text-[#5C4B3E]">{copy.heatLevel}</dt>
                <dd className="font-semibold text-[#1F1712] mt-0.5">{product.heatLevel}</dd>
              </div>
              <div>
                <dt className="text-[#5C4B3E]">{copy.shelfLife}</dt>
                <dd className="font-semibold text-[#1F1712] mt-0.5">{product.shelfLife}</dd>
              </div>
              <div>
                <dt className="text-[#5C4B3E]">Milling</dt>
                <dd className="font-semibold text-[#1F1712] mt-0.5">Cold Stone-Ground (≤ 40°C)</dd>
              </div>
            </dl>
            <div className="pt-2">
              <h2 className="text-xs font-semibold text-[#1F1712] mb-1">{copy.ingredients}</h2>
              <p className="text-xs text-[#5C4B3E] leading-relaxed">{ingredients}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section id="reviews-section" className="mt-20 pt-12 border-t border-[#E4DBD0] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F1712]">
              Customer Reviews ({product.reviews?.length ?? 0})
            </h2>
            <p className="text-sm text-[#5C4B3E] mt-1">
              Average {product.ratingAvg.toFixed(1)} out of 5 from verified Indian home kitchens.
            </p>
          </div>
          {(product.reviews ?? []).length === 0 ? (
            <p className="text-sm text-[#5C4B3E]">Be the first to share your tasting notes for this spice.</p>
          ) : (
            <div className="divide-y divide-[#EFE8DC]">
              {(product.reviews ?? []).map((rev) => (
                <div key={rev.id} className="py-5 first:pt-0 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#5C4B3E]">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#1F1712]">{rev.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{rev.authorCity}</span>
                      {rev.isVerifiedPurchase && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#1E5A3B]">Verified Purchase</span>
                        </>
                      )}
                    </div>
                    <span>{formatDateIN(rev.createdAt)}</span>
                  </div>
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
                  {rev.title && <h3 className="text-sm font-semibold text-[#1F1712]">{rev.title}</h3>}
                  <p className="text-sm text-[#3A2D25] leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Write a review */}
        <form onSubmit={handleReviewSubmit} className="lg:col-span-5 bg-white border border-[#E4DBD0] rounded-lg p-6 space-y-4 h-fit">
          <h3 className="font-display text-xl font-semibold text-[#1F1712]">Write a Review</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Your Name</label>
              <input
                type="text"
                required
                value={revName}
                onChange={(e) => setRevName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">City</label>
              <input
                type="text"
                value={revCity}
                onChange={(e) => setRevCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Rating</label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRevRating(n)}
                  aria-label={`${n} stars`}
                  className="p-1"
                >
                  <Star
                    className={`w-5 h-5 ${
                      n <= revRating ? 'fill-[#C47A16] text-[#C47A16]' : 'text-[#D8CEC1]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Headline</label>
            <input
              type="text"
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Rich aroma and authentic balance"
              className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Your Tasting Notes</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Tell others how you used this masala…"
              className="w-full px-3 py-2 text-sm border border-[#D8CEC1] rounded-md"
            />
          </div>
          {revError && <p className="text-xs text-[#9B1C1C]">{revError}</p>}
          {revStatus && <p className="text-xs text-[#1E5A3B]">{revStatus}</p>}
          <button
            type="submit"
            disabled={revSubmitting}
            className="w-full py-2.5 text-sm font-semibold bg-[#1F1712] text-white rounded-md hover:bg-[#3A2D25] disabled:opacity-60"
          >
            {revSubmitting ? 'Publishing…' : 'Submit Review'}
          </button>
        </form>
      </section>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#E4DBD0]">
          <h2 className="font-display text-2xl font-semibold text-[#1F1712] mb-6">
            Pair With Your Pantry
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                lang={lang}
                isWishlisted={wishlistIds.includes(p.id)}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={onOpenProduct}
                onAddToBag={onAddToBag}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
