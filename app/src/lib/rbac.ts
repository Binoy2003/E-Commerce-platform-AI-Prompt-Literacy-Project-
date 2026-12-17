/**
 * Haat (হাট) — Six-Role RBAC Matrix & Panel Routes (DEC-002)
 *
 * Pure, edge/client-safe module (no server-only or database imports) so both
 * Server Components, route handlers, middleware helpers and client panels share
 * one authoritative permission matrix.
 */

export const HAAT_ROLES = [
  "customer",
  "seller",
  "vendor_staff",
  "manager",
  "support",
  "admin",
] as const;

export type HaatRole = (typeof HAAT_ROLES)[number];

export function isHaatRole(value: unknown): value is HaatRole {
  return (
    typeof value === "string" &&
    (HAAT_ROLES as readonly string[]).includes(value)
  );
}

/** Landing dashboard for each role (DEC-002). */
export const ROLE_PANEL_ROUTES = {
  customer: "/account",
  seller: "/seller",
  vendor_staff: "/vendor-staff",
  manager: "/manager",
  support: "/support",
  admin: "/admin",
} as const satisfies Record<HaatRole, string>;

export type PanelRoute = (typeof ROLE_PANEL_ROUTES)[HaatRole];

export const PANEL_IDS = [
  "account",
  "seller",
  "seller_new",
  "vendor_staff",
  "manager",
  "support",
  "admin",
] as const;

export type PanelId = (typeof PANEL_IDS)[number];

/**
 * Which roles may open each guarded panel route. Admin is Super Admin and can
 * open every panel; every authenticated role can open /account.
 */
export const PANEL_ACCESS: Record<PanelId, readonly HaatRole[]> = {
  account: ["customer", "seller", "vendor_staff", "manager", "support", "admin"],
  seller: ["seller", "admin"],
  seller_new: ["seller", "admin"],
  vendor_staff: ["vendor_staff", "admin"],
  manager: ["manager", "admin"],
  support: ["support", "admin"],
  admin: ["admin"],
};

export const PANEL_ROUTE_PATHS: Record<PanelId, string> = {
  account: "/account",
  seller: "/seller",
  seller_new: "/seller/products/new",
  vendor_staff: "/vendor-staff",
  manager: "/manager",
  support: "/support",
  admin: "/admin",
};

/* -------------------------------------------------------------------------- */
/* Permission Matrix                                                          */
/* -------------------------------------------------------------------------- */

export const PERMISSIONS = [
  // Storefront & buyer account
  "storefront:browse",
  "account:manage",
  "order:own:read",
  "wishlist:manage",
  // Seller owner (workshop owner)
  "seller:panel",
  "seller:products:create",
  "seller:products:manage",
  "seller:inventory:update",
  "seller:staff:manage",
  "seller:orders:read",
  // Vendor staff (People of the Vendor, scoped to assigned seller_id)
  "vendor_staff:panel",
  "inventory:update:assigned_seller",
  // Operations & Catalog Manager
  "manager:panel",
  "products:moderate",
  "products:read:all",
  "orders:read:all",
  // Support Desk
  "support:panel",
  "support:inbox:read",
  // Super Admin
  "admin:panel",
  "users:role:manage",
  "staff:manage:all",
  "audit:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const CUSTOMER_PERMISSIONS: readonly Permission[] = [
  "storefront:browse",
  "account:manage",
  "order:own:read",
  "wishlist:manage",
];

export const ROLE_PERMISSIONS: Record<HaatRole, readonly Permission[]> = {
  customer: [...CUSTOMER_PERMISSIONS],
  seller: [
    ...CUSTOMER_PERMISSIONS,
    "seller:panel",
    "seller:products:create",
    "seller:products:manage",
    "seller:inventory:update",
    "seller:staff:manage",
    "seller:orders:read",
  ],
  vendor_staff: [
    ...CUSTOMER_PERMISSIONS,
    "vendor_staff:panel",
    "inventory:update:assigned_seller",
  ],
  manager: [
    ...CUSTOMER_PERMISSIONS,
    "manager:panel",
    "products:moderate",
    "products:read:all",
    "orders:read:all",
  ],
  support: [
    ...CUSTOMER_PERMISSIONS,
    "support:panel",
    "orders:read:all",
    "support:inbox:read",
  ],
  admin: [...PERMISSIONS],
};

