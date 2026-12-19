import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { asUser } from "@/db";
import {
  adminAuditLogs,
  categories,
  devEmailInbox,
  inventory,
  orders,
  productVariants,
  products,
  profiles,
  sellers,
  shipments,
  stockMovements,
  users,
  vendorStaffMembers,
} from "@/db/schema";
import type { HaatRole } from "@/lib/rbac";
import { assertSafeRuntimeMode } from "@/lib/demo-guard";

/* -------------------------------------------------------------------------- */
/* Seller Studio                                                              */
/* -------------------------------------------------------------------------- */

export interface SellerWorkshopSummary {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  regionEn: string;
  regionBn: string;
  status: string;
}

export interface SellerProductRow {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  status: string;
  basePricePaisa: number;
  categorySlug: string | null;
  createdAt: string;
  stockCount: number;
  variantCount: number;
}

export interface SellerShipmentRow {
  id: string;
  orderId: string;
  sellerId: string;
  status: string;
  courier: string | null;
  trackingNo: string | null;
  shippingPaisa: number;
  eta: string | null;
}

export interface SellerDashboardData {
  seller: SellerWorkshopSummary | null;
  products: SellerProductRow[];
  shipments: SellerShipmentRow[];
  totalStock: number;
  activeCount: number;
}

export async function getSellerDashboard(
  userId: string,
  role: HaatRole
): Promise<SellerDashboardData> {
  return asUser({ userId, role }, async (tx) => {
    const [seller] = await tx
      .select({
        id: sellers.id,
        name: sellers.name,
        nameBn: sellers.nameBn,
        slug: sellers.slug,
        regionEn: sellers.regionEn,
        regionBn: sellers.regionBn,
        status: sellers.status,
      })
      .from(sellers)
      .where(eq(sellers.ownerId, userId))
      .limit(1);

    const shipmentRows =
      seller || role === "admin"
        ? await tx
            .select({
              id: shipments.id,
              orderId: shipments.orderId,
              sellerId: shipments.sellerId,
              status: shipments.status,
              courier: shipments.courier,
              trackingNo: shipments.trackingNo,
              shippingPaisa: shipments.shippingPaisa,
              eta: shipments.eta,
            })
            .from(shipments)
            .where(
              seller
                ? eq(shipments.sellerId, seller.id)
                : undefined
            )
            .orderBy(desc(shipments.eta))
            .limit(100)
        : [];

    const shipmentList: SellerShipmentRow[] = shipmentRows.map((row) => ({
      id: row.id,
      orderId: row.orderId,
      sellerId: row.sellerId,
      status: row.status,
      courier: row.courier ?? null,
      trackingNo: row.trackingNo ?? null,
      shippingPaisa: row.shippingPaisa,
      eta: row.eta ? row.eta.toISOString() : null,
    }));

    if (!seller) {
      return {
        seller: null,
        products: [],
        shipments: role === "admin" ? shipmentList : [],
        totalStock: 0,
        activeCount: 0,
      };
    }

    const rows = await tx
      .select({
        id: products.id,
        slug: products.slug,
        titleEn: products.titleEn,
        titleBn: products.titleBn,
        status: products.status,
        basePricePaisa: products.basePricePaisa,
        createdAt: products.createdAt,
        categorySlug: categories.slug,
      })
      .from(products)
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.sellerId, seller.id))
      .orderBy(desc(products.createdAt))
      .limit(120);

    const productIds = rows.map((row) => row.id);
    const stockByProduct = new Map<string, number>();
    const variantCountByProduct = new Map<string, number>();

    if (productIds.length > 0) {
      const variants = await tx
        .select({
          productId: productVariants.productId,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
        })
        .from(productVariants)
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(productVariants.productId, productIds));

      for (const variant of variants) {
        const available = Math.max(
          0,
          (variant.onHand ?? 0) - (variant.reserved ?? 0)
        );
        stockByProduct.set(
          variant.productId,
          (stockByProduct.get(variant.productId) ?? 0) + available
        );
        variantCountByProduct.set(
          variant.productId,
          (variantCountByProduct.get(variant.productId) ?? 0) + 1
        );
      }
    }

    const mapped: SellerProductRow[] = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      titleEn: row.titleEn,
      titleBn: row.titleBn,
      status: row.status,
      basePricePaisa: row.basePricePaisa,
      categorySlug: row.categorySlug ?? null,
      createdAt: row.createdAt.toISOString(),
      stockCount: stockByProduct.get(row.id) ?? 0,
      variantCount: variantCountByProduct.get(row.id) ?? 0,
    }));

    return {
      seller,
      products: mapped,
      shipments: shipmentList,
      totalStock: mapped.reduce((sum, item) => sum + item.stockCount, 0),
      activeCount: mapped.filter((item) => item.status === "active").length,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Seller Earnings & COD Settlement Summary (P3-06)                           */
/* -------------------------------------------------------------------------- */

export interface SellerEarningsSummary {
  grossSalesPaisa: number;
  deliveredPaisa: number;
  pendingCodPaisa: number;
  platformFeePaisa: number;
  netEarningsPaisa: number;
  shipmentCount: number;
}

interface SellerEarningRow {
  [key: string]: unknown;
  shipment_id: string;
  seller_id: string;
  shipment_status: string;
  shipping_paisa: number;
  sales_paisa: number;
  payment_provider: string;
}

/** Haat marketplace commission: 10% of delivered sales (basis points). */
const SELLER_PLATFORM_FEE_BPS = 1_000;

const EMPTY_SELLER_EARNINGS: SellerEarningsSummary = {
  grossSalesPaisa: 0,
  deliveredPaisa: 0,
  pendingCodPaisa: 0,
  platformFeePaisa: 0,
  netEarningsPaisa: 0,
  shipmentCount: 0,
};

/**
 * Read-only Seller Earnings & COD Settlement summary computed from shipments
 * inside `asUser()` so PostgreSQL RLS and the SECURITY DEFINER helper
 * `haat_seller_earnings_rows()` scope every row to the caller's own approved
 * workshop (admin/manager/support see all rows; zero buyer PII is projected).
 */
export async function getSellerEarningsSummary(
  userId: string,
  role: HaatRole
): Promise<SellerEarningsSummary> {
  if (role === "customer") {
    return EMPTY_SELLER_EARNINGS;
  }

  return asUser({ userId, role }, async (tx) => {
    const rows = await tx.execute<SellerEarningRow>(sql`
      SELECT
        shipment_id,
        seller_id,
        shipment_status,
        shipping_paisa,
        sales_paisa,
        payment_provider
      FROM public.haat_seller_earnings_rows()
    `);

    let grossSalesPaisa = 0;
    let deliveredPaisa = 0;
    let pendingCodPaisa = 0;
    let shipmentCount = 0;

    for (const row of rows) {
      if (row.shipment_status === "cancelled") continue;

      const salesPaisa = Math.max(0, Math.floor(Number(row.sales_paisa ?? 0)));
      grossSalesPaisa += salesPaisa;
      shipmentCount += 1;

      if (row.shipment_status === "delivered") {
        deliveredPaisa += salesPaisa;
      } else if (row.payment_provider === "cod") {
        pendingCodPaisa += salesPaisa;
      }
    }

    const platformFeePaisa = Math.floor(
      (deliveredPaisa * SELLER_PLATFORM_FEE_BPS) / 10_000
    );
    const netEarningsPaisa = Math.max(0, deliveredPaisa - platformFeePaisa);

    return {
      grossSalesPaisa,
      deliveredPaisa,
      pendingCodPaisa,
      platformFeePaisa,
      netEarningsPaisa,
      shipmentCount,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Vendor Staff (scoped to assigned seller_id)                                */
/* -------------------------------------------------------------------------- */

export interface VendorStaffAssignment {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerNameBn: string;
  sellerSlug: string;
  status: string;
  title: string | null;
}

export interface VendorInventoryRow {
  variantId: string;
  productId: string;
  productSlug: string;
  productTitleEn: string;
  productTitleBn: string;
  variantLabelEn: string;
  variantLabelBn: string;
  sku: string;
  pricePaisa: number;
  onHand: number;
  reserved: number;
  lowStockThreshold: number;
  sellerId: string;
  sellerName: string;
}

export interface VendorStaffDashboardData {
  assignments: VendorStaffAssignment[];
  items: VendorInventoryRow[];
}

export async function getVendorStaffDashboard(
  userId: string,
  role: HaatRole
): Promise<VendorStaffDashboardData> {
  return asUser({ userId, role }, async (tx) => {
    const assignmentRows = await tx
      .select({
        id: vendorStaffMembers.id,
        sellerId: vendorStaffMembers.sellerId,
        status: vendorStaffMembers.status,
        title: vendorStaffMembers.title,
        sellerName: sellers.name,
        sellerNameBn: sellers.nameBn,
        sellerSlug: sellers.slug,
      })
      .from(vendorStaffMembers)
      .innerJoin(sellers, eq(sellers.id, vendorStaffMembers.sellerId))
      .where(eq(vendorStaffMembers.userId, userId))
      .orderBy(asc(vendorStaffMembers.createdAt));

    const assignments: VendorStaffAssignment[] = assignmentRows.map((row) => ({
      id: row.id,
      sellerId: row.sellerId,
      sellerName: row.sellerName,
      sellerNameBn: row.sellerNameBn,
      sellerSlug: row.sellerSlug,
      status: row.status,
      title: row.title ?? null,
    }));

    const activeSellerIds = assignments
      .filter((assignment) => assignment.status === "active")
      .map((assignment) => assignment.sellerId);

    if (activeSellerIds.length === 0) {
      return { assignments, items: [] };
    }

    const variantRows = await tx
      .select({
        variantId: productVariants.id,
        productId: products.id,
        productSlug: products.slug,
        productTitleEn: products.titleEn,
        productTitleBn: products.titleBn,
        variantLabelEn: productVariants.labelEn,
        variantLabelBn: productVariants.labelBn,
        sku: productVariants.sku,
        pricePaisa: productVariants.pricePaisa,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
        sellerId: products.sellerId,
        sellerName: sellers.name,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .innerJoin(sellers, eq(sellers.id, products.sellerId))
      .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
      .where(inArray(products.sellerId, activeSellerIds))
      .orderBy(asc(products.titleEn), asc(productVariants.sku))
      .limit(240);

    const items: VendorInventoryRow[] = variantRows.map((row) => ({
      variantId: row.variantId,
      productId: row.productId,
      productSlug: row.productSlug,
      productTitleEn: row.productTitleEn,
      productTitleBn: row.productTitleBn,
      variantLabelEn: row.variantLabelEn,
      variantLabelBn: row.variantLabelBn,
      sku: row.sku,
      pricePaisa: row.pricePaisa,
      onHand: row.onHand ?? 0,
      reserved: row.reserved ?? 0,
      lowStockThreshold: row.lowStockThreshold ?? 3,
      sellerId: row.sellerId,
      sellerName: row.sellerName,
    }));

    return { assignments, items };
  });
}

/* -------------------------------------------------------------------------- */
/* Operations & Catalog Manager                                               */
/* -------------------------------------------------------------------------- */

export interface ManagerProductRow {
  id: string;
  slug: string;
  titleEn: string;
  titleBn: string;
  status: string;
  basePricePaisa: number;
  sellerId: string;
  sellerName: string | null;
  sellerNameBn: string | null;
  categorySlug: string | null;
  updatedLabel: string;
}

export interface OrderSummaryRow {
  id: string;
  number: string;
  status: string;
  totalPaisa: number;
  createdAt: string;
  buyerLabel: string;
}

export interface ManagerDashboardData {
  products: ManagerProductRow[];
  orders: OrderSummaryRow[];
}

function formatBuyerLabel(input: {
  guestEmail?: string | null;
  addressSnapshot?: Record<string, unknown> | null;
}): string {
  const snapshot = input.addressSnapshot ?? {};
  const parts = [snapshot.recipientName, snapshot.phone, snapshot.upazila, snapshot.district, snapshot.division]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());
  if (parts.length > 0) return parts.join(", ");
  return input.guestEmail ?? "—";
}

export async function getManagerDashboard(
  userId: string,
  role: HaatRole
): Promise<ManagerDashboardData> {
  return asUser({ userId, role }, async (tx) => {
    const productRows = await tx
      .select({
        id: products.id,
        slug: products.slug,
        titleEn: products.titleEn,
        titleBn: products.titleBn,
        status: products.status,
        basePricePaisa: products.basePricePaisa,
        sellerId: products.sellerId,
        sellerName: sellers.name,
        sellerNameBn: sellers.nameBn,
        categorySlug: categories.slug,
        createdAt: products.createdAt,
      })
      .from(products)
      .leftJoin(sellers, eq(sellers.id, products.sellerId))
      .leftJoin(categories, eq(categories.id, products.categoryId))
      .orderBy(desc(products.createdAt))
      .limit(160);

    const orderRows = await tx
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        totalPaisa: orders.totalPaisa,
        createdAt: orders.createdAt,
        guestEmail: orders.guestEmail,
        addressSnapshot: orders.addressSnapshot,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(40);

    return {
      products: productRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        titleEn: row.titleEn,
        titleBn: row.titleBn,
        status: row.status,
        basePricePaisa: row.basePricePaisa,
        sellerId: row.sellerId,
        sellerName: row.sellerName ?? null,
        sellerNameBn: row.sellerNameBn ?? null,
        categorySlug: row.categorySlug ?? null,
        updatedLabel: row.createdAt.toISOString(),
      })),
      orders: orderRows.map((row) => ({
        id: row.id,
        number: row.number,
        status: row.status,
        totalPaisa: row.totalPaisa,
        createdAt: row.createdAt.toISOString(),
        buyerLabel: formatBuyerLabel({
          guestEmail: row.guestEmail,
          addressSnapshot: row.addressSnapshot as Record<string, unknown> | null,
        }),
      })),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Customer & Order Support                                                   */
/* -------------------------------------------------------------------------- */

export interface SupportEmailRow {
  id: string;
  toEmail: string;
  subject: string;
  preview: string;
  createdAt: string;
}

export interface SupportDashboardData {
  orders: OrderSummaryRow[];
  emails: SupportEmailRow[];
}

export async function getSupportDashboard(
  userId: string,
  role: HaatRole
): Promise<SupportDashboardData> {
  // Gate devEmailInbox query in getSupportDashboard() behind assertSafeRuntimeMode()
  assertSafeRuntimeMode();

  return asUser({ userId, role }, async (tx) => {
    const orderRows = await tx
      .select({
        id: orders.id,
        number: orders.number,
        status: orders.status,
        totalPaisa: orders.totalPaisa,
        createdAt: orders.createdAt,
        guestEmail: orders.guestEmail,
        addressSnapshot: orders.addressSnapshot,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(60);

    const emailRows = await tx
      .select({
        id: devEmailInbox.id,
        toEmail: devEmailInbox.toEmail,
        subject: devEmailInbox.subject,
        htmlBody: devEmailInbox.htmlBody,
        createdAt: devEmailInbox.createdAt,
      })
      .from(devEmailInbox)
      .orderBy(desc(devEmailInbox.createdAt))
      .limit(30);

    return {
      orders: orderRows.map((row) => ({
        id: row.id,
        number: row.number,
        status: row.status,
        totalPaisa: row.totalPaisa,
        createdAt: row.createdAt.toISOString(),
        buyerLabel: formatBuyerLabel({
          guestEmail: row.guestEmail,
          addressSnapshot: row.addressSnapshot as Record<string, unknown> | null,
        }),
      })),
      emails: emailRows.map((row) => ({
        id: row.id,
        toEmail: row.toEmail,
        subject: row.subject,
        preview: row.htmlBody
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 360),
        createdAt: row.createdAt.toISOString(),
      })),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Super Admin                                                                */
/* -------------------------------------------------------------------------- */

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: HaatRole;
  createdAt: string;
}

export interface AdminAuditRow {
  id: string;
  actorName: string | null;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
  diffPreview: string;
}

export interface AdminDashboardData {
  users: AdminUserRow[];
  audits: AdminAuditRow[];
  approvedSellerCount: number;
  pendingSellerCount: number;
}

export async function getAdminDashboard(
  userId: string,
  role: HaatRole
): Promise<AdminDashboardData> {
  return asUser({ userId, role }, async (tx) => {
    const userRows = await tx
      .select({
        id: users.id,
        email: users.email,
        fullName: profiles.fullName,
        role: profiles.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .innerJoin(profiles, eq(profiles.id, users.id))
      .orderBy(asc(users.email))
      .limit(120);

    const auditRows = await tx
      .select({
        id: adminAuditLogs.id,
        actorName: profiles.fullName,
        action: adminAuditLogs.action,
        targetType: adminAuditLogs.targetType,
        targetId: adminAuditLogs.targetId,
        diff: adminAuditLogs.diff,
        createdAt: adminAuditLogs.createdAt,
      })
      .from(adminAuditLogs)
      .leftJoin(profiles, eq(profiles.id, adminAuditLogs.actorId))
      .orderBy(desc(adminAuditLogs.createdAt))
      .limit(20);

    const sellerCountRows = await tx
      .select({
        status: sellers.status,
        count: sql<number>`count(*)::int`,
      })
      .from(sellers)
      .where(inArray(sellers.status, ["approved", "pending"]))
      .groupBy(sellers.status);

    const approvedSellerCount = Number(
      sellerCountRows.find((row) => row.status === "approved")?.count ?? 0
    );
    const pendingSellerCount = Number(
      sellerCountRows.find((row) => row.status === "pending")?.count ?? 0
    );

    return {
      users: userRows.map((row) => ({
        id: row.id,
        email: row.email,
        fullName: row.fullName,
        role: row.role,
        createdAt: row.createdAt.toISOString(),
      })),
      audits: auditRows.map((row) => ({
        id: row.id,
        actorName: row.actorName ?? null,
        action: row.action,
        targetType: row.targetType,
        targetId: row.targetId,
        createdAt: row.createdAt.toISOString(),
        diffPreview: JSON.stringify(row.diff ?? {}).slice(0, 180),
      })),
      approvedSellerCount,
      pendingSellerCount,
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Admin Vendor Staff Assignments (P3-13)                                     */
/* -------------------------------------------------------------------------- */

export interface AdminStaffUserRow {
  id: string;
  email: string;
  fullName: string;
}

export interface AdminApprovedSellerRow {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
}

export interface AdminStaffAssignmentRow {
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string | null;
  sellerId: string;
  sellerName: string;
  sellerNameBn: string;
  status: string;
  title: string | null;
  updatedAt: string;
}

export interface AdminSellerStatusCounts {
  approved: number;
  pending: number;
  suspended: number;
}

export interface AdminStaffAssignmentData {
  staffUsers: AdminStaffUserRow[];
  approvedSellers: AdminApprovedSellerRow[];
  assignments: AdminStaffAssignmentRow[];
  sellerStatusCounts: AdminSellerStatusCounts;
}

export async function getAdminStaffAssignmentData(
  userId: string,
  role: HaatRole
): Promise<AdminStaffAssignmentData> {
  return asUser({ userId, role }, async (tx) => {
    const staffUserRows = await tx
      .select({
        id: users.id,
        email: users.email,
        fullName: profiles.fullName,
      })
      .from(users)
      .innerJoin(profiles, eq(profiles.id, users.id))
      .where(eq(profiles.role, "vendor_staff"))
      .orderBy(asc(users.email))
      .limit(200);

    const approvedSellerRows = await tx
      .select({
        id: sellers.id,
        name: sellers.name,
        nameBn: sellers.nameBn,
        slug: sellers.slug,
      })
      .from(sellers)
      .where(eq(sellers.status, "approved"))
      .orderBy(asc(sellers.name))
      .limit(200);

    const sellerStatusRows = await tx
      .select({
        status: sellers.status,
        count: sql<number>`count(*)::int`,
      })
      .from(sellers)
      .groupBy(sellers.status);

    const sellerStatusCounts: AdminSellerStatusCounts = {
      approved: 0,
      pending: 0,
      suspended: 0,
    };
    for (const row of sellerStatusRows) {
      const count = Number(row.count ?? 0);
      if (row.status === "approved") sellerStatusCounts.approved = count;
      else if (row.status === "pending") sellerStatusCounts.pending = count;
      else if (row.status === "suspended") sellerStatusCounts.suspended = count;
    }

    const assignmentRows = await tx
      .select({
        id: vendorStaffMembers.id,
        userId: vendorStaffMembers.userId,
        userName: profiles.fullName,
        userEmail: users.email,
        sellerId: vendorStaffMembers.sellerId,
        sellerName: sellers.name,
        sellerNameBn: sellers.nameBn,
        status: vendorStaffMembers.status,
        title: vendorStaffMembers.title,
        updatedAt: vendorStaffMembers.updatedAt,
      })
      .from(vendorStaffMembers)
      .innerJoin(profiles, eq(profiles.id, vendorStaffMembers.userId))
      .innerJoin(sellers, eq(sellers.id, vendorStaffMembers.sellerId))
      .leftJoin(users, eq(users.id, vendorStaffMembers.userId))
      .orderBy(asc(sellers.name), asc(profiles.fullName))
      .limit(300);

    return {
      staffUsers: staffUserRows,
      approvedSellers: approvedSellerRows,
      sellerStatusCounts,
      assignments: assignmentRows.map((row) => ({
        id: row.id,
        userId: row.userId,
        userName: row.userName ?? null,
        userEmail: row.userEmail ?? null,
        sellerId: row.sellerId,
        sellerName: row.sellerName,
        sellerNameBn: row.sellerNameBn,
        status: row.status,
        title: row.title ?? null,
        updatedAt: row.updatedAt.toISOString(),
      })),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Seller Inventory Dashboard                                                 */
/* -------------------------------------------------------------------------- */

export interface SellerInventoryRow {
  variantId: string;
  productId: string;
  productSlug: string;
  productTitleEn: string;
  productTitleBn: string;
  variantLabelEn: string;
  variantLabelBn: string;
  sku: string;
  onHand: number;
  reserved: number;
  available: number;
  lowStockThreshold: number;
  isLowStock: boolean;
}

export interface StockMovementRow {
  id: string;
  variantId: string;
  sellerId: string;
  actorId: string | null;
  actorName: string | null;
  previousOnHand: number;
  newOnHand: number;
  delta: number;
  reason: string;
  createdAt: string;
}

export interface SellerInventoryDashboardData {
  variants: SellerInventoryRow[];
  recentMovements: StockMovementRow[];
}

export async function getSellerInventoryDashboardData(
  userId: string,
  role: HaatRole
): Promise<SellerInventoryDashboardData> {
  return asUser({ userId, role }, async (tx) => {
    // Determine seller_id based on role
    let sellerId: string | null = null;

    if (role === "seller") {
      const [ownSeller] = await tx
        .select({ id: sellers.id, status: sellers.status })
        .from(sellers)
        .where(eq(sellers.ownerId, userId))
        .limit(1);

      if (!ownSeller || !ownSeller.status || !["approved", "active"].includes(ownSeller.status)) {
        return { variants: [], recentMovements: [] };
      }
      sellerId = ownSeller.id;
    } else if (role === "vendor_staff") {
      // Vendor staff can see variants for ALL their active assigned sellers
      const assignmentRows = await tx
        .select({ sellerId: vendorStaffMembers.sellerId, status: sellers.status })
        .from(vendorStaffMembers)
        .innerJoin(sellers, eq(sellers.id, vendorStaffMembers.sellerId))
        .where(
          and(
            eq(vendorStaffMembers.userId, userId),
            eq(vendorStaffMembers.status, "active")
          )
        )
        .orderBy(asc(vendorStaffMembers.createdAt));

      if (assignmentRows.length === 0) {
        return { variants: [], recentMovements: [] };
      }

      const activeSellerIds = assignmentRows
        .filter(a => a.status === "approved")
        .map(a => a.sellerId);

      if (activeSellerIds.length === 0) {
        return { variants: [], recentMovements: [] };
      }

      // Fetch variants across all active assigned seller IDs
      const variantRows = await tx
        .select({
          variantId: productVariants.id,
          productId: products.id,
          productSlug: products.slug,
          productTitleEn: products.titleEn,
          productTitleBn: products.titleBn,
          variantLabelEn: productVariants.labelEn,
          variantLabelBn: productVariants.labelBn,
          sku: productVariants.sku,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
          lowStockThreshold: inventory.lowStockThreshold,
          sellerId: products.sellerId,
        })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(products.sellerId, activeSellerIds))
        .orderBy(asc(products.titleEn), asc(productVariants.sku));

      const variants: SellerInventoryRow[] = variantRows.map((row) => {
        const onHand = row.onHand ?? 0;
        const reserved = row.reserved ?? 0;
        const available = Math.max(0, onHand - reserved);
        const lowStockThreshold = row.lowStockThreshold ?? 3;
        const isLowStock = available <= lowStockThreshold;

        return {
          variantId: row.variantId,
          productId: row.productId,
          productSlug: row.productSlug,
          productTitleEn: row.productTitleEn,
          productTitleBn: row.productTitleBn,
          variantLabelEn: row.variantLabelEn,
          variantLabelBn: row.variantLabelBn,
          sku: row.sku,
          onHand,
          reserved,
          available,
          lowStockThreshold,
          isLowStock,
        };
      });

      // Fetch recent 20 stock movements across all active assigned seller IDs
      const movementRows = await tx
        .select({
          id: stockMovements.id,
          variantId: stockMovements.variantId,
          sellerId: stockMovements.sellerId,
          actorId: stockMovements.actorId,
          previousOnHand: stockMovements.previousOnHand,
          newOnHand: stockMovements.newOnHand,
          delta: stockMovements.delta,
          reason: stockMovements.reason,
          createdAt: stockMovements.createdAt,
          actorName: profiles.fullName,
        })
        .from(stockMovements)
        .leftJoin(profiles, eq(profiles.id, stockMovements.actorId))
        .where(inArray(stockMovements.sellerId, activeSellerIds))
        .orderBy(desc(stockMovements.createdAt))
        .limit(20);

      const recentMovements: StockMovementRow[] = movementRows.map((row) => ({
        id: row.id,
        variantId: row.variantId,
        sellerId: row.sellerId,
        actorId: row.actorId ?? null,
        actorName: row.actorName ?? null,
        previousOnHand: row.previousOnHand,
        newOnHand: row.newOnHand,
        delta: row.delta,
        reason: row.reason,
        createdAt: row.createdAt.toISOString(),
      }));

      return { variants, recentMovements };
    } else if (role === "admin") {
      // Admin can see ALL variants from ALL approved sellers (do NOT pick arbitrary .limit(1))
      const approvedSellerRows = await tx
        .select({ id: sellers.id })
        .from(sellers)
        .where(eq(sellers.status, "approved"));

      if (approvedSellerRows.length === 0) {
        return { variants: [], recentMovements: [] };
      }

      const approvedSellerIds = approvedSellerRows.map(s => s.id);

      // Fetch variants across ALL approved sellers
      const variantRows = await tx
        .select({
          variantId: productVariants.id,
          productId: products.id,
          productSlug: products.slug,
          productTitleEn: products.titleEn,
          productTitleBn: products.titleBn,
          variantLabelEn: productVariants.labelEn,
          variantLabelBn: productVariants.labelBn,
          sku: productVariants.sku,
          onHand: inventory.onHand,
          reserved: inventory.reserved,
          lowStockThreshold: inventory.lowStockThreshold,
          sellerId: products.sellerId,
        })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
        .where(inArray(products.sellerId, approvedSellerIds))
        .orderBy(asc(products.titleEn), asc(productVariants.sku))
        .limit(200);

      const variants: SellerInventoryRow[] = variantRows.map((row) => {
        const onHand = row.onHand ?? 0;
        const reserved = row.reserved ?? 0;
        const available = Math.max(0, onHand - reserved);
        const lowStockThreshold = row.lowStockThreshold ?? 3;
        const isLowStock = available <= lowStockThreshold;

        return {
          variantId: row.variantId,
          productId: row.productId,
          productSlug: row.productSlug,
          productTitleEn: row.productTitleEn,
          productTitleBn: row.productTitleBn,
          variantLabelEn: row.variantLabelEn,
          variantLabelBn: row.variantLabelBn,
          sku: row.sku,
          onHand,
          reserved,
          available,
          lowStockThreshold,
          isLowStock,
        };
      });

      // Fetch recent 20 stock movements across ALL approved sellers
      const movementRows = await tx
        .select({
          id: stockMovements.id,
          variantId: stockMovements.variantId,
          sellerId: stockMovements.sellerId,
          actorId: stockMovements.actorId,
          previousOnHand: stockMovements.previousOnHand,
          newOnHand: stockMovements.newOnHand,
          delta: stockMovements.delta,
          reason: stockMovements.reason,
          createdAt: stockMovements.createdAt,
          actorName: profiles.fullName,
        })
        .from(stockMovements)
        .leftJoin(profiles, eq(profiles.id, stockMovements.actorId))
        .where(inArray(stockMovements.sellerId, approvedSellerIds))
        .orderBy(desc(stockMovements.createdAt))
        .limit(20);

      const recentMovements: StockMovementRow[] = movementRows.map((row) => ({
        id: row.id,
        variantId: row.variantId,
        sellerId: row.sellerId,
        actorId: row.actorId ?? null,
        actorName: row.actorName ?? null,
        previousOnHand: row.previousOnHand,
        newOnHand: row.newOnHand,
        delta: row.delta,
        reason: row.reason,
        createdAt: row.createdAt.toISOString(),
      }));

      return { variants, recentMovements };
    } else {
      return { variants: [], recentMovements: [] };
    }

    if (!sellerId) {
      return { variants: [], recentMovements: [] };
    }

    // Fetch variants with inventory and product info
    const variantRows = await tx
      .select({
        variantId: productVariants.id,
        productId: products.id,
        productSlug: products.slug,
        productTitleEn: products.titleEn,
        productTitleBn: products.titleBn,
        variantLabelEn: productVariants.labelEn,
        variantLabelBn: productVariants.labelBn,
        sku: productVariants.sku,
        onHand: inventory.onHand,
        reserved: inventory.reserved,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .leftJoin(inventory, eq(inventory.variantId, productVariants.id))
      .where(eq(products.sellerId, sellerId))
      .orderBy(asc(products.titleEn), asc(productVariants.sku));

    const variants: SellerInventoryRow[] = variantRows.map((row) => {
      const onHand = row.onHand ?? 0;
      const reserved = row.reserved ?? 0;
      const available = Math.max(0, onHand - reserved);
      const lowStockThreshold = row.lowStockThreshold ?? 3;
      const isLowStock = available <= lowStockThreshold;

      return {
        variantId: row.variantId,
        productId: row.productId,
        productSlug: row.productSlug,
        productTitleEn: row.productTitleEn,
        productTitleBn: row.productTitleBn,
        variantLabelEn: row.variantLabelEn,
        variantLabelBn: row.variantLabelBn,
        sku: row.sku,
        onHand,
        reserved,
        available,
        lowStockThreshold,
        isLowStock,
      };
    });

    // Fetch recent 20 stock movements for this seller
    const movementRows = await tx
      .select({
        id: stockMovements.id,
        variantId: stockMovements.variantId,
        sellerId: stockMovements.sellerId,
        actorId: stockMovements.actorId,
        previousOnHand: stockMovements.previousOnHand,
        newOnHand: stockMovements.newOnHand,
        delta: stockMovements.delta,
        reason: stockMovements.reason,
        createdAt: stockMovements.createdAt,
        actorName: profiles.fullName,
      })
      .from(stockMovements)
      .leftJoin(profiles, eq(profiles.id, stockMovements.actorId))
      .where(eq(stockMovements.sellerId, sellerId))
      .orderBy(desc(stockMovements.createdAt))
      .limit(20);

    const recentMovements: StockMovementRow[] = movementRows.map((row) => ({
      id: row.id,
      variantId: row.variantId,
      sellerId: row.sellerId,
      actorId: row.actorId ?? null,
      actorName: row.actorName ?? null,
      previousOnHand: row.previousOnHand,
      newOnHand: row.newOnHand,
      delta: row.delta,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
    }));

    return { variants, recentMovements };
  });
}
