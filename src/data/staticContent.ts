import type { Language, PolicySlug } from '../types';

export const UI_COPY: Record<Language, Record<string, string>> = {
  en: {
    shop: 'Shop',
    categories: 'Categories',
    recipes: 'Recipes',
    trackOrder: 'Track Order',
    about: 'About',
    bag: 'Bag',
    signIn: 'Sign In',
    signOut: 'Sign Out',
    myOrders: 'My Orders',
    wishlist: 'Wishlist',
    adminPanel: 'Admin',
    searchPlaceholder: 'Search garam masala, turmeric, biryani blend, SKU…',
    checkPincode: 'Check',
    pincodePlaceholder: 'Enter 6-digit pincode',
    addToBag: 'Add to Bag',
    added: 'Added',
    outOfStock: 'Out of Stock',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    viewAll: 'View All Spices',
    shopByCategory: 'Shop by Category',
    signatureCollections: 'Signature Masala Collections',
    whyChooseTitle: 'Why Kitchens Trust Swadista',
    recipesTitle: 'Traditional Indian Recipes',
    reviewsTitle: 'Voices from Indian Kitchens',
    galleryTitle: 'From Our Spice Estate & Mill',
    newsletterTitle: 'Join the Harvest Letter',
    newsletterSubtitle: 'Seasonal harvest notes, heirloom recipes, and early access to fresh single-origin lots.',
    subscribe: 'Subscribe',
    bestSellers: 'Best Sellers',
    popularSpices: 'Popular Spices',
    newArrivals: 'New Arrivals',
    specialOffers: 'Special Offers',
    featured: 'Featured',
    allSpices: 'All Spices',
    ingredients: 'Ingredients',
    origin: 'Origin',
    heatLevel: 'Heat Profile',
    shelfLife: 'Shelf Life',
    gstIncluded: 'Prices inclusive of applicable GST',
    checkout: 'Proceed to Checkout',
    subtotal: 'Subtotal',
    discount: 'Discount',
    gst: 'GST (5% included)',
    delivery: 'Delivery',
    free: 'Free',
    total: 'Total Payable',
    placeOrder: 'Place Order',
    whatsappEnquiry: 'WhatsApp Enquiry',
    contactUs: 'Contact Us',
    downloadInvoice: 'Print / Save GST Invoice',
  },
  mr: {
    shop: 'खरेदी',
    categories: 'प्रकार',
    recipes: 'पाककृती',
    trackOrder: 'ऑर्डर ट्रॅक',
    about: 'आमच्याबद्दल',
    bag: 'पिशवी',
    signIn: 'लॉगिन',
    signOut: 'बाहेर पडा',
    myOrders: 'माझ्या ऑर्डर',
    wishlist: 'आवडते',
    adminPanel: 'अॅडमिन',
    searchPlaceholder: 'गरम मसाला, हळद, बिर्याणी मसाला शोधा…',
    checkPincode: 'तपासा',
    pincodePlaceholder: '६ अंकी पिनकोड टाका',
    addToBag: 'पिशवीत टाका',
    added: 'जोडले',
    outOfStock: 'स्टॉक संपला',
    inStock: 'उपलब्ध',
    lowStock: 'मर्यादित स्टॉक',
    viewAll: 'सर्व मसाले पहा',
    shopByCategory: 'प्रकारानुसार खरेदी करा',
    signatureCollections: 'खास मसाल्यांचे संग्रह',
    whyChooseTitle: 'स्वादिष्ट मसाले का निवडावेत?',
    recipesTitle: 'पारंपरिक भारतीय पाककृती',
    reviewsTitle: 'ग्राहकांचे अनुभव',
    galleryTitle: 'आमची मसाला बाग आणि गिरणी',
    newsletterTitle: 'ताज्या हंगामाची माहिती मिळवा',
    newsletterSubtitle: 'नवीन पिकाचे मसाले, पारंपरिक पाककृती आणि खास सवलती थेट ईमेलवर.',
    subscribe: 'सदस्य व्हा',
    bestSellers: 'सर्वाधिक विक्री',
    popularSpices: 'लोकप्रिय मसाले',
    newArrivals: 'नवीन उत्पादने',
    specialOffers: 'खास ऑफर्स',
    featured: 'निवडक',
    allSpices: 'सर्व मसाले',
    ingredients: 'घटक',
    origin: 'मूळ ठिकाण',
    heatLevel: 'तिखटपणा',
    shelfLife: 'टिकाऊ कालावधी',
    gstIncluded: 'किमतींमध्ये लागू जीएसटी समाविष्ट',
    checkout: 'चेकआउट करा',
    subtotal: 'एकूण रक्कम',
    discount: 'सवलत',
    gst: 'जीएसटी (५% समाविष्ट)',
    delivery: 'डिलिव्हरी शुल्क',
    free: 'मोफत',
    total: 'देय रक्कम',
    placeOrder: 'ऑर्डर निश्चित करा',
    whatsappEnquiry: 'व्हॉट्सअॅप चौकशी',
    contactUs: 'संपर्क साधा',
    downloadInvoice: 'जीएसटी बिल प्रिंट करा',
  },
};

