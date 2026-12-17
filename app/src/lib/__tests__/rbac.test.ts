import { describe, it, expect } from "vitest";
import {
  DEMO_PERSONAS,
  HAAT_ROLES,
  PANEL_ACCESS,
  PANEL_IDS,
  PANEL_ROUTE_PATHS,
  PERMISSIONS,
  ROLE_PANEL_ROUTES,
  ROLE_PERMISSIONS,
  canAccessPanel,
  canAccessPath,
  getAllowedPanelRoutes,
  getDemoPersonaByEmail,
  getDemoPersonaByRole,
  getPanelRouteForRole,
  getRolePermissions,
  hasAnyPermission,
  hasPermission,
  isElevatedRole,
  isHaatRole,
  isStaffRole,
  stripLocalePrefix,
} from "../rbac";

describe("six-role RBAC matrix (DEC-002)", () => {
  it("defines exactly the six DEC-002 roles", () => {
    expect(HAAT_ROLES).toEqual([
      "customer",
      "seller",
      "vendor_staff",
      "manager",
      "support",
      "admin",
    ]);
    expect(HAAT_ROLES).toHaveLength(6);
    for (const role of HAAT_ROLES) {
      expect(isHaatRole(role)).toBe(true);
    }
    expect(isHaatRole("anon")).toBe(false);
    expect(isHaatRole("owner")).toBe(false);
    expect(isHaatRole(null)).toBe(false);
    expect(isHaatRole(undefined)).toBe(false);
  });

  it("keeps ROLE_PERMISSIONS aligned with the declared PERMISSIONS catalog", () => {
    const valid = new Set<string>(PERMISSIONS);
    for (const role of HAAT_ROLES) {
      for (const permission of ROLE_PERMISSIONS[role]) {
        expect(valid.has(permission)).toBe(true);
      }
      expect(getRolePermissions(role)).toEqual(ROLE_PERMISSIONS[role]);
    }
    const adminSet = new Set(ROLE_PERMISSIONS.admin);
    expect(adminSet.size).toBe(PERMISSIONS.length);
    for (const permission of PERMISSIONS) {
      expect(hasPermission("admin", permission)).toBe(true);
    }
  });

  it("grants customer only storefront and own-account capabilities", () => {
    expect(hasPermission("customer", "storefront:browse")).toBe(true);
    expect(hasPermission("customer", "account:manage")).toBe(true);
    expect(hasPermission("customer", "order:own:read")).toBe(true);
    expect(hasPermission("customer", "wishlist:manage")).toBe(true);
    expect(hasPermission("customer", "seller:products:create")).toBe(false);
    expect(hasPermission("customer", "inventory:update:assigned_seller")).toBe(false);
    expect(hasPermission("customer", "products:moderate")).toBe(false);
    expect(hasPermission("customer", "orders:read:all")).toBe(false);
    expect(hasPermission("customer", "support:inbox:read")).toBe(false);
    expect(hasPermission("customer", "users:role:manage")).toBe(false);
  });

  it("grants seller workshop publishing and inventory without staff-only powers", () => {
    expect(hasPermission("seller", "seller:products:create")).toBe(true);
    expect(hasPermission("seller", "seller:products:manage")).toBe(true);
    expect(hasPermission("seller", "seller:inventory:update")).toBe(true);
    expect(hasPermission("seller", "seller:staff:manage")).toBe(true);
    expect(hasPermission("seller", "seller:orders:read")).toBe(true);
    expect(hasPermission("seller", "products:moderate")).toBe(false);
    expect(hasPermission("seller", "orders:read:all")).toBe(false);
    expect(hasPermission("seller", "users:role:manage")).toBe(false);
    expect(hasPermission("seller", "admin:panel")).toBe(false);
  });

  it("grants vendor_staff scoped inventory editing only", () => {
    expect(hasPermission("vendor_staff", "vendor_staff:panel")).toBe(true);
    expect(
      hasPermission("vendor_staff", "inventory:update:assigned_seller")
    ).toBe(true);
    expect(hasPermission("vendor_staff", "seller:products:create")).toBe(false);
    expect(hasPermission("vendor_staff", "seller:inventory:update")).toBe(false);
    expect(hasPermission("vendor_staff", "products:moderate")).toBe(false);
    expect(hasPermission("vendor_staff", "orders:read:all")).toBe(false);
    expect(hasPermission("vendor_staff", "support:inbox:read")).toBe(false);
  });

  it("grants manager catalog moderation and order visibility, not admin or support inbox", () => {
    expect(hasPermission("manager", "manager:panel")).toBe(true);
    expect(hasPermission("manager", "products:moderate")).toBe(true);
    expect(hasPermission("manager", "products:read:all")).toBe(true);
    expect(hasPermission("manager", "orders:read:all")).toBe(true);
    expect(hasPermission("manager", "support:inbox:read")).toBe(false);
    expect(hasPermission("manager", "users:role:manage")).toBe(false);
    expect(hasPermission("manager", "admin:panel")).toBe(false);
  });

  it("grants support order lookup and dev inbox read-only, not moderation or role admin", () => {
    expect(hasPermission("support", "support:panel")).toBe(true);
    expect(hasPermission("support", "orders:read:all")).toBe(true);
    expect(hasPermission("support", "support:inbox:read")).toBe(true);
    expect(hasPermission("support", "products:moderate")).toBe(false);
    expect(hasPermission("support", "users:role:manage")).toBe(false);
    expect(hasPermission("support", "admin:panel")).toBe(false);
  });

  it("checks any-of permission sets safely", () => {
    expect(
      hasAnyPermission("manager", ["products:moderate", "users:role:manage"])
    ).toBe(true);
    expect(
      hasAnyPermission("support", ["products:moderate", "users:role:manage"])
    ).toBe(false);
    expect(hasAnyPermission(null, ["storefront:browse"])).toBe(false);
  });

  it("classifies staff and elevated roles", () => {
    expect(isStaffRole("customer")).toBe(false);
    expect(isStaffRole("seller")).toBe(false);
    expect(isStaffRole("vendor_staff")).toBe(true);
    expect(isStaffRole("manager")).toBe(true);
    expect(isStaffRole("support")).toBe(true);
    expect(isStaffRole("admin")).toBe(true);
    expect(isElevatedRole("manager")).toBe(true);
    expect(isElevatedRole("support")).toBe(true);
    expect(isElevatedRole("admin")).toBe(true);
    expect(isElevatedRole("vendor_staff")).toBe(false);
    expect(isElevatedRole("seller")).toBe(false);
  });
});

