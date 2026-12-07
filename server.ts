import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  addresses,
  banners,
  categories,
  contactMessages,
  coupons,
  getAdminAnalytics,
  getAllSettingsMap,
  getFeaturedReviews,
  getProductBySlug,
  getStorefrontBootstrap,
  inventoryLogs,
  listProductsWithDetails,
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
} from './src/db/queries.ts';
import {
  type AuthRequest,
  constantTimeStringEqual,
  createRateLimiter,
  getSettingValue,
  hashPassword,
  issueSessionToken,
  optionalAuth,
  requireAdmin,
  requireAuth,
  setSettingValue,
  syncFirebaseUser,
  verifyPassword,
} from './src/middleware/auth.ts';
import { getAdminAuth } from './src/lib/firebase-admin.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Security headers (iframe-safe)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const authRateLimit = createRateLimiter(20, 60_000);
const writeRateLimit = createRateLimiter(30, 60_000);

function csvCell(val: unknown): string {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

// ============================================================================
// PUBLIC AUTH ROUTES
// ============================================================================

app.get('/api/auth/status', async (_req: Request, res: Response) => {
  try {
    const [adminAuth, claimedHash] = await Promise.all([
      getAdminAuth(),
      getSettingValue('auth_admin_passcode_hash'),
    ]);
    const hasEnvAdminPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      firebaseEnabled: Boolean(adminAuth),
      hasEnvAdminPasscode,
      adminClaimRequired: !hasEnvAdminPasscode && !claimedHash,
    });
  } catch {
    res.json({
      firebaseEnabled: false,
      hasEnvAdminPasscode: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      adminClaimRequired: false,
    });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

app.post('/api/auth/register', authRateLimit, async (req: Request, res: Response) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').toLowerCase().trim();
    const phone = String(req.body?.phone ?? '').trim();
    const password = String(req.body?.password ?? '');

    if (!name || name.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const uid = `local_${crypto.randomUUID()}`;
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email,
        name: name.slice(0, 120),
        phone: phone.slice(0, 24),
        role: 'customer',
      })
      .returning();

    await setSettingValue(`auth_pw:${created.uid}`, hashPassword(password));

    const profile = {
      id: created.id,
      uid: created.uid,
      email: created.email,
      name: created.name,
      phone: created.phone,
      role: created.role,
    };
    const token = issueSessionToken(profile);
    return res.status(201).json({ user: profile, token });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
});

