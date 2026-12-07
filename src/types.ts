export type Language = 'en' | 'mr';

export interface Category {
  id: number;
  slug: string;
  nameEn: string;
  nameMr: string;
  descriptionEn: string;
  descriptionMr: string;
  imageUrl: string;
  accentColor: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductImage {
  id: number;
  productId: number;
  imageUrl: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariation {
  id: number;
  productId: number;
  weightLabel: string;
  weightGrams: number;
  sku: string;
  mrp: number;
  sellingPrice: number;
  discountPercent: number;
  stockQuantity: number;
  lowStockThreshold: number;
  isAvailable: boolean;
}

export interface ProductReview {
  id: number;
  productId: number;
  authorName: string;
  authorCity: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  productNameEn?: string;
  productSlug?: string;
}

export interface Product {
  id: number;
  categoryId: number;
  categorySlug: string;
  categoryNameEn: string;
  categoryNameMr: string;
  slug: string;
  sku: string;
  brand: string;
  nameEn: string;
  nameMr: string;
  descriptionEn: string;
  descriptionMr: string;
  ingredientsEn: string;
  ingredientsMr: string;
  origin: string;
  heatLevel: string;
  shelfLife: string;
  isBestSeller: boolean;
  isPopular: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  isSpecialOffer: boolean;
  isActive: boolean;
  gstRate: number;
  seoTitle: string;
  seoDescription: string;
  ratingAvg: number;
  reviewCount: number;
  images: ProductImage[];
  variations: ProductVariation[];
  basePrice: number;
  baseMrp: number;
  totalStock: number;
  reviews?: ProductReview[];
}

export interface Banner {
  id: number;
  slot: string;
  titleEn: string;
  titleMr: string;
  subtitleEn: string;
  subtitleMr: string;
  ctaLabelEn: string;
  ctaLabelMr: string;
  ctaTarget: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CouponInfo {
  id?: number;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  usageLimit?: number;
  usedCount?: number;
  isActive?: boolean;
}

export interface CartItem {
  productId: number;
  variationId: number;
  slug: string;
  nameEn: string;
  nameMr: string;
  weightLabel: string;
  sku: string;
  imageUrl: string;
  unitPrice: number;
  mrp: number;
  gstRate: number;
  quantity: number;
  maxStock: number;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: 'customer' | 'manager' | 'admin' | 'super_admin';
}

export interface ShippingAddress {
  id?: number;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  pincode: string;
  subtotal: number;
  discountAmount: number;
  couponCode: string;
  gstAmount: number;
  deliveryCharge: number;
  totalAmount: number;
  paymentMethod: 'COD' | 'RAZORPAY' | 'UPI';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: 'PLACED' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
  trackingNote: string;
  createdAt: string;
  items?: Array<{
    id: number;
    productName: string;
    weightLabel: string;
    sku: string;
    unitPrice: number;
    mrp: number;
    quantity: number;
    gstRate: number;
    lineTotal: number;
  }>;
}

export type AppView =
  | 'home'
  | 'shop'
  | 'product'
  | 'checkout'
  | 'orders'
  | 'track'
  | 'wishlist'
  | 'recipes'
  | 'about'
  | 'contact'
  | 'policy'
  | 'admin';

export type PolicySlug = 'privacy' | 'terms' | 'refund' | 'shipping' | 'mysql-guide';
