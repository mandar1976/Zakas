import { Printer, X } from 'lucide-react';
import type { OrderRecord } from '../types';
import { formatDateIN, formatINR, parseShippingAddress } from '../lib/format';

interface InvoiceModalProps {
  order: OrderRecord | null;
  settings: Record<string, string>;
  onClose: () => void;
}

export function InvoiceModal({ order, settings, onClose }: InvoiceModalProps) {
  if (!order) return null;
  const addr = parseShippingAddress(order.shippingAddress);
  const taxableValue = Math.max(0, order.subtotal - order.discountAmount - order.gstAmount);
  const halfGst = order.gstAmount / 2;
  const isMaharashtra = addr.state?.toLowerCase().includes('maharashtra') || order.pincode.startsWith('40') || order.pincode.startsWith('41') || order.pincode.startsWith('42') || order.pincode.startsWith('43') || order.pincode.startsWith('44');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-[#E4DBD0] rounded-lg shadow-2xl overflow-hidden my-auto">
        <div className="no-print flex items-center justify-between px-6 py-4 border-b border-[#E4DBD0] bg-[#FDFBF7]">
          <h3 className="font-display text-lg font-semibold text-[#1F1712]">
            Tax Invoice · {order.orderNumber}
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 text-xs font-semibold bg-[#1F1712] text-white rounded-md inline-flex items-center gap-1.5 hover:bg-[#3A2D25]"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="h-9 w-9 flex items-center justify-center rounded-md hover:bg-[#EFE8DC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 text-sm text-[#1F1712] space-y-6">
          {/* Header */}
          <div className="flex flex-wrap justify-between gap-4 border-b border-[#E4DBD0] pb-5">
            <div>
              <p className="font-display text-2xl font-bold text-[#9B1C1C]">Swadista Masala Co.</p>
              <p className="text-xs text-[#5C4B3E] mt-1">
                {settings.store_address || 'Plot 14, Shivaji Udyamnagar, Kolhapur, Maharashtra 416008'}
              </p>
              <p className="text-xs text-[#5C4B3E] font-mono mt-0.5">
                GSTIN: {settings.store_gstin || '27AABCS4829K1Z5'} · FSSAI: {settings.store_fssai || '11524042000891'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-[#5C4B3E]">TAX INVOICE (ORIGINAL)</p>
              <p className="font-mono text-sm font-semibold mt-1">{order.orderNumber}</p>
              <p className="text-xs text-[#5C4B3E] mt-0.5">Date: {formatDateIN(order.createdAt)}</p>
              <p className="text-xs text-[#5C4B3E] mt-0.5">
                Payment: {order.paymentMethod} ({order.paymentStatus})
              </p>
            </div>
          </div>

          {/* Bill To */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-[#5C4B3E] mb-1">Billed &amp; Shipped To</p>
              <p className="font-semibold text-sm text-[#1F1712]">{order.customerName}</p>
              <p>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</p>
              <p>{addr.city}, {addr.state} — {order.pincode}</p>
              <p className="mt-1">Phone: {order.customerPhone}</p>
              <p>Email: {order.customerEmail}</p>
            </div>
            <div className="sm:text-right">
              <p className="font-semibold text-[#5C4B3E] mb-1">Place of Supply</p>
              <p className="font-medium">{addr.state || 'India'} ({order.pincode})</p>
              <p className="text-[#5C4B3E] mt-2">HSN Code (Spices &amp; Blends): 0910</p>
              <p className="text-[#5C4B3E]">Order Status: {order.orderStatus}</p>
            </div>
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-[#1F1712] text-left">
                  <th className="py-2 font-semibold">Item</th>
                  <th className="py-2 font-semibold">SKU</th>
                  <th className="py-2 font-semibold text-right">Qty</th>
                  <th className="py-2 font-semibold text-right">Rate</th>
                  <th className="py-2 font-semibold text-right">GST</th>
                  <th className="py-2 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE8DC]">
                {(order.items ?? []).map((item, idx) => (
                  <tr key={item.id ?? idx}>
                    <td className="py-2.5 pr-2">
                      <span className="font-medium">{item.productName}</span>
                      <span className="text-[#5C4B3E]"> ({item.weightLabel})</span>
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-[#5C4B3E]">{item.sku}</td>
                    <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums">{formatINR(item.unitPrice)}</td>
                    <td className="py-2.5 text-right tabular-nums">{item.gstRate}%</td>
                    <td className="py-2.5 text-right font-mono font-medium tabular-nums">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full max-w-xs space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5C4B3E]">Subtotal (Incl. GST)</span>
                <span className="font-mono tabular-nums">{formatINR(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#1E5A3B]">
                  <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                  <span className="font-mono tabular-nums">-{formatINR(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#5C4B3E]">
                <span>Taxable Value</span>
                <span className="font-mono tabular-nums">{formatINR(taxableValue)}</span>
              </div>
              {isMaharashtra ? (
                <>
                  <div className="flex justify-between text-[#5C4B3E]">
                    <span>CGST (2.5%)</span>
                    <span className="font-mono tabular-nums">{formatINR(halfGst)}</span>
                  </div>
                  <div className="flex justify-between text-[#5C4B3E]">
                    <span>SGST (2.5%)</span>
                    <span className="font-mono tabular-nums">{formatINR(halfGst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-[#5C4B3E]">
                  <span>IGST (5.0%)</span>
                  <span className="font-mono tabular-nums">{formatINR(order.gstAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#5C4B3E]">Shipping</span>
                <span className="font-mono tabular-nums">
                  {order.deliveryCharge > 0 ? formatINR(order.deliveryCharge) : 'Free'}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#1F1712] text-sm font-semibold">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">{formatINR(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#5C4B3E] border-t border-[#EFE8DC] pt-4 text-center">
            This is a computer-generated GST tax invoice. Thank you for cooking with Swadista Masala Co.
          </p>
        </div>
      </div>
    </div>
  );
}