app.post('/api/auth/login', authRateLimit, async (req: Request, res: Response) => {
  try {
    const email = String(req.body?.email ?? '').toLowerCase().trim();
    const password = String(req.body?.password ?? '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (rows.length === 0 || !rows[0].isActive) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const userRow = rows[0];
    const storedHash = await getSettingValue(`auth_pw:${userRow.uid}`);
    if (!storedHash || !verifyPassword(password, storedHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const profile = {
      id: userRow.id,
      uid: userRow.uid,
      email: userRow.email,
      name: userRow.name,
      phone: userRow.phone,
      role: userRow.role,
    };
    const token = issueSessionToken(profile);
    return res.json({ user: profile, token });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Sign in failed. Please try again.' });
  }
});

// One-time first-run admin password setup (locked once claimed or env ADMIN_PASSCODE set)
app.post('/api/auth/admin/claim', authRateLimit, async (req: Request, res: Response) => {
  try {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      return res.status(403).json({ error: 'Admin passcode is managed via server secrets.' });
    }
    const existingHash = await getSettingValue('auth_admin_passcode_hash');
    if (existingHash) {
      return res.status(409).json({ error: 'Admin access has already been claimed. Please sign in.' });
    }

    const password = String(req.body?.password ?? '');
    const email = String(req.body?.email ?? 'services.mum@gmail.com').toLowerCase().trim();
    if (password.length < 8) {
      return res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid admin email.' });
    }

    // Atomic insert — only succeeds if key does not already exist
    const inserted = await db
      .insert(settings)
      .values({ key: 'auth_admin_passcode_hash', value: hashPassword(password), updatedAt: new Date() })
      .onConflictDoNothing({ target: settings.key })
      .returning();

    if (inserted.length === 0) {
      return res.status(409).json({ error: 'Admin access was just claimed. Please sign in.' });
    }

    await setSettingValue('auth_admin_email', email);
    const adminUser = await syncFirebaseUser(`admin_${email}`, email, 'Store Administrator', 'super_admin');
    await setSettingValue(`auth_pw:${adminUser.uid}`, inserted[0].value);
    const token = issueSessionToken(adminUser);
    return res.status(201).json({ user: adminUser, token });
  } catch (error) {
    console.error('Admin claim error:', error);
    return res.status(500).json({ error: 'Could not initialize admin account.' });
  }
});

app.post('/api/auth/admin/login', authRateLimit, async (req: Request, res: Response) => {
  try {
    const passcode = String(req.body?.password ?? '');
    if (!passcode) {
      return res.status(400).json({ error: 'Admin password is required.' });
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    let verified = false;
    if (envPasscode) {
      verified = constantTimeStringEqual(passcode, envPasscode);
    } else {
      const storedHash = await getSettingValue('auth_admin_passcode_hash');
      if (!storedHash) {
        return res.status(400).json({ error: 'Admin account has not been set up yet.' });
      }
      verified = verifyPassword(passcode, storedHash);
    }

    if (!verified) {
      return res.status(401).json({ error: 'Invalid admin password.' });
    }

    const adminEmail = (await getSettingValue('auth_admin_email')) || 'services.mum@gmail.com';
    const adminUser = await syncFirebaseUser(
      `admin_${adminEmail}`,
      adminEmail,
      'Store Administrator',
      'super_admin'
    );
    const token = issueSessionToken(adminUser);
    return res.json({ user: adminUser, token });
  } catch (error) {
    console.error('Admin login error:', error);
    return res.status(500).json({ error: 'Admin sign in failed.' });
  }
});

// ============================================================================
// PUBLIC STOREFRONT API
// ============================================================================

app.get('/api/bootstrap', async (_req: Request, res: Response) => {
  try {
    const data = await getStorefrontBootstrap();
    // Never expose internal auth_* keys to the browser
    const publicSettings: Record<string, string> = {};
    for (const [k, v] of Object.entries(data.settings)) {
      if (!k.startsWith('auth_')) {
        publicSettings[k] = v;
      }
    }
    if (!publicSettings.store_phone || publicSettings.store_phone === '+91 22 4890 3210') {
      publicSettings.store_phone = '+91 9819046555';
    }
    if (process.env.WHATSAPP_NUMBER) {
      publicSettings.whatsapp_number = process.env.WHATSAPP_NUMBER;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ...data, settings: publicSettings });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Failed to load storefront data.' });
  }
});

app.get('/api/products', async (req: Request, res: Response) => {
  try {
    const items = await listProductsWithDetails({
      category: typeof req.query.category === 'string' ? req.query.category : undefined,
      collection: typeof req.query.collection === 'string' ? req.query.collection : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      sort: typeof req.query.sort === 'string' ? req.query.sort : undefined,
    });
    res.json({ products: items });
  } catch (error) {
    console.error('List products error:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

app.get('/api/products/:slug', async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const product = await getProductBySlug(slug);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ product });
  } catch (error) {
    console.error('Product detail error:', error);
    return res.status(500).json({ error: 'Failed to load product.' });
  }
});

app.get('/api/reviews/featured', async (_req: Request, res: Response) => {
  try {
    const items = await getFeaturedReviews(6);
    res.json({ reviews: items });
  } catch (error) {
    console.error('Featured reviews error:', error);
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

app.post('/api/products/:id/reviews', writeRateLimit, optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const authorName = String(req.body?.authorName || req.user?.name || '').trim();
    const authorCity = String(req.body?.authorCity || 'Mumbai').trim();
    const rating = Math.round(Number(req.body?.rating));
    const title = String(req.body?.title || '').trim();
    const comment = String(req.body?.comment || '').trim();

    if (!authorName || authorName.length < 2) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    }
    if (!comment || comment.length < 10) {
      return res.status(400).json({ error: 'Please write at least 10 characters in your review.' });
    }

    const [created] = await db
      .insert(reviews)
      .values({
        productId,
        userId: req.user?.id ?? null,
        authorName: authorName.slice(0, 100),
        authorCity: authorCity.slice(0, 80),
        rating,
        title: title.slice(0, 150),
        comment: comment.slice(0, 1200),
        isVerifiedPurchase: Boolean(req.user),
        isApproved: true,
      })
      .returning();

    // Update product rating aggregate
    const approved = await db
      .select({ rating: reviews.rating })
      .from(reviews)
      .where(and(eq(reviews.productId, productId), eq(reviews.isApproved, true)));
    if (approved.length > 0) {
      const avg = approved.reduce((s, r) => s + r.rating, 0) / approved.length;
      await db
        .update(products)
        .set({ ratingAvg: avg.toFixed(2), reviewCount: approved.length })
        .where(eq(products.id, productId));
    }

    return res.status(201).json({ review: created });
  } catch (error) {
    console.error('Create review error:', error);
    return res.status(500).json({ error: 'Could not submit review.' });
  }
});

app.get('/api/pincode/:code', (req: Request, res: Response) => {
  const code = String(req.params.code || '').trim();
  if (!/^[1-9][0-9]{5}$/.test(code)) {
    return res.status(400).json({ serviceable: false, error: 'Please enter a valid 6-digit Indian pincode.' });
  }

  const first = code[0];
  let region = 'Pan-India';
  let eta = '4–6 business days';
  let codAvailable = true;

  if (code.startsWith('40') || code.startsWith('41') || code.startsWith('42') || code.startsWith('43') || code.startsWith('44')) {
    region = 'Maharashtra & Goa';
    eta = code.startsWith('416') ? '1–2 business days (Express from Kolhapur)' : '2–3 business days';
  } else if (['1', '5', '6', '3'].includes(first)) {
    region = 'Metro & Major Cities';
    eta = '3–4 business days';
  } else if (code.startsWith('79')) {
    region = 'North-East India';
    eta = '6–8 business days';
    codAvailable = false;
  }

  return res.json({
    serviceable: true,
    pincode: code,
    region,
    eta,
    codAvailable,
    freeShippingAbove: 499,
  });
});

app.post('/api/coupons/validate', async (req: Request, res: Response) => {
  try {
    const code = String(req.body?.code || '').toUpperCase().trim();
    const subtotal = Number(req.body?.subtotal || 0);
    if (!code) {
      return res.status(400).json({ error: 'Please enter a coupon code.' });
    }

    const rows = await db
      .select()
      .from(coupons)
      .where(and(eq(coupons.code, code), eq(coupons.isActive, true)))
      .limit(1);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Invalid or inactive coupon code.' });
    }
    const c = rows[0];
    if (c.expiresAt && new Date(c.expiresAt) < new Date()) {
      return res.status(400).json({ error: 'This coupon has expired.' });
    }
    if (c.usedCount >= c.usageLimit) {
      return res.status(400).json({ error: 'Coupon usage limit reached.' });
    }
    const minOrder = Number(c.minOrderAmount);
    if (subtotal < minOrder) {
      return res.status(400).json({ error: `Minimum order of ₹${minOrder.toFixed(0)} required for ${c.code}.` });
    }

    const rawDiscount =
      c.discountType === 'percent' ? (subtotal * Number(c.discountValue)) / 100 : Number(c.discountValue);
    const discountAmount = Math.min(rawDiscount, Number(c.maxDiscount), subtotal);

    return res.json({
      valid: true,
      code: c.code,
      description: c.description,
      discountAmount: Number(discountAmount.toFixed(2)),
    });
  } catch (error) {
    console.error('Validate coupon error:', error);
    return res.status(500).json({ error: 'Could not validate coupon.' });
  }
});

// Razorpay order creation (uses real credentials from process.env when provided)
app.post('/api/payments/razorpay/create-order', writeRateLimit, async (req: Request, res: Response) => {
  const amount = Number(req.body?.amount || 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid payment amount.' });
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  const receipt = `rcpt_${Date.now()}`;

  if (keyId && keySecret) {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const r = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(amount * 100),
          currency: 'INR',
          receipt,
        }),
      });
      if (!r.ok) {
        return res.status(502).json({ error: 'Razorpay order creation failed.' });
      }
      const orderData = (await r.json()) as { id: string; amount: number; currency: string };
      return res.json({
        mode: 'live',
        keyId,
        gatewayOrderId: orderData.id,
        amount: orderData.amount,
        currency: orderData.currency,
      });
    } catch (error) {
      console.error('Razorpay API error:', error);
      return res.status(502).json({ error: 'Could not reach Razorpay gateway.' });
    }
  }

  return res.json({
    mode: 'sandbox',
    gatewayOrderId: `order_sbx_${crypto.randomBytes(6).toString('hex')}`,
    amount: Math.round(amount * 100),
    currency: 'INR',
  });
});