export const WHY_CHOOSE_ITEMS = [
  {
    num: '01',
    titleEn: 'Single-Origin Farm Lots',
    titleMr: 'थेट शेतकरी बागांमधून खरेदी',
    descEn: 'We source Alleppey turmeric from Kerala, Kashmiri chillies from Pampore, and cumin from Unjha directly after harvest—never blended with fillers.',
    descMr: 'केरळची हळद, काश्मीरची मिरची आणि उंझाचे जिरे थेट हंगामानंतर शेतकऱ्यांकडून खरेदी केले जातात.',
    metric: '18 Partner Estates',
  },
  {
    num: '02',
    titleEn: 'Cold Stone-Ground Milling',
    titleMr: 'थंड दगडी गिरणीत दळण',
    descEn: 'Slow granite grinding keeps temperatures under 40°C so volatile essential oils, deep aroma, and natural pigments stay intact inside every jar.',
    descMr: '४०°C पेक्षा कमी तापमानात दगडी गिरणीवर दळल्यामुळे नैसर्गिक तेल आणि सुगंध कायम राहतो.',
    metric: '≤ 40°C Cryo-Stone Mill',
  },
  {
    num: '03',
    titleEn: 'Zero Colours or Anti-Caking',
    titleMr: 'कृत्रिम रंग व भेसळमुक्त',
    descEn: 'Every batch is third-party lab tested for curcumin levels, pesticide residue, and aflatoxins with FSSAI compliance printed on the seal.',
    descMr: 'प्रत्येक बॅचची प्रयोगशाळेत शुद्धता तपासणी आणि FSSAI प्रमाणित पॅकिंग.',
    metric: '100% Pure · FSSAI Certified',
  },
  {
    num: '04',
    titleEn: 'Milled to Order Weekly',
    titleMr: 'दर आठवड्याला ताजी बॅच',
    descEn: 'Rather than sitting in warehouse pallets for a year, our blends are roasted and sealed in UV-blocking triple-layer pouches every Monday.',
    descMr: 'दर सोमवारी ताजे भाजून आणि हवाबंद पॅक करून थेट तुमच्या घरी पाठवले जातात.',
    metric: 'Packed Within 7 Days',
  },
];

export interface RecipeItem {
  id: string;
  slug: string;
  titleEn: string;
  titleMr: string;
  region: string;
  prepTime: string;
  serves: string;
  spiceUsedSlug: string;
  spiceUsedName: string;
  imageUrl: string;
  summaryEn: string;
  summaryMr: string;
  stepsEn: string[];
  ingredientsEn: string[];
}

