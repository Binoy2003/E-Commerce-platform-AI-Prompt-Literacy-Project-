import { describe, expect, it } from "vitest";
import { HAAT_ROLES } from "@/lib/rbac";
import {
  PORTAL_ALLOWED_ROLES,
  PORTAL_KEYS,
  PORTAL_LOGIN_ROUTES,
  PORTAL_OPTIONS,
  ROLE_TO_LOGIN_ROUTE,
  STAFF_PORTAL_KEYS,
  isPortalKey,
  isRoleAllowedForPortal,
} from "@/lib/portals";

describe("role-based portal isolation", () => {
  it("separates customer portal from the 6 staff/partner portals", () => {
    expect(STAFF_PORTAL_KEYS).not.toContain("customer");
    expect(STAFF_PORTAL_KEYS).toHaveLength(6);
    expect(PORTAL_KEYS).toHaveLength(7);
    expect(isPortalKey("customer")).toBe(true);
    expect(isPortalKey("admin")).toBe(true);
    expect(isPortalKey("unknown")).toBe(false);
  });

  it("maps every role and portal to a valid login route", () => {
    for (const key of PORTAL_KEYS) {
      expect(PORTAL_LOGIN_ROUTES[key]).toMatch(/^\/login/);
    }
    for (const role of HAAT_ROLES) {
      expect(ROLE_TO_LOGIN_ROUTE[role]).toMatch(/^\/login/);
    }
  });

  it("strictly rejects wrong-role logins on every isolated portal", () => {
    expect(isRoleAllowedForPortal("customer", "customer")).toBe(true);
    for (const role of HAAT_ROLES) {
      if (role !== "customer") {
        expect(isRoleAllowedForPortal(role, "customer")).toBe(false);
      }
    }

    expect(isRoleAllowedForPortal("customer", "admin")).toBe(false);
    expect(isRoleAllowedForPortal("seller", "admin")).toBe(false);
    expect(isRoleAllowedForPortal("manager", "admin")).toBe(false);
    expect(isRoleAllowedForPortal("admin", "admin")).toBe(true);

    expect(isRoleAllowedForPortal("seller", "advertiser")).toBe(true);
    expect(isRoleAllowedForPortal("manager", "advertiser")).toBe(true);
    expect(isRoleAllowedForPortal("admin", "advertiser")).toBe(true);
    expect(isRoleAllowedForPortal("customer", "advertiser")).toBe(false);
    expect(isRoleAllowedForPortal("support", "advertiser")).toBe(false);

    for (const portalKey of PORTAL_KEYS) {
      expect(PORTAL_ALLOWED_ROLES[portalKey].length).toBeGreaterThan(0);
    }
  });

  it("provides dedicated non-empty bilingual options for every portal", () => {
    for (const key of PORTAL_KEYS) {
      const options = PORTAL_OPTIONS[key];
      expect(options.length).toBeGreaterThan(0);
      for (const opt of options) {
        expect(opt.href.startsWith("/")).toBe(true);
        expect(opt.labelEn.length).toBeGreaterThan(0);
        expect(opt.labelBn.length).toBeGreaterThan(0);
      }
    }
  });
});
