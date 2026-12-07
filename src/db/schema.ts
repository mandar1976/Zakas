import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Users (Customers & Admins synced with Firebase Auth)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    name: text('name').notNull().default(''),
    phone: text('phone').notNull().default(''),
    role: text('role').notNull().default('customer'), // 'customer' | 'manager' | 'admin' | 'super_admin'
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_role_idx').on(table.role)]
);

// 2. Categories (Unlimited admin-managed categories)
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    slug: text('slug').notNull().unique(),
    nameEn: text('name_en').notNull(),
    nameMr: text('name_mr').notNull(),
    descriptionEn: text('description_en').notNull().default(''),
    descriptionMr: text('description_mr').notNull().default(''),
    imageUrl: text('image_url').notNull().default(''),
    accentColor: text('accent_color').notNull().default('#9B1C1C'),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('categories_order_idx').on(table.displayOrder)]
);

// 3. Products
export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    slug: text('slug').notNull().unique(),
    sku: text('sku').notNull().unique(),
    brand: text('brand').notNull().default('Swadista'),
    nameEn: text('name_en').notNull(),
    nameMr: text('name_mr').notNull(),
    descriptionEn: text('description_en').notNull(),
    descriptionMr: text('description_mr').notNull(),
    ingredientsEn: text('ingredients_en').notNull(),
    ingredientsMr: text('ingredients_mr').notNull(),
    origin: text('origin').notNull().default('India'),
    heatLevel: text('heat_level').notNull().default('Medium'), // 'Mild' | 'Medium' | 'Bold' | 'Aromatic'
    shelfLife: text('shelf_life').notNull().default('12 Months'),
    isBestSeller: boolean('is_best_seller').notNull().default(false),
    isPopular: boolean('is_popular').notNull().default(false),
    isNewArrival: boolean('is_new_arrival').notNull().default(false),
    isFeatured: boolean('is_featured').notNull().default(false),
    isSpecialOffer: boolean('is_special_offer').notNull().default(false),
    isActive: boolean('is_active').notNull().default(true),
    gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull().default('5.00'),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
    ratingAvg: numeric('rating_avg', { precision: 3, scale: 2 }).notNull().default('4.80'),
    reviewCount: integer('review_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_active_idx').on(table.isActive),
  ]
);

// 4. Product Images (Multiple images per product)
export const productImages = pgTable(
  'product_images',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    imageUrl: text('image_url').notNull(),
    altText: text('alt_text').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    isPrimary: boolean('is_primary').notNull().default(false),
  },
  (table) => [index('product_images_product_idx').on(table.productId)]
);

// 5. Product Variations & Inventory (50g, 100g, 200g, 500g, 1kg)
export const productVariations = pgTable(
  'product_variations',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    weightLabel: text('weight_label').notNull(), // '50g' | '100g' | '200g' | '500g' | '1kg'
    weightGrams: integer('weight_grams').notNull(),
    sku: text('sku').notNull().unique(),
    mrp: numeric('mrp', { precision: 10, scale: 2 }).notNull(),
    sellingPrice: numeric('selling_price', { precision: 10, scale: 2 }).notNull(),
    discountPercent: integer('discount_percent').notNull().default(0),
    stockQuantity: integer('stock_quantity').notNull().default(50),
    lowStockThreshold: integer('low_stock_threshold').notNull().default(12),
    isAvailable: boolean('is_available').notNull().default(true),
  },
  (table) => [
    index('product_variations_product_idx').on(table.productId),
    uniqueIndex('product_variations_unique_weight').on(table.productId, table.weightLabel),
  ]
);

// 6. Inventory Audit Logs
export const inventoryLogs = pgTable(
  'inventory_logs',
  {
    id: serial('id').primaryKey(),
    variationId: integer('variation_id')
      .references(() => productVariations.id, { onDelete: 'cascade' })
      .notNull(),
    delta: integer('delta').notNull(),
    reason: text('reason').notNull(), // 'ORDER' | 'RESTOCK' | 'ADJUSTMENT' | 'CANCELLED'
    referenceId: text('reference_id').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('inventory_logs_var_idx').on(table.variationId)]
);

// 7. Customer Shipping Addresses
export const addresses = pgTable(
  'addresses',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    fullName: text('full_name').notNull(),
    phone: text('phone').notNull(),
    line1: text('line1').notNull(),
    line2: text('line2').notNull().default(''),
    city: text('city').notNull(),
    state: text('state').notNull(),
    pincode: text('pincode').notNull(),
    isDefault: boolean('is_default').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('addresses_user_idx').on(table.userId)]
);