export const RECIPES: RecipeItem[] = [
  {
    id: 'r1',
    slug: 'kolhapuri-tambda-rassa',
    titleEn: 'Kolhapuri Tambda Rassa',
    titleMr: 'कोल्हापुरी तांबडा रस्सा',
    region: 'Maharashtra',
    prepTime: '45 mins',
    serves: '4',
    spiceUsedSlug: 'royal-kolhapuri-mutton-masala',
    spiceUsedName: 'Royal Kolhapuri Mutton Masala',
    imageUrl: '/src/assets/images/spice_kashmiri_chilli_1796576313030.jpg',
    summaryEn: 'Fiery ruby-red heirloom curry layered with dry roasted coconut, sesame, poppy seeds, and our dark-roasted Kolhapuri Mutton Masala.',
    summaryMr: 'भाजलेले सुके खोबरे, तीळ आणि कोल्हापुरी मटण मसाल्यापासून बनवलेला झणझणीत लाल रस्सा.',
    ingredientsEn: [
      '2 tbsp Swadista Kolhapuri Mutton Masala',
      '1 tbsp Swadista Kashmiri Red Chilli Powder',
      '1/2 tsp Swadista Alleppey Turmeric Powder',
      '1/2 cup dry grated coconut, roasted golden',
      '2 tbsp white sesame seeds, 2 onions, ginger-garlic paste',
      '4 cups slow-simmered broth or stock, fresh coriander',
    ],
    stepsEn: [
      'Dry roast sliced onions, grated dry coconut, and white sesame seeds until deeply aromatic, then grind smooth with ginger and garlic.',
      'Warm cold-pressed peanut oil in a heavy brass vessel and bloom the ground paste on low flame for 8 minutes until oil separates.',
      'Stir in Swadista Kashmiri Red Chilli Powder, Alleppey Turmeric, and Kolhapuri Mutton Masala with a splash of warm stock.',
      'Pour in the remaining hot stock, season with sea salt, and simmer uncovered for 18 minutes until a crimson oil sheen rises to the top.',
      'Finish with fresh coriander leaves and serve steaming with jowar bhakri or indrayani rice.',
    ],
  },
  {
    id: 'r2',
    slug: 'shahi-hyderabadi-dum-biryani',
    titleEn: 'Shahi Subz Dum Biryani',
    titleMr: 'शाही दम बिर्याणी',
    region: 'Deccan',
    prepTime: '60 mins',
    serves: '6',
    spiceUsedSlug: 'shahi-hyderabadi-biryani-masala',
    spiceUsedName: 'Shahi Hyderabadi Biryani Masala',
    imageUrl: '/src/assets/images/spice_biryani_masala_1796576314202.jpg',
    summaryEn: 'Fragrant aged basmati rice sealed in a copper handi over spiced caramelized onions, saffron milk, mint, and stone-flower biryani blend.',
    summaryMr: 'तळलेला कांदा, केशर दूध, पुदिना आणि शाही बिर्याणी मसाल्यासह दम दिलेली सुगंधी बिर्याणी.',
    ingredientsEn: [
      '2.5 tbsp Swadista Shahi Biryani Masala',
      '2 cups aged long-grain basmati rice, soaked 30 mins',
      '1 cup thick curd, 3 thinly sliced golden-fried onions (birista)',
      'Pinch of saffron soaked in 3 tbsp warm milk',
      '1 tbsp Swadista Malabar Whole Spices (cardamom, bay leaf, cloves)',
      '3 tbsp A2 ghee, fresh mint and coriander leaves',
    ],
    stepsEn: [
      'Par-boil soaked basmati rice with whole green cardamom, cloves, and bay leaf until 70% cooked; drain immediately.',
      'Marinate seasonal vegetables or paneer in thick curd, ginger-garlic paste, half the birista, mint, and Swadista Shahi Biryani Masala for 30 minutes.',
      'Spread the spiced base inside a heavy handi, layer the steaming rice over top, and drizzle saffron milk and melted ghee.',
      'Seal the lid tightly with wheat dough and cook on low flame (dum) over a hot tawa for 22 minutes.',
      'Rest 10 minutes before breaking the seal and serve with pomegranate mint raita.',
    ],
  },
  {
    id: 'r3',
    slug: 'golden-haldi-doodh-latte',
    titleEn: 'Heirloom Golden Haldi Doodh',
    titleMr: 'पारंपरिक हळदीचे दूध',
    region: 'Pan-India',
    prepTime: '10 mins',
    serves: '2',
    spiceUsedSlug: 'alleppey-gold-turmeric-powder',
    spiceUsedName: 'Alleppey Gold Turmeric Powder',
    imageUrl: '/src/assets/images/spice_turmeric_golden_1796576311270.jpg',
    summaryEn: 'Restorative bedtime elixir pairing high-curcumin Alleppey turmeric with freshly cracked Tellicherry black pepper for optimal absorption.',
    summaryMr: 'उच्च करक्यूमिन असलेली हळद आणि काळी मिरी घालून बनवलेले आरोग्यदायी हळदीचे दूध.',
    ingredientsEn: [
      '1 tsp Swadista Alleppey Gold Turmeric Powder',
      '1/4 tsp freshly cracked Swadista Tellicherry Black Pepper',
      '1/2 tsp Swadista Assam Tea Masala',
      '2 cups whole milk or oat milk',
      '1 tbsp organic Kolhapuri jaggery, crushed almonds',
    ],
    stepsEn: [
      'Simmer milk gently in a saucepan over low heat until steaming around the edges.',
      'Whisk in Alleppey Turmeric, cracked Tellicherry Black Pepper, and a pinch of Assam Tea Masala.',
      'Continue simmering on very low flame for 5 minutes until velvety and deeply golden.',
      'Remove from heat, dissolve Kolhapuri jaggery, and strain into warm brass tumblers.',
    ],
  },
];

