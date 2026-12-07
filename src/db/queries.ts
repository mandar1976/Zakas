import { and, desc, eq, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  addresses,
  banners,
  categories,
  contactMessages,
  coupons,
  inventoryLogs,
  languages,
  newsletterSubscribers,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariations,
  reviews,
  settings,
  users,
  wishlists,
} from './schema.ts';

export async function getAllSettingsMap(): Promise<Record<string, string>> {
  try {
    const rows = await db.select().from(settings);
    const map: Record<string, string> = {};
    for (const row of rows) {
      map[row.key] = row.value;
    }
    return map;
  } catch (error) {
    console.error('Database query failed (settings):', error);
    throw new Error('Failed to load store settings.', { cause: error });
  }
}

export async function getStorefrontBootstrap() {
  try {
    const [cats, bans, langs, sets, activeCoupons] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(categories.displayOrder, categories.nameEn),
      db.select().from(banners).where(eq(banners.isActive, true)).orderBy(banners.sortOrder),
      db.select().from(languages).where(eq(languages.isActive, true)),
      db.select().from(settings),
      db.select().from(coupons).where(eq(coupons.isActive, true)),
    ]);

    const settingsMap: Record<string, string> = {};
    for (const s of sets) settingsMap[s.key] = s.value;

    return {
      categories: cats,
      banners: bans,
      languages: langs,
      settings: settingsMap,
      coupons: activeCoupons.map((c) => ({
        code: c.code,
        description: c.description,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minOrderAmount: Number(c.minOrderAmount),
        maxDiscount: Number(c.maxDiscount),
      })),
    };
  } catch (error) {
    console.error('Database query failed (bootstrap):', error);
    throw new Error('Failed to load storefront data.', { cause: error });
  }
}

export interface ProductQueryParams {
  category?: string;
  collection?: string;
  search?: string;
  sort?: string;
  includeInactive?: boolean;
}

export async function listProductsWithDetails(params: ProductQueryParams = {}) {
  try {
    const conditions = [];
    if (!params.includeInactive) {
      conditions.push(eq(products.isActive, true));
    }

    if (params.category && params.category !== 'all') {
      const catRows = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, params.category))
        .limit(1);
      if (catRows.length === 0) return [];
      conditions.push(eq(products.categoryId, catRows[0].id));
    }

    if (params.collection) {
      switch (params.collection) {
        case 'best-sellers':
          conditions.push(eq(products.isBestSeller, true));
          break;
        case 'popular':
          conditions.push(eq(products.isPopular, true));
          break;
        case 'new-arrivals':
          conditions.push(eq(products.isNewArrival, true));
          break;
        case 'featured':
          conditions.push(eq(products.isFeatured, true));
          break;
        case 'special-offers':
          conditions.push(eq(products.isSpecialOffer, true));
          break;
        default:
          break;
      }
    }

    if (params.search && params.search.trim().length > 0) {
      const pattern = `%${params.search.trim()}%`;
      conditions.push(
        or(
          ilike(products.nameEn, pattern),
          ilike(products.nameMr, pattern),
          ilike(products.descriptionEn, pattern),
          ilike(products.ingredientsEn, pattern),
          ilike(products.sku, pattern)
        )
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const prodRows = await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.isBestSeller), desc(products.isFeatured), products.id);

    if (prodRows.length === 0) return [];

    const productIds = prodRows.map((p) => p.id);
    const categoryIds = Array.from(new Set(prodRows.map((p) => p.categoryId)));

    const [catRows, imgRows, varRows] = await Promise.all([
      db.select().from(categories).where(inArray(categories.id, categoryIds)),
      db
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(productImages.sortOrder, productImages.id),
      db
        .select()
        .from(productVariations)
        .where(inArray(productVariations.productId, productIds))
        .orderBy(productVariations.weightGrams),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c]));
    const imgMap = new Map<number, typeof imgRows>();
    for (const img of imgRows) {
      const list = imgMap.get(img.productId) ?? [];
      list.push(img);
      imgMap.set(img.productId, list);
    }
    const varMap = new Map<number, typeof varRows>();
    for (const v of varRows) {
      const list = varMap.get(v.productId) ?? [];
      list.push(v);
      varMap.set(v.productId, list);
    }

    const enriched = prodRows.map((p) => {
      const cat = catMap.get(p.categoryId);
      const vars = (varMap.get(p.id) ?? []).map((v) => ({
        id: v.id,
        productId: v.productId,
        weightLabel: v.weightLabel,
        weightGrams: v.weightGrams,
        sku: v.sku,
        mrp: Number(v.mrp),
        sellingPrice: Number(v.sellingPrice),
        discountPercent: v.discountPercent,
        stockQuantity: v.stockQuantity,
        lowStockThreshold: v.lowStockThreshold,
        isAvailable: v.isAvailable && v.stockQuantity > 0,
      }));
      const defaultVar = vars.find((v) => v.weightLabel === '100g') ?? vars[0];
      return {
        id: p.id,
        categoryId: p.categoryId,
        categorySlug: cat?.slug ?? '',
        categoryNameEn: cat?.nameEn ?? '',
        categoryNameMr: cat?.nameMr ?? '',
        slug: p.slug,
        sku: p.sku,
        brand: p.brand,
        nameEn: p.nameEn,
        nameMr: p.nameMr,
        descriptionEn: p.descriptionEn,
        descriptionMr: p.descriptionMr,
        ingredientsEn: p.ingredientsEn,
        ingredientsMr: p.ingredientsMr,
        origin: p.origin,
        heatLevel: p.heatLevel,
        shelfLife: p.shelfLife,
        isBestSeller: p.isBestSeller,
        isPopular: p.isPopular,
        isNewArrival: p.isNewArrival,
        isFeatured: p.isFeatured,
        isSpecialOffer: p.isSpecialOffer,
        isActive: p.isActive,
        gstRate: Number(p.gstRate),
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        ratingAvg: Number(p.ratingAvg),
        reviewCount: p.reviewCount,
        images: imgMap.get(p.id) ?? [],
        variations: vars,
        basePrice: defaultVar?.sellingPrice ?? 0,
        baseMrp: defaultVar?.mrp ?? 0,
        totalStock: vars.reduce((acc, v) => acc + v.stockQuantity, 0),
        createdAt: p.createdAt,
      };
    });

    if (params.sort === 'price-asc') {
      enriched.sort((a, b) => a.basePrice - b.basePrice);
    } else if (params.sort === 'price-desc') {
      enriched.sort((a, b) => b.basePrice - a.basePrice);
    } else if (params.sort === 'rating') {
      enriched.sort((a, b) => b.ratingAvg - a.ratingAvg);
    } else if (params.sort === 'newest') {
      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return enriched;
  } catch (error) {
    console.error('Database query failed (products):', error);
    throw new Error('Failed to load products.', { cause: error });
  }
}

