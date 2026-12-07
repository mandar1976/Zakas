import { useState } from 'react';
import { Heart, Check, Star } from 'lucide-react';
import type { Language, Product, ProductVariation } from '../types';
import { UI_COPY } from '../data/staticContent';
import { formatINR } from '../lib/format';
import { SafeImage } from './SafeImage';

interface ProductCardProps {
  product: Product;
  lang: Language;
  isWishlisted: boolean;
  onToggleWishlist: (productId: number) => void;
  onOpenProduct: (slug: string) => void;
  onAddToBag: (product: Product, variation: ProductVariation, quantity: number) => void;
}

export function ProductCard({
  product,
  lang,
  isWishlisted,
  onToggleWishlist,
  onOpenProduct,
  onAddToBag,
}: ProductCardProps) {
  const copy = UI_COPY[lang];
  const defaultVar =
    product.variations.find((v) => v.weightLabel === '100g') ?? product.variations[0];
  const [selectedVarId, setSelectedVarId] = useState<number>(defaultVar?.id ?? 0);
  const [justAdded, setJustAdded] = useState(false);

  const activeVar =
    product.variations.find((v) => v.id === selectedVarId) ?? defaultVar;
  const primaryImg = product.images[0]?.imageUrl;
  const secondaryImg = product.images[1]?.imageUrl;
  const name = lang === 'mr' ? product.nameMr : product.nameEn;
  const categoryName = lang === 'mr' ? product.categoryNameMr : product.categoryNameEn;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeVar || !activeVar.isAvailable) return;
    onAddToBag(product, activeVar, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <article className="group flex flex-col bg-white border border-[#E4DBD0] rounded-lg overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      {/* Image area (~68% visual weight, uniform 4:3 aspect ratio) */}
      <div
        onClick={() => onOpenProduct(product.slug)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onOpenProduct(product.slug)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5EFE6] cursor-pointer"
      >
        <SafeImage
          src={primaryImg}
          alt={name}
          fallbackLabel={name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {secondaryImg && (
          <SafeImage
            src={secondaryImg}
            alt={`${name} alternate view`}
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}
        <button
          type="button"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className="absolute top-3 right-3 h-9 w-9 flex items-center justify-center rounded-md bg-white/90 text-[#1F1712] hover:bg-white transition-colors focus-visible:ring-2 focus-visible:ring-[#9B1C1C]"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#9B1C1C] text-[#9B1C1C]' : 'text-[#5C4B3E]'}`}
          />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C4B3E]">
          <span className="truncate">{categoryName}</span>
          <span className="flex items-center gap-1 shrink-0 tabular-nums text-[#1F1712] font-medium">
            <Star className="w-3.5 h-3.5 fill-[#C47A16] text-[#C47A16]" />
            {product.ratingAvg.toFixed(1)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product.slug)}
          className="text-left font-display text-[17px] leading-snug font-semibold text-[#1F1712] group-hover:text-[#9B1C1C] transition-colors line-clamp-2"
        >
          {name}
        </button>

        <p className="text-xs text-[#5C4B3E] flex items-center gap-1.5">
          <span>{product.origin}</span>
          <span aria-hidden="true">·</span>
          <span>{product.heatLevel}</span>
          {activeVar && activeVar.stockQuantity <= activeVar.lowStockThreshold && activeVar.stockQuantity > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#9B1C1C] font-medium">{copy.lowStock}</span>
            </>
          )}
        </p>

        {/* Weight selector buttons */}
        {product.variations.length > 0 && (
          <div className="flex items-center gap-1 pt-1 overflow-x-auto" role="group" aria-label="Pack weight">
            {product.variations.slice(0, 4).map((v) => {
              const active = v.id === activeVar?.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVarId(v.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums border ${
                    active
                      ? 'bg-[#1F1712] text-white border-[#1F1712]'
                      : 'bg-[#FDFBF7] text-[#5C4B3E] border-[#E4DBD0] hover:border-[#1F1712]'
                  }`}
                >
                  {v.weightLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Price + Quick Add baseline aligned */}
        <div className="mt-auto pt-3 border-t border-[#EFE8DC] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="font-mono text-[15px] font-semibold text-[#1F1712] tabular-nums">
              {activeVar ? formatINR(activeVar.sellingPrice) : '—'}
            </span>
            {activeVar && activeVar.mrp > activeVar.sellingPrice && (
              <span className="font-mono text-xs text-[#8A796B] line-through tabular-nums">
                {formatINR(activeVar.mrp)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!activeVar || !activeVar.isAvailable}
            onClick={handleQuickAdd}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
              !activeVar || !activeVar.isAvailable
                ? 'bg-[#EFE8DC] text-[#8A796B] cursor-not-allowed'
                : justAdded
                ? 'bg-[#1E5A3B] text-white'
                : 'bg-[#9B1C1C] text-white hover:bg-[#7A1414]'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {copy.added}
              </>
            ) : !activeVar || !activeVar.isAvailable ? (
              copy.outOfStock
            ) : (
              copy.addToBag
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
