import { describe, expect, it } from "vitest";
import { buildLlmsTxt, buildUcpManifest } from "../agent-feed";

const RAW_HEX_RE = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/;
const SECRET_OR_PII_RE =
  /\b(?:password|passwd|secret|token|bearer|api[_-]?key|private[_-]?key)\b|[\w.+-]+@[\w-]+\.[\w.-]+|\+?8801[3-9]\d{8}/i;

describe("Agent-Ready Storefront helpers (agent-feed.ts)", () => {
  describe("buildUcpManifest", () => {
    it("returns the UCP discovery manifest with required fields", () => {
      const manifest = buildUcpManifest("https://haat.example.com");

      expect(manifest.name).toBe("Haat");
      expect(manifest.version).toBe("1.0");
      expect(manifest.currency).toBe("BDT");
      expect(manifest.locale).toEqual(["en", "bn"]);
      expect(manifest.capabilities).toEqual([
        "catalog_read",
        "search",
        "coupon_validate",
      ]);
      expect(manifest.endpoints).toEqual({
        feed: "https://haat.example.com/api/agent/v1/feed.json",
        products: "https://haat.example.com/api/agent/v1/products",
        searchSuggest: "https://haat.example.com/api/search/suggest",
      });
    });

    it("normalizes trailing slashes on the base URL", () => {
      const manifest = buildUcpManifest("https://haat.example.com///");

      expect(manifest.endpoints.feed).toBe(
        "https://haat.example.com/api/agent/v1/feed.json"
      );
      expect(manifest.endpoints.products).toBe(
        "https://haat.example.com/api/agent/v1/products"
      );
    });

    it("produces valid absolute URLs and JSON-serializable output", () => {
      const manifest = buildUcpManifest("http://localhost:3000");
      const parsed = JSON.parse(JSON.stringify(manifest)) as typeof manifest;

      for (const endpoint of Object.values(parsed.endpoints)) {
        const url = new URL(endpoint);
        expect(url.protocol).toBe("http:");
        expect(url.hostname).toBe("localhost");
      }
      expect(parsed).toEqual(manifest);
    });

    it("rejects empty or non-http(s) base URLs", () => {
      expect(() => buildUcpManifest("   ")).toThrow();
      expect(() => buildUcpManifest("javascript:alert(1)")).toThrow();
      expect(() => buildUcpManifest("not a url")).toThrow();
    });

    it("contains zero raw hex colors and no secrets/PII", () => {
      const serialized = JSON.stringify(
        buildUcpManifest("https://haat.example.com")
      );

      expect(serialized).not.toMatch(RAW_HEX_RE);
      expect(serialized).not.toMatch(SECRET_OR_PII_RE);
    });
  });

  describe("buildLlmsTxt", () => {
    const categories = [
      {
        slug: "handloom-jamdani",
        nameEn: "Handloom & Jamdani",
        nameBn: "তাঁত ও জামদানি",
      },
      {
        slug: "kantha-living",
        nameEn: "Kantha & Living",
        nameBn: "কাঁথা ও অন্দরসজ্জা",
      },
    ];

    it("describes Haat, categories, currency/delivery, and API links", () => {
      const text = buildLlmsTxt("https://haat.example.com", categories);

      expect(text).toContain("# Haat (হাট)");
      expect(text).toContain("**Handloom & Jamdani** (তাঁত ও জামদানি)");
      expect(text).toContain("slug: `handloom-jamdani`");
      expect(text).toContain("**Kantha & Living** (কাঁথা ও অন্দরসজ্জা)");
      expect(text).toContain("BDT");
      expect(text).toContain("Cash on Delivery");
      expect(text).toContain("Dhaka Metro 1–2 days (৳60)");
      expect(text).toContain("৳2,500");
      expect(text).toContain("https://haat.example.com/.well-known/ucp");
      expect(text).toContain(
        "https://haat.example.com/api/agent/v1/feed.json"
      );
      expect(text).toContain(
        "https://haat.example.com/api/agent/v1/products?q=<query>&category=<slug>&limit=<1-50>"
      );
      expect(text).toContain("https://haat.example.com/llms.txt");
    });

    it("emits valid URLs for every machine-readable endpoint", () => {
      const text = buildLlmsTxt("https://haat.example.com/", categories);
      const urls = text.match(/https?:\/\/[^\s<>]+/g) ?? [];

      expect(urls.length).toBeGreaterThanOrEqual(4);
      for (const raw of urls) {
        const cleaned = raw.replace(/[),.;]+$/, "");
        expect(() => new URL(cleaned)).not.toThrow();
        expect(cleaned.startsWith("https://haat.example.com/")).toBe(true);
      }
    });

    it("handles an empty category list without broken Markdown", () => {
      const text = buildLlmsTxt("https://haat.example.com", []);

      expect(text).toContain("## Craft categories");
      expect(text).toContain("browse the live product feed below");
      expect(text).not.toContain("undefined");
      expect(text).not.toContain("null");
    });

    it("sanitizes multiline category text to single-line Markdown items", () => {
      const text = buildLlmsTxt("https://haat.example.com", [
        {
          slug: "  Craft\nInjected  ",
          nameEn: "Line one\nline two",
          nameBn: "বাংলা",
        },
      ]);

      expect(text).toContain(
        "- **Line one line two** (বাংলা) — slug: `craft-injected`"
      );
      expect(text).not.toContain("line one\nline two");
    });

    it("contains zero raw hex colors and no secrets/PII", () => {
      const text = buildLlmsTxt("https://haat.example.com", categories);

      expect(text).not.toMatch(RAW_HEX_RE);
      expect(text).not.toMatch(SECRET_OR_PII_RE);
    });

    it("rejects invalid base URLs", () => {
      expect(() => buildLlmsTxt("", categories)).toThrow();
      expect(() => buildLlmsTxt("ftp://haat.example.com", categories)).toThrow();
    });
  });
});