export async function getProductBySlug(slug: string) {
  try {
    const all = await listProductsWithDetails({ includeInactive: false });
    const found = all.find((p) => p.slug === slug);
    if (!found) return null;

    const prodReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, found.id), eq(reviews.isApproved, true)))
      .orderBy(desc(reviews.createdAt));

    return {
      ...found,
      reviews: prodReviews,
    };
  } catch (error) {
    console.error('Database query failed (product detail):', error);
    throw new Error('Failed to load product details.', { cause: error });
  }
}

export async function getFeaturedReviews(limit = 6) {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        productNameEn: products.nameEn,
        productSlug: products.slug,
        authorName: reviews.authorName,
        authorCity: reviews.authorCity,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .where(eq(reviews.isApproved, true))
      .orderBy(desc(reviews.rating), desc(reviews.createdAt))
      .limit(limit);
    return rows;
  } catch (error) {
    console.error('Database query failed (reviews):', error);
    throw new Error('Failed to load customer reviews.', { cause: error });
  }
}

export async function getAdminAnalytics() {
  try {
    const [allOrders, allUsers, allProducts, lowStockVars, allReviews, recentMessages] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(products),
      db
        .select({
          id: productVariations.id,
          productId: productVariations.productId,
          productName: products.nameEn,
          weightLabel: productVariations.weightLabel,
          sku: productVariations.sku,
          stockQuantity: productVariations.stockQuantity,
          lowStockThreshold: productVariations.lowStockThreshold,
        })
        .from(productVariations)
        .innerJoin(products, eq(productVariations.productId, products.id))
        .where(lte(productVariations.stockQuantity, productVariations.lowStockThreshold))
        .orderBy(productVariations.stockQuantity),
      db.select().from(reviews).orderBy(desc(reviews.createdAt)),
      db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(20),
    ]);

    const nonCancelled = allOrders.filter((o) => o.orderStatus !== 'CANCELLED');
    const totalSales = nonCancelled.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const pendingOrders = allOrders.filter((o) =>
      ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED'].includes(o.orderStatus)
    ).length;
    const completedOrders = allOrders.filter((o) => o.orderStatus === 'DELIVERED').length;

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyRevenue = nonCancelled
      .filter((o) => new Date(o.createdAt) >= monthStart)
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);

    // Group revenue by month (last 6 months)
    const monthlyBuckets: Record<string, { month: string; revenue: number; orders: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      monthlyBuckets[key] = { month: label, revenue: 0, orders: 0 };
    }
    for (const o of nonCancelled) {
      const d = new Date(o.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyBuckets[key]) {
        monthlyBuckets[key].revenue += Number(o.totalAmount);
        monthlyBuckets[key].orders += 1;
      }
    }

    // Payment method split
    const paymentSplit: Record<string, number> = { COD: 0, UPI: 0, RAZORPAY: 0 };
    for (const o of nonCancelled) {
      paymentSplit[o.paymentMethod] = (paymentSplit[o.paymentMethod] ?? 0) + Number(o.totalAmount);
    }

    return {
      stats: {
        totalSales: Number(totalSales.toFixed(2)),
        totalOrders: allOrders.length,
        totalCustomers: allUsers.filter((u) => u.role === 'customer').length,
        totalProducts: allProducts.length,
        lowStockCount: lowStockVars.length,
        pendingOrders,
        completedOrders,
        monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
      },
      monthlySeries: Object.values(monthlyBuckets).map((b) => ({
        ...b,
        revenue: Number(b.revenue.toFixed(2)),
      })),
      paymentSplit: Object.entries(paymentSplit).map(([method, amount]) => ({
        method,
        amount: Number(amount.toFixed(2)),
      })),
      lowStockItems: lowStockVars,
      pendingReviewsCount: allReviews.filter((r) => !r.isApproved).length,
      unreadMessagesCount: recentMessages.filter((m) => m.status === 'NEW').length,
    };
  } catch (error) {
    console.error('Database query failed (admin analytics):', error);
    throw new Error('Failed to load dashboard analytics.', { cause: error });
  }
}

export {
  addresses,
  banners,
  categories,
  contactMessages,
  coupons,
  inventoryLogs,
  languages,
  newsletterSubscribers,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariations,
  reviews,
  settings,
  sql,
  users,
  wishlists,
};
