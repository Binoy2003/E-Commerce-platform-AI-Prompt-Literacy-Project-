import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  numeric,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { HAAT_ROLES } from "../lib/rbac";
import {
  AD_CAMPAIGN_STATUSES,
  AD_PLACEMENTS,
} from "../lib/ad-market-schema";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  phone: text("phone"),
  role: text("role", { enum: HAAT_ROLES })
    .default("customer")
    .notNull(),
  locale: text("locale", { enum: ["en", "bn"] }).default("en").notNull(),
  currency: text("currency", { enum: ["BDT", "USD"] }).default("BDT").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    recipientName: text("recipient_name").notNull(),
    phone: text("phone").notNull(),
    line1: text("line1").notNull(),
    division: text("division").notNull(),
    district: text("district").notNull(),
    upazila: text("upazila").notNull(),
    postcode: text("postcode").notNull(),
    country: text("country").default("BD").notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_addresses_user_id").on(t.userId)]
);

export const sellers = pgTable(
  "sellers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    nameBn: text("name_bn").notNull(),
    slug: text("slug").notNull().unique(),
    regionEn: text("region_en").notNull(),
    regionBn: text("region_bn").notNull(),
    logoUrl: text("logo_url"),
    bioEn: text("bio_en").notNull(),
    bioBn: text("bio_bn").notNull(),
    status: text("status", { enum: ["pending", "approved", "suspended"] })
      .default("pending")
      .notNull(),
    ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 }).default("0.00").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("idx_sellers_status").on(t.status)]
);

export const sellerPayoutDetails = pgTable("seller_payout_details", {
  sellerId: uuid("seller_id")
    .primaryKey()
    .references(() => sellers.id, { onDelete: "cascade" }),
  method: text("method", { enum: ["bkash", "nagad", "rocket", "bank"] }).notNull(),
  accountName: text("account_name").notNull(),
  accountNumber: text("account_number").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const vendorStaffMembers = pgTable(
  "vendor_staff_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["active", "invited", "suspended"] })
      .default("active")
      .notNull(),
    title: text("title"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("uq_vendor_staff_members_user_seller").on(t.userId, t.sellerId),
    index("idx_vendor_staff_members_seller_id").on(t.sellerId),
  ]
);

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  parentId: uuid("parent_id"),
  slug: text("slug").notNull().unique(),
  nameEn: text("name_en").notNull(),
  nameBn: text("name_bn").notNull(),
  position: integer("position").default(0).notNull(),
});

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "cascade" }),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: text("slug").notNull().unique(),
    titleEn: text("title_en").notNull(),
    titleBn: text("title_bn").notNull(),
    descriptionEn: text("description_en").notNull(),
    descriptionBn: text("description_bn").notNull(),
    craftOriginEn: text("craft_origin_en").notNull(),
    craftOriginBn: text("craft_origin_bn").notNull(),
    basePricePaisa: integer("base_price_paisa").notNull(),
    compareAtPaisa: integer("compare_at_paisa"),
    minNegotiablePricePaisa: integer("min_negotiable_price_paisa"),
    status: text("status", { enum: ["draft", "active", "archived"] })
      .default("draft")
      .notNull(),
    ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 }).default("0.00").notNull(),
    ratingCount: integer("rating_count").default(0).notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_products_seller_id").on(t.sellerId),
    index("idx_products_category_status").on(t.categoryId, t.status),
  ]
);

export const productVariants = pgTable("product_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  sku: text("sku").notNull().unique(),
  labelEn: text("label_en").notNull(),
  labelBn: text("label_bn").notNull(),
  options: jsonb("options").$type<Record<string, string>>().default({}).notNull(),
  pricePaisa: integer("price_paisa").notNull(),
  compareAtPaisa: integer("compare_at_paisa"),
});

