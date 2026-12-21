/**
 * Haat (হাট) — Role-Based Portal Definitions (client/edge-safe)
 *
 * Single source of truth for:
 * - Separate Customer login (/login) vs. Staff & Partner Portals hub (/portals)
 * - Strict role enforcement per login portal
 * - Isolated role-specific option menus inside each portal (zero cross-role mixing)
 */

import type { HaatRole } from "@/lib/rbac";

export const PORTAL_KEYS = [
  "customer",
  "seller",
  "advertiser",
  "vendor_staff",
  "manager",
  "support",
  "admin",
] as const;

export type PortalKey = (typeof PORTAL_KEYS)[number];

export const STAFF_PORTAL_KEYS = [
  "seller",
  "advertiser",
  "vendor_staff",
  "manager",
  "support",
  "admin",
] as const satisfies readonly PortalKey[];

export type StaffPortalKey = (typeof STAFF_PORTAL_KEYS)[number];

export function isPortalKey(value: unknown): value is PortalKey {
  return (
    typeof value === "string" &&
    (PORTAL_KEYS as readonly string[]).includes(value)
  );
}

export const PORTAL_LOGIN_ROUTES: Record<PortalKey, string> = {
  customer: "/login",
  seller: "/login/seller",
  advertiser: "/login/advertiser",
  vendor_staff: "/login/vendor-staff",
  manager: "/login/manager",
  support: "/login/support",
  admin: "/login/admin",
};

export const ROLE_TO_LOGIN_ROUTE: Record<HaatRole, string> = {
  customer: "/login",
  seller: "/login/seller",
  vendor_staff: "/login/vendor-staff",
  manager: "/login/manager",
  support: "/login/support",
  admin: "/login/admin",
};

/**
 * Roles permitted to authenticate through each dedicated login portal.
 * Customer portal accepts ONLY customers; staff/partner portals reject
 * mismatched roles so users must sign in at their own portal.
 */
export const PORTAL_ALLOWED_ROLES: Record<PortalKey, readonly HaatRole[]> = {
  customer: ["customer"],
  seller: ["seller"],
  advertiser: ["seller", "manager", "admin"],
  vendor_staff: ["vendor_staff"],
  manager: ["manager"],
  support: ["support"],
  admin: ["admin"],
};

export function isRoleAllowedForPortal(
  actualRole: HaatRole,
  portalKey: PortalKey
): boolean {
  return PORTAL_ALLOWED_ROLES[portalKey].includes(actualRole);
}

export interface PortalMenuOption {
  key: string;
  href: string;
  labelEn: string;
  labelBn: string;
}

/**
 * Strictly isolated navigation options inside each role's portal.
 * Each role sees ONLY tools belonging to that portal.
 */
export const PORTAL_OPTIONS: Record<PortalKey, readonly PortalMenuOption[]> = {
  customer: [
    {
      key: "account",
      href: "/account",
      labelEn: "My Account & Addresses",
      labelBn: "আমার অ্যাকাউন্ট ও ঠিকানা",
    },
    {
      key: "track",
      href: "/track",
      labelEn: "Track Orders",
      labelBn: "অর্ডার ট্র্যাক করুন",
    },
    {
      key: "shop",
      href: "/shop",
      labelEn: "Browse Shop",
      labelBn: "দোকান দেখুন",
    },
    {
      key: "makers",
      href: "/makers",
      labelEn: "Artisan Makers",
      labelBn: "কারিগর তালিকা",
    },
  ],
  seller: [
    {
      key: "overview",
      href: "/seller",
      labelEn: "Seller Overview",
      labelBn: "বিক্রেতা ড্যাশবোর্ড",
    },
    {
      key: "new-product",
      href: "/seller/products/new",
      labelEn: "Add Product",
      labelBn: "নতুন পণ্য যোগ করুন",
    },
    {
      key: "inventory",
      href: "/seller#inventory",
      labelEn: "Inventory & Stock",
      labelBn: "স্টক ও ইনভেন্টরি",
    },
    {
      key: "shipments",
      href: "/seller#shipments",
      labelEn: "Orders & Shipments",
      labelBn: "অর্ডার ও শিপমেন্ট",
    },
  ],
  advertiser: [
    {
      key: "campaigns",
      href: "/ads",
      labelEn: "Ad Campaigns",
      labelBn: "বিজ্ঞাপন ক্যাম্পেইন",
    },
    {
      key: "new-campaign",
      href: "/ads#new-campaign",
      labelEn: "Create Campaign",
      labelBn: "নতুন ক্যাম্পেইন তৈরি করুন",
    },
    {
      key: "analytics",
      href: "/ads#analytics",
      labelEn: "Performance Metrics",
      labelBn: "পারফরম্যান্স বিশ্লেষণ",
    },
  ],
  vendor_staff: [
    {
      key: "assigned-stock",
      href: "/vendor-staff",
      labelEn: "Assigned Stock",
      labelBn: "নির্ধারিত স্টক",
    },
    {
      key: "low-stock",
      href: "/vendor-staff#low-stock",
      labelEn: "Low Stock Alerts",
      labelBn: "কম স্টক সতর্কতা",
    },
  ],
  manager: [
    {
      key: "moderation",
      href: "/manager",
      labelEn: "Product Moderation",
      labelBn: "পণ্য মডারেশন",
    },
    {
      key: "orders",
      href: "/manager#orders",
      labelEn: "Operations Orders",
      labelBn: "অপারেশনস অর্ডার",
    },
    {
      key: "ad-approvals",
      href: "/ads/admin",
      labelEn: "Ad Approvals",
      labelBn: "বিজ্ঞাপন অনুমোদন",
    },
  ],
  support: [
    {
      key: "orders",
      href: "/support",
      labelEn: "Order Lookup",
      labelBn: "অর্ডার অনুসন্ধান",
    },
    {
      key: "inbox",
      href: "/support#inbox",
      labelEn: "Support Inbox",
      labelBn: "সাপোর্ট ইনবক্স",
    },
    {
      key: "track",
      href: "/track",
      labelEn: "Public Tracker",
      labelBn: "অর্ডার ট্র্যাকার",
    },
  ],
  admin: [
    {
      key: "users",
      href: "/admin",
      labelEn: "Users & Roles",
      labelBn: "ব্যবহারকারী ও ভূমিকা",
    },
    {
      key: "staff",
      href: "/admin#staff",
      labelEn: "Staff Assignments",
      labelBn: "স্টাফ নিয়োগ",
    },
    {
      key: "audit",
      href: "/admin#audit",
      labelEn: "Audit Log",
      labelBn: "অডিট লগ",
    },
    {
      key: "ad-moderation",
      href: "/ads/admin",
      labelEn: "Ad Moderation",
      labelBn: "বিজ্ঞাপন মডারেশন",
    },
  ],
};
