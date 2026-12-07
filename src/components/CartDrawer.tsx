import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import type { CartItem, Language } from '../types';
import { UI_COPY } from '../data/staticContent';
import { formatINR } from '../lib/format';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  lang: Language;
  freeShippingThreshold: number;
  flatShippingCharge: number;
  onClose: () => void;
  onUpdateQty: (variationId: number, delta: number) => void;
  onRemove: (variationId: number) => void;
  onCheckout: () => void;
  onBrowseShop: () => void;
}

export function CartDrawer({
  open,
  items,
  lang,
  freeShippingThreshold,
  flatShippingCharge,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
  onBrowseShop,
}: CartDrawerProps) {
  if (!open) return null;
  const copy = UI_COPY[lang];
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);
  const delivery = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : flatShippingCharge;
  const total = subtotal + delivery;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div className="flex-1" onClick={onClose} />
      <aside className="w-full max-w-md bg-[#FDFBF7] h-full flex flex-col border-l border-[#E4DBD0] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4DBD0]">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-[#1F1712]">{copy.bag}</h2>
            <span className="text-xs text-[#5C4B3E] tabular-nums">
              · {items.reduce((s, i) => s + i.quantity, 0)} item(s)
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="h-9 w-9 flex items-center justify-center rounded-md hover:bg-[#EFE8DC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#F5EFE6] border-b border-[#E4DBD0] text-xs text-[#1F1712]">
            {remainingForFree === 0 ? (
              <span className="text-[#1E5A3B] font-medium">
                Your order qualifies for free shipping across India.
              </span>
            ) : (
              <span>
                Add <strong className="font-mono tabular-nums">{formatINR(remainingForFree)}</strong> more for free delivery.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#EFE8DC]">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <ShoppingBag className="w-10 h-10 text-[#B4A698] mb-3" />
              <p className="font-display text-lg font-medium text-[#1F1712]">Your spice bag is empty</p>
              <p className="text-sm text-[#5C4B3E] mt-1 max-w-xs">
                Explore freshly stone-ground single-origin masalas milled weekly in Kolhapur.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseShop();
                }}
                className="mt-5 px-5 py-2.5 text-sm font-semibold bg-[#9B1C1C] text-white rounded-md hover:bg-[#7A1414]"
              >
                {copy.viewAll}
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.variationId} className="py-4 first:pt-0 flex gap-4">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.nameEn}
                  className="w-20 h-16 rounded-md object-cover bg-[#F5EFE6] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#1F1712] leading-snug line-clamp-2">
                      {lang === 'mr' ? item.nameMr : item.nameEn}
                    </h3>
                    <button
                      type="button"
                      onClick={() => onRemove(item.variationId)}
                      aria-label={`Remove ${item.nameEn}`}
                      className="text-[#8A796B] hover:text-[#9B1C1C] p-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#5C4B3E] mt-0.5 tabular-nums">
                    {item.weightLabel} · {item.sku}
                  </p>
                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center border border-[#D8CEC1] rounded-md bg-white">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => onUpdateQty(item.variationId, -1)}
                        className="h-7 w-7 flex items-center justify-center text-[#1F1712] hover:bg-[#F5EFE6]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= item.maxStock}
                        onClick={() => onUpdateQty(item.variationId, 1)}
                        className="h-7 w-7 flex items-center justify-center text-[#1F1712] hover:bg-[#F5EFE6] disabled:opacity-40"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#1F1712] tabular-nums">
                      {formatINR(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E4DBD0] bg-white space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5C4B3E]">
                <span>{copy.subtotal}</span>
                <span className="font-mono tabular-nums">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C4B3E]">
                <span>{copy.delivery}</span>
                <span className="font-mono tabular-nums">
                  {delivery === 0 ? copy.free : formatINR(delivery)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#1F1712] text-base pt-2 border-t border-[#EFE8DC]">
                <span>{copy.total}</span>
                <span className="font-mono tabular-nums">{formatINR(total)}</span>
              </div>
            </div>
            <p className="text-[11px] text-[#5C4B3E]">{copy.gstIncluded}. Apply coupons at checkout.</p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCheckout();
              }}
              className="w-full py-3 px-4 bg-[#9B1C1C] hover:bg-[#7A1414] text-white text-sm font-semibold rounded-md transition-colors"
            >
              {copy.checkout}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