app.post('/api/orders', writeRateLimit, optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const shipping = req.body?.shippingAddress ?? {};
    const customerEmail = String(req.body?.customerEmail || req.user?.email || '').trim().toLowerCase();
    const couponCode = String(req.body?.couponCode || '').trim().toUpperCase();
    const paymentMethod = String(req.body?.paymentMethod || 'COD').toUpperCase();
    const upiRef = String(req.body?.upiRef || '').trim();
    const gatewayOrderId = String(req.body?.gatewayOrderId || '').trim();
    const gatewayPaymentId = String(req.body?.gatewayPaymentId || '').trim();
    const gatewaySignature = String(req.body?.gatewaySignature || '').trim();

    if (items.length === 0) {
      return res.status(400).json({ error: 'Your shopping bag is empty.' });
    }
    if (!['COD', 'RAZORPAY', 'UPI'].includes(paymentMethod)) {
      return res.status(400).json({ error: 'Unsupported payment method.' });
    }

    const fullName = String(shipping.fullName || '').trim();
    const phone = String(shipping.phone || '').replace(/\s+/g, '').trim();
    const line1 = String(shipping.line1 || '').trim();
    const line2 = String(shipping.line2 || '').trim();
    const city = String(shipping.city || '').trim();
    const state = String(shipping.state || '').trim();
    const pincode = String(shipping.pincode || '').trim();

    if (!fullName || !line1 || !city || !state) {
      return res.status(400).json({ error: 'Please complete all required shipping address fields.' });
    }
    if (!/^[6-9][0-9]{9}$/.test(phone.replace(/^\+91/, ''))) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    }
    if (!/^[1-9][0-9]{5}$/.test(pincode)) {
      return res.status(400).json({ error: 'Please enter a valid 6-digit Indian pincode.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email for your GST invoice.' });
    }

    // Verify Razorpay signature on server when live secret is configured
    let paymentStatus: 'PENDING' | 'PAID' = 'PENDING';
    if (paymentMethod === 'RAZORPAY') {
      const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
      if (keySecret) {
        const expected = crypto
          .createHmac('sha256', keySecret)
          .update(`${gatewayOrderId}|${gatewayPaymentId}`)
          .digest('hex');
        if (!gatewaySignature || !constantTimeStringEqual(expected, gatewaySignature)) {
          return res.status(400).json({ error: 'Payment signature verification failed.' });
        }
        paymentStatus = 'PAID';
      } else {
        // Preview sandbox verification
        paymentStatus = gatewayPaymentId ? 'PAID' : 'PENDING';
      }
    } else if (paymentMethod === 'UPI') {
      if (!upiRef || upiRef.length < 6) {
        return res.status(400).json({ error: 'Please provide your UPI transaction reference / UTR ID.' });
      }
      paymentStatus = 'PAID';
    }

    // Fetch authoritative variation prices & stock from PostgreSQL
    const variationIds = items
      .map((i: { variationId?: unknown }) => Number(i.variationId))
      .filter((id: number) => Number.isInteger(id) && id > 0);
    if (variationIds.length !== items.length) {
      return res.status(400).json({ error: 'Invalid cart item selection.' });
    }

    const dbVars = await db
      .select({
        id: productVariations.id,
        productId: productVariations.productId,
        weightLabel: productVariations.weightLabel,
        sku: productVariations.sku,
        mrp: productVariations.mrp,
        sellingPrice: productVariations.sellingPrice,
        stockQuantity: productVariations.stockQuantity,
        productName: products.nameEn,
        gstRate: products.gstRate,
      })
      .from(productVariations)
      .innerJoin(products, eq(productVariations.productId, products.id))
      .where(inArray(productVariations.id, variationIds));

    const varMap = new Map(dbVars.map((v) => [v.id, v]));
    let subtotal = 0;
    const normalizedLines: Array<{
      productId: number;
      variationId: number;
      productName: string;
      weightLabel: string;
      sku: string;
      unitPrice: number;
      mrp: number;
      quantity: number;
      gstRate: number;
      lineTotal: number;
    }> = [];

    for (const raw of items) {
      const vid = Number(raw.variationId);
      const qty = Math.max(1, Math.min(50, Math.round(Number(raw.quantity || 1))));
      const v = varMap.get(vid);
      if (!v) {
        return res.status(400).json({ error: 'One or more products are no longer available.' });
      }
      if (v.stockQuantity < qty) {
        return res.status(400).json({
          error: `Only ${v.stockQuantity} pack(s) of ${v.productName} (${v.weightLabel}) left in stock.`,
        });
      }
      const unitPrice = Number(v.sellingPrice);
      const lineTotal = Number((unitPrice * qty).toFixed(2));
      subtotal += lineTotal;
      normalizedLines.push({
        productId: v.productId,
        variationId: v.id,
        productName: v.productName,
        weightLabel: v.weightLabel,
        sku: v.sku,
        unitPrice,
        mrp: Number(v.mrp),
        quantity: qty,
        gstRate: Number(v.gstRate),
        lineTotal,
      });
    }

    // Store settings for shipping & GST
    const sets = await getAllSettingsMap();
    const freeThreshold = Number(sets.free_shipping_threshold || 499);
    const flatShipping = Number(sets.flat_shipping_charge || 49);
    const defaultGstRate = Number(sets.default_gst_rate || 5);

    // Server-side coupon discount verification
    let discountAmount = 0;
    let appliedCoupon = '';
    if (couponCode) {
      const cRows = await db
        .select()
        .from(coupons)
        .where(and(eq(coupons.code, couponCode), eq(coupons.isActive, true)))
        .limit(1);
      if (cRows.length > 0) {
        const c = cRows[0];
        const validExpiry = !c.expiresAt || new Date(c.expiresAt) >= new Date();
        if (validExpiry && c.usedCount < c.usageLimit && subtotal >= Number(c.minOrderAmount)) {
          const rawDisc =
            c.discountType === 'percent' ? (subtotal * Number(c.discountValue)) / 100 : Number(c.discountValue);
          discountAmount = Number(Math.min(rawDisc, Number(c.maxDiscount), subtotal).toFixed(2));
          appliedCoupon = c.code;
        }
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const deliveryCharge = discountedSubtotal >= freeThreshold ? 0 : flatShipping;
    // Prices are GST-inclusive (back-calculated itemized tax component for GST invoice)
    const gstAmount = Number(((discountedSubtotal * defaultGstRate) / (100 + defaultGstRate)).toFixed(2));
    const totalAmount = Number((discountedSubtotal + deliveryCharge).toFixed(2));
    const orderNumber = `SWD-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;

    const addressPayload = JSON.stringify({ fullName, phone, line1, line2, city, state, pincode });

    const [createdOrder] = await db
      .insert(orders)
      .values({
        orderNumber,
        userId: req.user?.id ?? null,
        customerName: fullName,
        customerEmail,
        customerPhone: phone,
        shippingAddress: addressPayload,
        pincode,
        subtotal: subtotal.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        couponCode: appliedCoupon,
        gstAmount: gstAmount.toFixed(2),
        deliveryCharge: deliveryCharge.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        paymentMethod,
        paymentStatus,
        orderStatus: paymentStatus === 'PAID' ? 'CONFIRMED' : 'PLACED',
        trackingNote:
          paymentStatus === 'PAID'
            ? 'Payment verified. Queued for fresh weekly stone-mill packing.'
            : 'Order placed (Cash on Delivery). Queued for dispatch confirmation.',
      })
      .returning();

    await db.insert(orderItems).values(
      normalizedLines.map((l) => ({
        orderId: createdOrder.id,
        productId: l.productId,
        variationId: l.variationId,
        productName: l.productName,
        weightLabel: l.weightLabel,
        sku: l.sku,
        unitPrice: l.unitPrice.toFixed(2),
        mrp: l.mrp.toFixed(2),
        quantity: l.quantity,
        gstRate: l.gstRate.toFixed(2),
        lineTotal: l.lineTotal.toFixed(2),
      }))
    );

    // Decrement stock & log inventory audit
    for (const l of normalizedLines) {
      await db
        .update(productVariations)
        .set({ stockQuantity: sql`GREATEST(0, ${productVariations.stockQuantity} - ${l.quantity})` })
        .where(eq(productVariations.id, l.variationId));
      await db.insert(inventoryLogs).values({
        variationId: l.variationId,
        delta: -l.quantity,
        reason: 'ORDER',
        referenceId: orderNumber,
      });
    }

    if (appliedCoupon) {
      await db
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.code, appliedCoupon));
    }

    await db.insert(payments).values({
      orderId: createdOrder.id,
      method: paymentMethod,
      gatewayOrderId: gatewayOrderId || `ord_${orderNumber}`,
      gatewayPaymentId: gatewayPaymentId || (paymentMethod === 'RAZORPAY' ? `pay_${orderNumber}` : ''),
      upiRef,
      amount: totalAmount.toFixed(2),
      currency: 'INR',
      status: paymentStatus === 'PAID' ? 'VERIFIED' : 'PENDING',
      verifiedAt: paymentStatus === 'PAID' ? new Date() : null,
    });

    // Save shipping address for signed-in users if requested
    if (req.user && req.body?.saveAddress) {
      await db.insert(addresses).values({
        userId: req.user.id,
        fullName,
        phone,
        line1,
        line2,
        city,
        state,
        pincode,
        isDefault: true,
      });
    }

    return res.status(201).json({
      order: {
        ...createdOrder,
        subtotal: Number(createdOrder.subtotal),
        discountAmount: Number(createdOrder.discountAmount),
        gstAmount: Number(createdOrder.gstAmount),
        deliveryCharge: Number(createdOrder.deliveryCharge),
        totalAmount: Number(createdOrder.totalAmount),
        items: normalizedLines,
      },
    });
  } catch (error) {
    console.error('Create order error:', error);
    return res.status(500).json({ error: 'Unable to place order right now. Please try again.' });
  }
});

app.get('/api/orders/track/:orderNumber', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const rows = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber)).limit(1);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Order not found. Please verify your order number.' });
    }
    const o = rows[0];
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, o.id));
    return res.json({
      order: {
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        customerEmail: o.customerEmail,
        customerPhone: o.customerPhone,
        shippingAddress: o.shippingAddress,
        pincode: o.pincode,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        couponCode: o.couponCode,
        gstAmount: Number(o.gstAmount),
        deliveryCharge: Number(o.deliveryCharge),
        totalAmount: Number(o.totalAmount),
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        orderStatus: o.orderStatus,
        trackingNote: o.trackingNote,
        createdAt: o.createdAt,
        items: items.map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          mrp: Number(i.mrp),
          gstRate: Number(i.gstRate),
          lineTotal: Number(i.lineTotal),
        })),
      },
    });
  } catch (error) {
    console.error('Track order error:', error);
    return res.status(500).json({ error: 'Failed to look up order.' });
  }
});

app.post('/api/contact', writeRateLimit, async (req: Request, res: Response) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    const phone = String(req.body?.phone || '').trim();
    const subject = String(req.body?.subject || 'General Enquiry').trim();
    const message = String(req.body?.message || '').trim();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 8) {
      return res.status(400).json({ error: 'Please fill in your name, valid email, and message.' });
    }

    await db.insert(contactMessages).values({
      name: name.slice(0, 120),
      email: email.slice(0, 180),
      phone: phone.slice(0, 24),
      subject: subject.slice(0, 180),
      message: message.slice(0, 2000),
    });
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Contact form error:', error);
    return res.status(500).json({ error: 'Could not send message.' });
  }
});

app.post('/api/newsletter', writeRateLimit, async (req: Request, res: Response) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const language = req.body?.language === 'mr' ? 'mr' : 'en';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    await db
      .insert(newsletterSubscribers)
      .values({ email, language })
      .onConflictDoNothing({ target: newsletterSubscribers.email });
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Newsletter error:', error);
    return res.status(500).json({ error: 'Subscription failed.' });
  }
});

// ============================================================================
// AUTHENTICATED CUSTOMER ROUTES
// ============================================================================

app.get('/api/me/orders', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, req.user!.email))
      .orderBy(desc(orders.createdAt));

    const orderIds = userOrders.map((o) => o.id);
    const items =
      orderIds.length > 0
        ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds))
        : [];
    const itemMap = new Map<number, typeof items>();
    for (const it of items) {
      const list = itemMap.get(it.orderId) ?? [];
      list.push(it);
      itemMap.set(it.orderId, list);
    }

    res.json({
      orders: userOrders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        gstAmount: Number(o.gstAmount),
        deliveryCharge: Number(o.deliveryCharge),
        totalAmount: Number(o.totalAmount),
        items: (itemMap.get(o.id) ?? []).map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          mrp: Number(i.mrp),
          gstRate: Number(i.gstRate),
          lineTotal: Number(i.lineTotal),
        })),
      })),
    });
  } catch (error) {
    console.error('My orders error:', error);
    res.status(500).json({ error: 'Failed to load your orders.' });
  }
});

app.get('/api/me/wishlist', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({ productId: wishlists.productId })
      .from(wishlists)
      .where(eq(wishlists.userId, req.user!.id));
    res.json({ productIds: rows.map((r) => r.productId) });
  } catch (error) {
    console.error('Wishlist error:', error);
    res.status(500).json({ error: 'Failed to load wishlist.' });
  }
});

app.post('/api/me/wishlist/toggle', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const productId = Number(req.body?.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }
    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, req.user!.id), eq(wishlists.productId, productId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(wishlists).where(eq(wishlists.id, existing[0].id));
      return res.json({ wishlisted: false });
    }
    await db.insert(wishlists).values({ userId: req.user!.id, productId });
    return res.json({ wishlisted: true });
  } catch (error) {
    console.error('Wishlist toggle error:', error);
    return res.status(500).json({ error: 'Could not update wishlist.' });
  }
});

app.get('/api/me/addresses', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, req.user!.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
    res.json({ addresses: rows });
  } catch (error) {
    console.error('Addresses error:', error);
    res.status(500).json({ error: 'Failed to load addresses.' });
  }
});

// ============================================================================
// ADMIN DASHBOARD API (Protected by requireAdmin)
// ============================================================================

app.get('/api/admin/analytics', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const data = await getAdminAnalytics();
    res.json(data);
  } catch (error) {
    console.error('Admin analytics error:', error);
    res.status(500).json({ error: 'Failed to load analytics.' });
  }
});

app.get('/api/admin/products', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const items = await listProductsWithDetails({ includeInactive: true });
    res.json({ products: items });
  } catch (error) {
    console.error('Admin products error:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

app.post('/api/admin/products', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const nameEn = String(req.body?.nameEn || '').trim();
    const nameMr = String(req.body?.nameMr || nameEn).trim();
    const categoryId = Number(req.body?.categoryId);
    const sku = String(req.body?.sku || `SWD-${crypto.randomInt(1000, 9999)}`).toUpperCase().trim();
    const basePrice100g = Math.max(10, Number(req.body?.basePrice || 150));
    const stock = Math.max(0, Math.round(Number(req.body?.stockQuantity ?? 40)));
    const imageUrl = String(
      req.body?.imageUrl || '/src/assets/images/spice_garam_masala_1796576310552.jpg'
    ).trim();

    if (!nameEn || !Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({ error: 'Product name and category are required.' });
    }
    if (!imageUrl.startsWith('/') && !imageUrl.startsWith('https://')) {
      return res.status(400).json({ error: 'Image URL must be a relative path or HTTPS URL.' });
    }

    const slug = `${slugify(nameEn)}-${crypto.randomInt(10, 99)}`;
    const [created] = await db
      .insert(products)
      .values({
        categoryId,
        slug,
        sku,
        brand: String(req.body?.brand || 'Swadista').trim(),
        nameEn,
        nameMr,
        descriptionEn: String(req.body?.descriptionEn || 'Small-batch stone-ground Indian spice.').trim(),
        descriptionMr: String(req.body?.descriptionMr || 'दगडी गिरणीवर दळलेला शुद्ध भारतीय मसाला.').trim(),
        ingredientsEn: String(req.body?.ingredientsEn || '100% Pure Whole Spices.').trim(),
        ingredientsMr: String(req.body?.ingredientsMr || '१००% शुद्ध मसाले.').trim(),
        origin: String(req.body?.origin || 'India').trim(),
        heatLevel: String(req.body?.heatLevel || 'Medium').trim(),
        shelfLife: String(req.body?.shelfLife || '12 Months').trim(),
        isBestSeller: Boolean(req.body?.isBestSeller),
        isPopular: Boolean(req.body?.isPopular),
        isNewArrival: req.body?.isNewArrival !== false,
        isFeatured: Boolean(req.body?.isFeatured),
        isSpecialOffer: Boolean(req.body?.isSpecialOffer),
        gstRate: Number(req.body?.gstRate ?? 5).toFixed(2),
        seoTitle: String(req.body?.seoTitle || `${nameEn} | Swadista Masala Co.`).trim(),
        seoDescription: String(req.body?.seoDescription || '').trim(),
      })
      .returning();

    await db.insert(productImages).values({
      productId: created.id,
      imageUrl,
      altText: nameEn,
      sortOrder: 0,
      isPrimary: true,
    });

    const weights = [
      { label: '50g', grams: 50, mult: 0.56, disc: 10 },
      { label: '100g', grams: 100, mult: 1.0, disc: 12 },
      { label: '200g', grams: 200, mult: 1.88, disc: 15 },
      { label: '500g', grams: 500, mult: 4.4, disc: 18 },
      { label: '1kg', grams: 1000, mult: 8.2, disc: 20 },
    ];
    await db.insert(productVariations).values(
      weights.map((w) => {
        const sp = Math.round(basePrice100g * w.mult);
        const mrp = Math.round(sp / (1 - w.disc / 100));
        return {
          productId: created.id,
          weightLabel: w.label,
          weightGrams: w.grams,
          sku: `${sku}-${w.label.toUpperCase()}`,
          mrp: mrp.toFixed(2),
          sellingPrice: sp.toFixed(2),
          discountPercent: w.disc,
          stockQuantity: stock,
          lowStockThreshold: 12,
          isAvailable: stock > 0,
        };
      })
    );

    return res.status(201).json({ id: created.id, slug: created.slug });
  } catch (error) {
    console.error('Admin create product error:', error);
    return res.status(500).json({ error: 'Could not create product. Ensure SKU is unique.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });

    const updates: Record<string, unknown> = { updatedAt: new Date() };
    const fields = [
      'nameEn',
      'nameMr',
      'descriptionEn',
      'descriptionMr',
      'ingredientsEn',
      'ingredientsMr',
      'origin',
      'heatLevel',
      'shelfLife',
      'brand',
      'seoTitle',
      'seoDescription',
    ] as const;
    for (const f of fields) {
      if (typeof req.body?.[f] === 'string') updates[f] = req.body[f].trim();
    }
    const bools = [
      'isActive',
      'isBestSeller',
      'isPopular',
      'isNewArrival',
      'isFeatured',
      'isSpecialOffer',
    ] as const;
    for (const b of bools) {
      if (typeof req.body?.[b] === 'boolean') updates[b] = req.body[b];
    }
    if (req.body?.categoryId) updates.categoryId = Number(req.body.categoryId);
    if (req.body?.gstRate !== undefined) updates.gstRate = Number(req.body.gstRate).toFixed(2);

    await db.update(products).set(updates).where(eq(products.id, id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Admin update product error:', error);
    return res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid ID.' });
    await db.delete(products).where(eq(products.id, id));
    return res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete product error:', error);
    return res.status(500).json({ error: 'Could not delete product.' });
  }
});

app.patch('/api/admin/variations/:id/stock', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const stockQuantity = Math.max(0, Math.round(Number(req.body?.stockQuantity)));
    const sellingPrice =
      req.body?.sellingPrice !== undefined ? Number(req.body.sellingPrice) : undefined;
    if (!Number.isInteger(id) || !Number.isFinite(stockQuantity)) {
      return res.status(400).json({ error: 'Invalid stock value.' });
    }

    const existing = await db
      .select()
      .from(productVariations)
      .where(eq(productVariations.id, id))
      .limit(1);
    if (existing.length === 0) return res.status(404).json({ error: 'Variation not found.' });

    const delta = stockQuantity - existing[0].stockQuantity;
    const patch: Record<string, unknown> = {
      stockQuantity,
      isAvailable: stockQuantity > 0,
    };
    if (sellingPrice !== undefined && Number.isFinite(sellingPrice) && sellingPrice > 0) {
      patch.sellingPrice = sellingPrice.toFixed(2);
    }
    await db.update(productVariations).set(patch).where(eq(productVariations.id, id));
    if (delta !== 0) {
      await db.insert(inventoryLogs).values({
        variationId: id,
        delta,
        reason: delta > 0 ? 'RESTOCK' : 'ADJUSTMENT',
        referenceId: req.user?.email || 'admin',
      });
    }
    return res.json({ ok: true, stockQuantity });
  } catch (error) {
    console.error('Stock update error:', error);
    return res.status(500).json({ error: 'Failed to update stock.' });
  }
});

app.get('/api/admin/categories', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(categories).orderBy(categories.displayOrder, categories.id);
    res.json({ categories: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

app.post('/api/admin/categories', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const nameEn = String(req.body?.nameEn || '').trim();
    const nameMr = String(req.body?.nameMr || nameEn).trim();
    if (!nameEn) return res.status(400).json({ error: 'Category name is required.' });
    const slug = slugify(nameEn);
    const [created] = await db
      .insert(categories)
      .values({
        slug,
        nameEn,
        nameMr,
        descriptionEn: String(req.body?.descriptionEn || '').trim(),
        descriptionMr: String(req.body?.descriptionMr || '').trim(),
        imageUrl: String(
          req.body?.imageUrl || '/src/assets/images/spice_whole_collection_1796576313361.jpg'
        ).trim(),
        accentColor: String(req.body?.accentColor || '#9B1C1C').trim(),
        displayOrder: Number(req.body?.displayOrder || 20),
      })
      .returning();
    return res.status(201).json({ category: created });
  } catch {
    return res.status(400).json({ error: 'Category already exists or invalid input.' });
  }
});

app.delete('/api/admin/categories/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await db.delete(categories).where(eq(categories.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(400).json({ error: 'Cannot delete a category that still contains products.' });
  }
});

app.get('/api/admin/orders', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const ids = allOrders.map((o) => o.id);
    const allItems =
      ids.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, ids)) : [];
    const map = new Map<number, typeof allItems>();
    for (const it of allItems) {
      const list = map.get(it.orderId) ?? [];
      list.push(it);
      map.set(it.orderId, list);
    }
    res.json({
      orders: allOrders.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        discountAmount: Number(o.discountAmount),
        gstAmount: Number(o.gstAmount),
        deliveryCharge: Number(o.deliveryCharge),
        totalAmount: Number(o.totalAmount),
        items: (map.get(o.id) ?? []).map((i) => ({
          ...i,
          unitPrice: Number(i.unitPrice),
          mrp: Number(i.mrp),
          gstRate: Number(i.gstRate),
          lineTotal: Number(i.lineTotal),
        })),
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

app.patch('/api/admin/orders/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const orderStatus = String(req.body?.orderStatus || '').toUpperCase();
    const paymentStatus = String(req.body?.paymentStatus || '').toUpperCase();
    const trackingNote = req.body?.trackingNote !== undefined ? String(req.body.trackingNote).trim() : undefined;

    const patch: Record<string, unknown> = { updatedAt: new Date() };
    if (['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(orderStatus)) {
      patch.orderStatus = orderStatus;
    }
    if (['PENDING', 'PAID', 'FAILED', 'REFUNDED'].includes(paymentStatus)) {
      patch.paymentStatus = paymentStatus;
    }
    if (trackingNote !== undefined) patch.trackingNote = trackingNote.slice(0, 300);

    await db.update(orders).set(patch).where(eq(orders.id, id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to update order.' });
  }
});

app.get('/api/admin/customers', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    res.json({ users: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const role = String(req.body?.role || '');
    if (!['customer', 'manager', 'admin', 'super_admin'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    await db.update(users).set({ role, updatedAt: new Date() }).where(eq(users.id, id));
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to update role.' });
  }
});

app.get('/api/admin/coupons', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
    res.json({
      coupons: rows.map((c) => ({
        ...c,
        discountValue: Number(c.discountValue),
        minOrderAmount: Number(c.minOrderAmount),
        maxDiscount: Number(c.maxDiscount),
      })),
    });
  } catch {
    res.status(500).json({ error: 'Failed to load coupons.' });
  }
});

app.post('/api/admin/coupons', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const code = String(req.body?.code || '').toUpperCase().trim();
    const discountType = req.body?.discountType === 'flat' ? 'flat' : 'percent';
    const discountValue = Number(req.body?.discountValue || 10);
    if (!code || discountValue <= 0) {
      return res.status(400).json({ error: 'Valid coupon code and discount value required.' });
    }
    const [created] = await db
      .insert(coupons)
      .values({
        code,
        description: String(req.body?.description || '').trim(),
        discountType,
        discountValue: discountValue.toFixed(2),
        minOrderAmount: Number(req.body?.minOrderAmount || 0).toFixed(2),
        maxDiscount: Number(req.body?.maxDiscount || 500).toFixed(2),
        usageLimit: Number(req.body?.usageLimit || 500),
      })
      .returning();
    return res.status(201).json({ coupon: created });
  } catch {
    return res.status(400).json({ error: 'Coupon code already exists.' });
  }
});

app.patch('/api/admin/coupons/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await db
      .update(coupons)
      .set({ isActive: Boolean(req.body?.isActive) })
      .where(eq(coupons.id, id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to update coupon.' });
  }
});

app.delete('/api/admin/coupons/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await db.delete(coupons).where(eq(coupons.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete coupon.' });
  }
});

app.get('/api/admin/reviews', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        id: reviews.id,
        productId: reviews.productId,
        productNameEn: products.nameEn,
        authorName: reviews.authorName,
        authorCity: reviews.authorCity,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        isVerifiedPurchase: reviews.isVerifiedPurchase,
        isApproved: reviews.isApproved,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .orderBy(desc(reviews.createdAt));
    res.json({ reviews: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

app.patch('/api/admin/reviews/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await db
      .update(reviews)
      .set({ isApproved: Boolean(req.body?.isApproved) })
      .where(eq(reviews.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to update review.' });
  }
});

app.delete('/api/admin/reviews/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    await db.delete(reviews).where(eq(reviews.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

app.get('/api/admin/banners', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(banners).orderBy(banners.sortOrder, banners.id);
    res.json({ banners: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load banners.' });
  }
});

app.put('/api/admin/banners/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    await db
      .update(banners)
      .set({
        titleEn: String(req.body?.titleEn || '').trim(),
        titleMr: String(req.body?.titleMr || '').trim(),
        subtitleEn: String(req.body?.subtitleEn || '').trim(),
        subtitleMr: String(req.body?.subtitleMr || '').trim(),
        isActive: req.body?.isActive !== false,
      })
      .where(eq(banners.id, id));
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to update banner.' });
  }
});

app.put('/api/admin/settings', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    const payload = req.body?.settings;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Settings object required.' });
    }
    for (const [k, v] of Object.entries(payload)) {
      if (k.startsWith('auth_')) continue; // Never allow overwriting auth hashes via general settings
      await setSettingValue(k.slice(0, 100), String(v ?? '').slice(0, 1000));
    }
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: 'Failed to save settings.' });
  }
});

app.get('/api/admin/messages', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(100);
    res.json({ messages: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load messages.' });
  }
});

app.get('/api/admin/export/orders.csv', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const header = [
      'Order Number',
      'Date',
      'Customer',
      'Email',
      'Phone',
      'Pincode',
      'Subtotal (INR)',
      'Discount (INR)',
      'Coupon',
      'GST (INR)',
      'Delivery (INR)',
      'Total (INR)',
      'Payment Method',
      'Payment Status',
      'Order Status',
    ];
    const lines = [
      header.map(csvCell).join(','),
      ...rows.map((o) =>
        [
          o.orderNumber,
          new Date(o.createdAt).toISOString().slice(0, 10),
          o.customerName,
          o.customerEmail,
          o.customerPhone,
          o.pincode,
          o.subtotal,
          o.discountAmount,
          o.couponCode,
          o.gstAmount,
          o.deliveryCharge,
          o.totalAmount,
          o.paymentMethod,
          o.paymentStatus,
          o.orderStatus,
        ]
          .map(csvCell)
          .join(',')
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="swadista-orders.csv"');
    res.send(`\uFEFF${lines.join('\r\n')}`);
  } catch {
    res.status(500).json({ error: 'CSV export failed.' });
  }
});

app.get('/api/admin/export/inventory.csv', requireAdmin, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select({
        sku: productVariations.sku,
        product: products.nameEn,
        weight: productVariations.weightLabel,
        mrp: productVariations.mrp,
        sellingPrice: productVariations.sellingPrice,
        stock: productVariations.stockQuantity,
        threshold: productVariations.lowStockThreshold,
      })
      .from(productVariations)
      .innerJoin(products, eq(productVariations.productId, products.id))
      .orderBy(products.nameEn, productVariations.weightGrams);

    const header = ['SKU', 'Product', 'Weight', 'MRP (INR)', 'Selling Price (INR)', 'Stock', 'Low Stock Threshold'];
    const lines = [
      header.map(csvCell).join(','),
      ...rows.map((r) => [r.sku, r.product, r.weight, r.mrp, r.sellingPrice, r.stock, r.threshold].map(csvCell).join(',')),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="swadista-inventory.csv"');
    res.send(`\uFEFF${lines.join('\r\n')}`);
  } catch {
    res.status(500).json({ error: 'Inventory CSV export failed.' });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'swadista-masala-co' });
});

// ============================================================================
// VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVER
// ============================================================================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Swadista Masala Co. server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