describe("role panels and route guards", () => {
  it("maps each role to its DEC-002 landing panel", () => {
    expect(ROLE_PANEL_ROUTES).toEqual({
      customer: "/account",
      seller: "/seller",
      vendor_staff: "/vendor-staff",
      manager: "/manager",
      support: "/support",
      admin: "/admin",
    });
    for (const role of HAAT_ROLES) {
      expect(getPanelRouteForRole(role)).toBe(ROLE_PANEL_ROUTES[role]);
    }
    expect(getPanelRouteForRole(null)).toBe("/account");
    expect(getPanelRouteForRole("unknown")).toBe("/account");
  });

  it("gives admin access to every panel and restricts each panel to its role", () => {
    for (const panel of PANEL_IDS) {
      expect(canAccessPanel("admin", panel)).toBe(true);
    }
    expect(canAccessPanel("customer", "seller")).toBe(false);
    expect(canAccessPanel("seller", "seller")).toBe(true);
    expect(canAccessPanel("seller", "vendor_staff")).toBe(false);
    expect(canAccessPanel("vendor_staff", "vendor_staff")).toBe(true);
    expect(canAccessPanel("vendor_staff", "seller")).toBe(false);
    expect(canAccessPanel("manager", "manager")).toBe(true);
    expect(canAccessPanel("manager", "admin")).toBe(false);
    expect(canAccessPanel("support", "support")).toBe(true);
    expect(canAccessPanel("support", "manager")).toBe(false);
    expect(canAccessPanel("admin", "admin")).toBe(true);
    expect(canAccessPanel(null, "account")).toBe(false);
  });

  it("lists allowed panel routes per role", () => {
    expect(getAllowedPanelRoutes("customer")).toEqual(["/account"]);
    expect(getAllowedPanelRoutes("seller")).toEqual([
      "/account",
      "/seller",
      "/seller/products/new",
    ]);
    expect(getAllowedPanelRoutes("vendor_staff")).toEqual([
      "/account",
      "/vendor-staff",
    ]);
    expect(getAllowedPanelRoutes("manager")).toEqual(["/account", "/manager"]);
    expect(getAllowedPanelRoutes("support")).toEqual(["/account", "/support"]);
    expect(getAllowedPanelRoutes("admin")).toEqual(
      PANEL_IDS.map((panel) => PANEL_ROUTE_PATHS[panel])
    );
    expect(getAllowedPanelRoutes(null)).toEqual([]);
  });

  it("guards localized paths for every role panel", () => {
    expect(stripLocalePrefix("/en/seller")).toBe("/seller");
    expect(stripLocalePrefix("/bn/vendor-staff")).toBe("/vendor-staff");
    expect(stripLocalePrefix("/bn")).toBe("/");
    expect(canAccessPath("seller", "/en/seller")).toBe(true);
    expect(canAccessPath("seller", "/bn/seller/products/new")).toBe(true);
    expect(canAccessPath("seller", "/en/manager")).toBe(false);
    expect(canAccessPath("vendor_staff", "/en/vendor-staff")).toBe(true);
    expect(canAccessPath("vendor_staff", "/bn/seller")).toBe(false);
    expect(canAccessPath("manager", "/bn/manager")).toBe(true);
    expect(canAccessPath("manager", "/en/support")).toBe(false);
    expect(canAccessPath("support", "/bn/support")).toBe(true);
    expect(canAccessPath("support", "/en/admin")).toBe(false);
    expect(canAccessPath("admin", "/en/admin")).toBe(true);
    expect(canAccessPath("admin", "/bn/vendor-staff")).toBe(true);
    expect(canAccessPath("customer", "/en/manager")).toBe(false);
    expect(canAccessPath("customer", "/en/shop")).toBe(true);
    expect(canAccessPath("customer", "/en/products/tangail-kora")).toBe(true);
    expect(canAccessPath("customer", "/bn/makers")).toBe(true);
    expect(canAccessPath(null, "/en/shop")).toBe(true);
  });

  it("defines all six demo personas with unique roles, emails, and panel routes", () => {
    expect(DEMO_PERSONAS).toHaveLength(6);
    expect(new Set(DEMO_PERSONAS.map((p) => p.role)).size).toBe(6);
    expect(new Set(DEMO_PERSONAS.map((p) => p.email)).size).toBe(6);
    for (const persona of DEMO_PERSONAS) {
      expect(persona.panelRoute).toBe(ROLE_PANEL_ROUTES[persona.role]);
      expect(getDemoPersonaByRole(persona.role)?.email).toBe(persona.email);
      expect(getDemoPersonaByEmail(`  ${persona.email.toUpperCase()} `)?.role).toBe(
        persona.role
      );
    }
    expect(getDemoPersonaByRole("vendor_staff")?.email).toBe("rafiq@haat.demo");
    expect(getDemoPersonaByRole("manager")?.email).toBe("nadia@haat.demo");
    expect(getDemoPersonaByRole("support")?.email).toBe("tariq@haat.demo");
    expect(getDemoPersonaByEmail("unknown@example.com")).toBeUndefined();
    expect(PANEL_ACCESS.admin).toEqual(["admin"]);
  });
});