// 8. Coupons
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description').notNull().default(''),
  discountType: text('discount_type').notNull().default('percent'), // 'percent' | 'flat'
  discountValue: numeric('discount_value', { precision: 10, scale: 2 }).notNull(),
  minOrderAmount: numeric('min_order_amount', { precision: 10, scale: 2 }).notNull().default('0'),
  maxDiscount: numeric('max_discount', { precision: 10, scale: 2 }).notNull().default('500'),
  usageLimit: integer('usage_limit').notNull().default(1000),
  usedCount: integer('used_count').notNull().default(0),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Orders
export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone').notNull(),
    shippingAddress: text('shipping_address').notNull(), // JSON string
    pincode: text('pincode').notNull(),
    subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 10, scale: 2 }).notNull().default('0'),
    couponCode: text('coupon_code').notNull().default(''),
    gstAmount: numeric('gst_amount', { precision: 10, scale: 2 }).notNull().default('0'),
    deliveryCharge: numeric('delivery_charge', { precision: 10, scale: 2 }).notNull().default('0'),
    totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
    paymentMethod: text('payment_method').notNull().default('COD'), // 'COD' | 'RAZORPAY' | 'UPI'
    paymentStatus: text('payment_status').notNull().default('PENDING'), // 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED'
    orderStatus: text('order_status').notNull().default('PLACED'), // 'PLACED' | 'CONFIRMED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
    trackingNote: text('tracking_note').notNull().default('Order received and queued for fresh batch packing.'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_user_idx').on(table.userId),
    index('orders_status_idx').on(table.orderStatus),
    index('orders_created_idx').on(table.createdAt),
  ]
);

// 10. Order Items
export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
    variationId: integer('variation_id').references(() => productVariations.id, { onDelete: 'set null' }),
    productName: text('product_name').notNull(),
    weightLabel: text('weight_label').notNull(),
    sku: text('sku').notNull(),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
    mrp: numeric('mrp', { precision: 10, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull(),
    gstRate: numeric('gst_rate', { precision: 5, scale: 2 }).notNull().default('5.00'),
    lineTotal: numeric('line_total', { precision: 10, scale: 2 }).notNull(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)]
);

// 11. Payments (Zero card numbers stored — only gateway verification tokens/IDs)
export const payments = pgTable(
  'payments',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    method: text('method').notNull(), // 'COD' | 'RAZORPAY' | 'UPI'
    gatewayOrderId: text('gateway_order_id').notNull().default(''),
    gatewayPaymentId: text('gateway_payment_id').notNull().default(''),
    upiRef: text('upi_ref').notNull().default(''),
    amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('INR'),
    status: text('status').notNull().default('PENDING'), // 'PENDING' | 'VERIFIED' | 'FAILED' | 'REFUNDED'
    verifiedAt: timestamp('verified_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('payments_order_idx').on(table.orderId)]
);

// 12. Reviews
export const reviews = pgTable(
  'reviews',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    authorName: text('author_name').notNull(),
    authorCity: text('author_city').notNull().default('Mumbai'),
    rating: integer('rating').notNull(),
    title: text('title').notNull().default(''),
    comment: text('comment').notNull(),
    isVerifiedPurchase: boolean('is_verified_purchase').notNull().default(false),
    isApproved: boolean('is_approved').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('reviews_product_idx').on(table.productId)]
);

// 13. Wishlists
export const wishlists = pgTable(
  'wishlists',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('wishlists_user_product_uidx').on(table.userId, table.productId)]
);

// 14. Banners
export const banners = pgTable('banners', {
  id: serial('id').primaryKey(),
  slot: text('slot').notNull().default('hero'), // 'hero' | 'promo'
  titleEn: text('title_en').notNull(),
  titleMr: text('title_mr').notNull(),
  subtitleEn: text('subtitle_en').notNull().default(''),
  subtitleMr: text('subtitle_mr').notNull().default(''),
  ctaLabelEn: text('cta_label_en').notNull().default('Shop Collection'),
  ctaLabelMr: text('cta_label_mr').notNull().default('खरेदी करा'),
  ctaTarget: text('cta_target').notNull().default('shop'),
  imageUrl: text('image_url').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 15. Settings (Key-value store for GST, shipping, payment toggles, site content)
export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 16. Languages
export const languages = pgTable('languages', {
  code: text('code').primaryKey(), // 'en' | 'mr'
  name: text('name').notNull(),
  nativeName: text('native_name').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
});

// 17. Contact Messages & Newsletter Subscribers
export const contactMessages = pgTable('contact_messages', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('NEW'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable('newsletter_subscribers', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  language: text('language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
  variations: many(productVariations),
  reviews: many(reviews),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const productVariationsRelations = relations(productVariations, ({ one }) => ({
  product: one(products, {
    fields: [productVariations.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
  payments: many(payments),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
}));

export const reviewsRelations = relations(reviews, ({ one }) => ({
  product: one(products, {
    fields: [reviews.productId],
    references: [products.id],
  }),
}));