export function getRolePermissions(role: HaatRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function hasPermission(
  role: HaatRole | string | null | undefined,
  permission: Permission
): boolean {
  if (!isHaatRole(role)) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasAnyPermission(
  role: HaatRole | string | null | undefined,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

/** Returns the role's panel landing route, defaulting to /account for guests. */
export function getPanelRouteForRole(
  role: HaatRole | string | null | undefined
): string {
  return isHaatRole(role) ? ROLE_PANEL_ROUTES[role] : ROLE_PANEL_ROUTES.customer;
}

export function canAccessPanel(
  role: HaatRole | string | null | undefined,
  panel: PanelId
): boolean {
  if (!isHaatRole(role)) return false;
  return PANEL_ACCESS[panel].includes(role);
}

export function getAllowedPanelRoutes(
  role: HaatRole | string | null | undefined
): string[] {
  if (!isHaatRole(role)) return [];
  return PANEL_IDS.filter((panel) => canAccessPanel(role, panel)).map(
    (panel) => PANEL_ROUTE_PATHS[panel]
  );
}

/** Strip `/en` or `/bn` prefix from a pathname. */
export function stripLocalePrefix(pathname: string): string {
  const stripped = pathname.replace(/^\/(?:en|bn)(?=\/|$)/, "");
  return stripped.length === 0 ? "/" : stripped;
}

const ROUTE_PANEL_RULES: ReadonlyArray<{
  prefix: string;
  panel: PanelId;
}> = [
  { prefix: "/seller/products/new", panel: "seller_new" },
  { prefix: "/seller", panel: "seller" },
  { prefix: "/vendor-staff", panel: "vendor_staff" },
  { prefix: "/manager", panel: "manager" },
  { prefix: "/support", panel: "support" },
  { prefix: "/admin", panel: "admin" },
];

/**
 * Pure route guard used by panel pages and tests. Non-guarded paths return true.
 * `/account` is open to all authenticated roles.
 */
export function canAccessPath(
  role: HaatRole | string | null | undefined,
  pathname: string
): boolean {
  const path = stripLocalePrefix(pathname);
  const rule = ROUTE_PANEL_RULES.find(
    (candidate) =>
      path === candidate.prefix || path.startsWith(`${candidate.prefix}/`)
  );
  if (!rule) return true;
  return canAccessPanel(role, rule.panel);
}

export function isStaffRole(role: HaatRole | string | null | undefined): boolean {
  return (
    role === "vendor_staff" ||
    role === "manager" ||
    role === "support" ||
    role === "admin"
  );
}

export function isElevatedRole(role: HaatRole | string | null | undefined): boolean {
  return role === "manager" || role === "support" || role === "admin";
}

/* -------------------------------------------------------------------------- */
/* Demo Personas (Isolated Demo Mode only)                                    */
/* -------------------------------------------------------------------------- */

export interface DemoPersona {
  role: HaatRole;
  email: string;
  nameEn: string;
  nameBn: string;
  panelRoute: string;
}

export const DEMO_PERSONAS: readonly DemoPersona[] = [
  {
    role: "customer",
    email: "ayesha@haat.demo",
    nameEn: "Ayesha Rahman (Buyer)",
    nameBn: "আয়েশা রহমান (ক্রেতা)",
    panelRoute: ROLE_PANEL_ROUTES.customer,
  },
  {
    role: "seller",
    email: "karim@haat.demo",
    nameEn: "Karim Mia (Workshop Owner)",
    nameBn: "করিম মিয়া (কর্মশালার মালিক)",
    panelRoute: ROLE_PANEL_ROUTES.seller,
  },
  {
    role: "vendor_staff",
    email: "rafiq@haat.demo",
    nameEn: "Rafiqul Islam (Vendor Staff)",
    nameBn: "রফিকুল ইসলাম (ভেন্ডর স্টাফ)",
    panelRoute: ROLE_PANEL_ROUTES.vendor_staff,
  },
  {
    role: "manager",
    email: "nadia@haat.demo",
    nameEn: "Nadia Chowdhury (Operations Manager)",
    nameBn: "নাদিয়া চৌধুরী (অপারেশন ম্যানেজার)",
    panelRoute: ROLE_PANEL_ROUTES.manager,
  },
  {
    role: "support",
    email: "tariq@haat.demo",
    nameEn: "Tariq Hasan (Support Agent)",
    nameBn: "তারিক হাসান (সাপোর্ট এজেন্ট)",
    panelRoute: ROLE_PANEL_ROUTES.support,
  },
  {
    role: "admin",
    email: "admin@haat.demo",
    nameEn: "Dhaka Operations Admin (Super Admin)",
    nameBn: "ঢাকা অপারেশনস অ্যাডমিন (সুপার অ্যাডমিন)",
    panelRoute: ROLE_PANEL_ROUTES.admin,
  },
] as const;

export const DEMO_PERSONA_EMAILS: readonly string[] = DEMO_PERSONAS.map(
  (persona) => persona.email
);

export function getDemoPersonaByRole(role: HaatRole): DemoPersona | undefined {
  return DEMO_PERSONAS.find((persona) => persona.role === role);
}

export function getDemoPersonaByEmail(email: string): DemoPersona | undefined {
  const normalized = email.trim().toLowerCase();
  return DEMO_PERSONAS.find(
    (persona) => persona.email.toLowerCase() === normalized
  );
}