export const inventory = pgTable("inventory", {
  variantId: uuid("variant_id")
    .primaryKey()
    .references(() => productVariants.id, { onDelete: "cascade" }),
  onHand: integer("on_hand").default(0).notNull(),
  reserved: integer("reserved").default(0).notNull(),
  lowStockThreshold: integer("low_stock_threshold").default(3).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const productImages = pgTable("product_images", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  kind: text("kind", { enum: ["hero", "studio", "macro"] }).default("hero").notNull(),
  altEn: text("alt_en").notNull(),
  altBn: text("alt_bn").notNull(),
  position: integer("position").default(0).notNull(),
});

export const carts = pgTable(
  "carts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
    guestToken: text("guest_token").unique(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("uq_carts_user_id")
      .on(t.userId)
      .where(sql`${t.userId} IS NOT NULL`),
  ]
);

export const cartItems = pgTable(
  "cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    qty: integer("qty").notNull(),
  },
  (t) => [uniqueIndex("uq_cart_variant").on(t.cartId, t.variantId)]
);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  number: text("number").notNull().unique(),
  userId: uuid("user_id").references(() => profiles.id, { onDelete: "set null" }),
  guestEmail: text("guest_email"),
  guestTokenHash: text("guest_token_hash"),
  status: text("status", {
    enum: ["pending_payment", "paid", "cod_confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"],
  })
    .default("pending_payment")
    .notNull(),
  currency: text("currency").default("BDT").notNull(),
  subtotalPaisa: integer("subtotal_paisa").notNull(),
  shippingPaisa: integer("shipping_paisa").notNull(),
  discountPaisa: integer("discount_paisa").default(0).notNull(),
  taxPaisa: integer("tax_paisa").default(0).notNull(),
  totalPaisa: integer("total_paisa").notNull(),
  addressSnapshot: jsonb("address_snapshot").$type<Record<string, string>>().notNull(),
  codRefundWallet: jsonb("cod_refund_wallet").$type<{ provider: string; number: string } | null>(),
  source: text("source", { enum: ["web", "concierge", "agent_api"] }).default("web").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const shipments = pgTable("shipments", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  sellerId: uuid("seller_id")
    .notNull()
    .references(() => sellers.id, { onDelete: "restrict" }),
  status: text("status", { enum: ["pending", "processing", "packed", "shipped", "delivered", "cancelled"] })
    .default("pending")
    .notNull(),
  courier: text("courier"),
  trackingNo: text("tracking_no"),
  shippingPaisa: integer("shipping_paisa").notNull(),
  eta: timestamp("eta", { withTimezone: true }),
});

export const coupons = pgTable("coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  type: text("type", { enum: ["percent", "fixed"] }).notNull(),
  value: integer("value").notNull(),
  minSubtotalPaisa: integer("min_subtotal_paisa").default(0).notNull(),
  maxDiscountPaisa: integer("max_discount_paisa"),
  descriptionEn: text("description_en").notNull(),
  descriptionBn: text("description_bn").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  usageLimit: integer("usage_limit"),
  usedCount: integer("used_count").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    provider: text("provider", { enum: ["stripe", "sslcommerz", "cod", "sandbox"] }).notNull(),
    providerRef: text("provider_ref").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
    status: text("status", { enum: ["pending", "succeeded", "failed", "refunded"] }).notNull(),
    raw: jsonb("raw").$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("uq_payments_provider_ref").on(t.provider, t.providerRef)]
);

export const wishlistItems = pgTable(
  "wishlist_items",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.productId] })]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    verifiedPurchase: boolean("verified_purchase").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("uq_reviews_product_user").on(t.productId, t.userId),
    index("idx_reviews_product_created_at").on(t.productId, t.createdAt),
  ]
);

export const adCampaigns = pgTable(
  "ad_campaigns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    placement: text("placement", { enum: AD_PLACEMENTS }).notNull(),
    bidCpcPaisa: integer("bid_cpc_paisa").notNull(),
    dailyBudgetPaisa: integer("daily_budget_paisa").notNull(),
    totalBudgetPaisa: integer("total_budget_paisa").notNull(),
    spentPaisa: integer("spent_paisa").default(0).notNull(),
    impressions: integer("impressions").default(0).notNull(),
    clicks: integer("clicks").default(0).notNull(),
    conversions: integer("conversions").default(0).notNull(),
    status: text("status", { enum: AD_CAMPAIGN_STATUSES })
      .default("pending")
      .notNull(),
    rejectionReason: text("rejection_reason"),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_ad_campaigns_seller_id").on(t.sellerId),
    index("idx_ad_campaigns_product_id").on(t.productId),
    index("idx_ad_campaigns_placement_status_bid").on(
      t.placement,
      t.status,
      t.bidCpcPaisa.desc()
    ),
  ]
);

export const adminAuditLogs = pgTable("admin_audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "restrict" }),
  action: text("action").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  diff: jsonb("diff").$type<Record<string, unknown>>().default({}).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const devEmailInbox = pgTable("dev_email_inbox", {
  id: uuid("id").defaultRandom().primaryKey(),
  toEmail: text("to_email").notNull(),
  subject: text("subject").notNull(),
  htmlBody: text("html_body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const stockMovements = pgTable(
  "stock_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => sellers.id, { onDelete: "cascade" }),
    actorId: uuid("actor_id").references(() => profiles.id, { onDelete: "set null" }),
    previousOnHand: integer("previous_on_hand").notNull(),
    newOnHand: integer("new_on_hand").notNull(),
    delta: integer("delta").notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("idx_stock_movements_variant_id").on(t.variantId),
    index("idx_stock_movements_seller_id").on(t.sellerId),
    index("idx_stock_movements_actor_id").on(t.actorId),
    index("idx_stock_movements_created_at").on(t.createdAt.desc()),
  ]
);