export const GALLERY_ITEMS = [
  {
    id: 'g1',
    imageUrl: '/src/assets/images/hero_spice_atelier_1796576309913.jpg',
    captionEn: 'Monday morning milling at our Kolhapur spice house',
    handle: '@swadistamasala',
  },
  {
    id: 'g2',
    imageUrl: '/src/assets/images/spice_garam_masala_1796576310552.jpg',
    captionEn: '14 whole spices slow-roasted before stone grinding',
    handle: '@swadistamasala',
  },
  {
    id: 'g3',
    imageUrl: '/src/assets/images/spice_turmeric_golden_1796576311270.jpg',
    captionEn: '5.4% curcumin Alleppey turmeric — 2026 harvest',
    handle: '@swadistamasala',
  },
  {
    id: 'g4',
    imageUrl: '/src/assets/images/spice_kashmiri_chilli_1796576313030.jpg',
    captionEn: 'Natural ruby pigment from sun-dried Kashmiri chillies',
    handle: '@swadistamasala',
  },
  {
    id: 'g5',
    imageUrl: '/src/assets/images/spice_whole_collection_1796576313361.jpg',
    captionEn: 'Heirloom hammered brass masala dabba gift edition',
    handle: '@swadistamasala',
  },
  {
    id: 'g6',
    imageUrl: '/src/assets/images/spice_biryani_masala_1796576314202.jpg',
    captionEn: 'Sunday copper-handi dum biryani with Shahi blend',
    handle: '@swadistamasala',
  },
];

export const POLICY_CONTENT: Record<PolicySlug, { title: string; updated: string; sections: Array<{ heading: string; body: string }> }> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Information We Collect',
        body: 'When you place an order or sign in with Google, we store your name, email address, phone number, shipping addresses, and order history solely to fulfil orders, generate GST invoices, and share delivery updates.',
      },
      {
        heading: 'Payment Security',
        body: 'Swadista Masala Co. never stores credit card numbers, CVV codes, or payment gateway secrets in plain text. Online payments are verified through server-side cryptographic signatures with our payment partner.',
      },
      {
        heading: 'Data Requests',
        body: 'You may request an export or deletion of your account data at any time by writing to care@swadistamasala.in.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Pricing & GST',
        body: 'All prices displayed on Swadista Masala Co. are in Indian Rupees (₹) and inclusive of applicable 5% GST on whole and ground spices. Itemized GST invoices are available for every order.',
      },
      {
        heading: 'Product Freshness',
        body: 'Because our spices are natural agricultural products free of artificial colours, slight seasonal variations in hue and aroma are hallmarks of purity.',
      },
      {
        heading: 'Order Cancellations',
        body: 'Orders may be cancelled prior to dispatch by contacting customer support with your order number.',
      },
    ],
  },
  refund: {
    title: 'Refund & Return Policy',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: '7-Day Freshness Guarantee',
        body: 'If a pouch arrives damaged, unsealed, or incorrect, share a photo within 7 days of delivery at care@swadistamasala.in for an immediate replacement or full refund.',
      },
      {
        heading: 'Refund Timeline',
        body: 'Approved refunds for UPI and Razorpay orders are processed back to the original payment method within 5–7 business days. Cash on Delivery refunds are credited via UPI or bank transfer.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & Delivery Policy',
    updated: 'Updated December 2026',
    sections: [
      {
        heading: 'Dispatch Schedule',
        body: 'Orders placed before 2:00 PM IST are packed from our weekly fresh-milled lot and dispatched within 24–48 business hours from Kolhapur, Maharashtra.',
      },
      {
        heading: 'Delivery Charges & Timelines',
        body: 'Orders above ₹499 ship free across India. A flat ₹49 shipping fee applies below ₹499. Metro pin codes deliver in 2–4 business days; Maharashtra pin codes deliver in 1–3 business days; rest of India in 4–7 business days.',
      },
      {
        heading: 'Cash on Delivery',
        body: 'Cash on Delivery is available on serviceable Indian pin codes up to ₹5,000 order value.',
      },
    ],
  },
  'mysql-guide': {
    title: 'Database Schema & Deployment Guide',
    updated: 'Reference SQL & Backup Guide',
    sections: [
      {
        heading: 'Live Architecture Note',
        body: 'This application runs live in Node.js (Express + React + Vite) backed by Cloud SQL for PostgreSQL via Drizzle ORM with all 18 relational tables, foreign keys, indexes, and Firebase Authentication.',
      },
      {
        heading: 'MySQL 8+ / XAMPP Reference Schema',
        body: 'Use the Download SQL button below to export a clean MySQL 8+ compatible schema (InnoDB, utf8mb4, foreign keys, indexes) covering users, categories, products, product_images, product_variations, inventory_logs, addresses, coupons, orders, order_items, payments, reviews, wishlists, banners, settings, languages, contact_messages, and newsletter_subscribers.',
      },
      {
        heading: 'Safe Backup & Installation Procedures',
        body: 'Never run destructive drops against an existing production database. Always take a snapshot first (`mysqldump -u root -p swadista_db > backup_$(date +%F).sql` or `pg_dump` for PostgreSQL), configure credentials via environment variables (`.env`), and verify permissions before enabling live payment gateways.',
      },
    ],
  },
};

export const MYSQL_REFERENCE_SQL = `-- Swadista Masala Co. — MySQL 8+ Reference Schema (InnoDB, utf8mb4)
-- Safe creation script: uses CREATE TABLE IF NOT EXISTS (never drops existing tables).

CREATE DATABASE IF NOT EXISTS swadista_masala CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE swadista_masala;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  uid VARCHAR(128) NOT NULL UNIQUE,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  name VARCHAR(150) NOT NULL DEFAULT '',
  phone VARCHAR(24) NOT NULL DEFAULT '',
  role ENUM('customer','manager','admin','super_admin') NOT NULL DEFAULT 'customer',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  name_en VARCHAR(160) NOT NULL,
  name_mr VARCHAR(160) NOT NULL,
  description_en TEXT,
  description_mr TEXT,
  image_url VARCHAR(500) DEFAULT '',
  accent_color VARCHAR(20) DEFAULT '#9B1C1C',
  display_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  slug VARCHAR(191) NOT NULL UNIQUE,
  sku VARCHAR(80) NOT NULL UNIQUE,
  brand VARCHAR(100) NOT NULL DEFAULT 'Swadista',
  name_en VARCHAR(200) NOT NULL,
  name_mr VARCHAR(200) NOT NULL,
  description_en TEXT NOT NULL,
  description_mr TEXT NOT NULL,
  ingredients_en TEXT NOT NULL,
  ingredients_mr TEXT NOT NULL,
  origin VARCHAR(120) DEFAULT 'India',
  heat_level VARCHAR(40) DEFAULT 'Medium',
  shelf_life VARCHAR(40) DEFAULT '12 Months',
  is_best_seller TINYINT(1) DEFAULT 0,
  is_popular TINYINT(1) DEFAULT 0,
  is_new_arrival TINYINT(1) DEFAULT 0,
  is_featured TINYINT(1) DEFAULT 0,
  is_special_offer TINYINT(1) DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1,
  gst_rate DECIMAL(5,2) NOT NULL DEFAULT 5.00,
  seo_title VARCHAR(200) DEFAULT '',
  seo_description VARCHAR(320) DEFAULT '',
  rating_avg DECIMAL(3,2) DEFAULT 4.80,
  review_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_products_category (category_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  alt_text VARCHAR(200) DEFAULT '',
  sort_order INT DEFAULT 0,
  is_primary TINYINT(1) DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS product_variations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  weight_label VARCHAR(20) NOT NULL,
  weight_grams INT NOT NULL,
  sku VARCHAR(80) NOT NULL UNIQUE,
  mrp DECIMAL(10,2) NOT NULL,
  selling_price DECIMAL(10,2) NOT NULL,
  discount_percent INT DEFAULT 0,
  stock_quantity INT NOT NULL DEFAULT 50,
  low_stock_threshold INT NOT NULL DEFAULT 12,
  is_available TINYINT(1) DEFAULT 1,
  UNIQUE KEY uq_product_weight (product_id, weight_label),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inventory_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  variation_id INT NOT NULL,
  delta INT NOT NULL,
  reason VARCHAR(40) NOT NULL,
  reference_id VARCHAR(80) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (variation_id) REFERENCES product_variations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS addresses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  phone VARCHAR(24) NOT NULL,
  line1 VARCHAR(255) NOT NULL,
  line2 VARCHAR(255) DEFAULT '',
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  is_default TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coupons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  description VARCHAR(255) DEFAULT '',
  discount_type ENUM('percent','flat') NOT NULL DEFAULT 'percent',
  discount_value DECIMAL(10,2) NOT NULL,
  min_order_amount DECIMAL(10,2) DEFAULT 0.00,
  max_discount DECIMAL(10,2) DEFAULT 500.00,
  usage_limit INT DEFAULT 1000,
  used_count INT DEFAULT 0,
  expires_at DATETIME NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_number VARCHAR(40) NOT NULL UNIQUE,
  user_id INT NULL,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(191) NOT NULL,
  customer_phone VARCHAR(24) NOT NULL,
  shipping_address JSON NOT NULL,
  pincode VARCHAR(10) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) DEFAULT 0.00,
  coupon_code VARCHAR(40) DEFAULT '',
  gst_amount DECIMAL(10,2) DEFAULT 0.00,
  delivery_charge DECIMAL(10,2) DEFAULT 0.00,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('COD','RAZORPAY','UPI') NOT NULL DEFAULT 'COD',
  payment_status ENUM('PENDING','PAID','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  order_status ENUM('PLACED','CONFIRMED','PACKED','SHIPPED','DELIVERED','CANCELLED') NOT NULL DEFAULT 'PLACED',
  tracking_note VARCHAR(300) DEFAULT '',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_orders_status (order_status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NULL,
  variation_id INT NULL,
  product_name VARCHAR(200) NOT NULL,
  weight_label VARCHAR(20) NOT NULL,
  sku VARCHAR(80) NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL,
  mrp DECIMAL(10,2) NOT NULL,
  quantity INT NOT NULL,
  gst_rate DECIMAL(5,2) DEFAULT 5.00,
  line_total DECIMAL(10,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  method ENUM('COD','RAZORPAY','UPI') NOT NULL,
  gateway_order_id VARCHAR(120) DEFAULT '',
  gateway_payment_id VARCHAR(120) DEFAULT '',
  upi_ref VARCHAR(120) DEFAULT '',
  amount DECIMAL(10,2) NOT NULL,
  currency VARCHAR(8) DEFAULT 'INR',
  status ENUM('PENDING','VERIFIED','FAILED','REFUNDED') DEFAULT 'PENDING',
  verified_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  user_id INT NULL,
  author_name VARCHAR(120) NOT NULL,
  author_city VARCHAR(80) DEFAULT 'Mumbai',
  rating TINYINT NOT NULL,
  title VARCHAR(180) DEFAULT '',
  comment TEXT NOT NULL,
  is_verified_purchase TINYINT(1) DEFAULT 0,
  is_approved TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS wishlists (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlist (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS banners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slot VARCHAR(40) DEFAULT 'hero',
  title_en VARCHAR(200) NOT NULL,
  title_mr VARCHAR(200) NOT NULL,
  subtitle_en TEXT,
  subtitle_mr TEXT,
  cta_label_en VARCHAR(80),
  cta_label_mr VARCHAR(80),
  cta_target VARCHAR(120),
  image_url VARCHAR(500) NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  sort_order INT DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS settings (
  \`key\` VARCHAR(100) PRIMARY KEY,
  \`value\` TEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS languages (
  code VARCHAR(10) PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  native_name VARCHAR(60) NOT NULL,
  is_default TINYINT(1) DEFAULT 0,
  is_active TINYINT(1) DEFAULT 1
) ENGINE=InnoDB;
`;
