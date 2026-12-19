import createMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function buildCsp(nonce: string, isPrivateRoute: boolean): string {
  if (isPrivateRoute) {
    return [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self' https://api.stripe.com https://sandbox.sslcommerz.com",
      "frame-src https://js.stripe.com https://hooks.stripe.com https://sandbox.sslcommerz.com",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self' https://sandbox.sslcommerz.com https://checkout.stripe.com",
    ].join("; ");
  }

  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co https://*.stripe.com",
    "media-src 'self' blob:",
    "font-src 'self'",
    "connect-src 'self' https://*.supabase.co https://api.stripe.com https://sandbox.sslcommerz.com https://us.i.posthog.com",
    "frame-src https://js.stripe.com https://hooks.stripe.com https://sandbox.sslcommerz.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://sandbox.sslcommerz.com https://checkout.stripe.com",
  ].join("; ");
}

function applySecurityHeaders(response: NextResponse, csp: string): NextResponse {
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(self), geolocation=(), payment=(self)"
  );
  response.headers.delete("x-powered-by");

  return response;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const normalizedPath = pathname.replace(/\/+/g, "/");
  const nonce = generateNonce();
  const isPrivateRoute =
    /^\/(?:(?:en|bn)\/)?(?:account|seller|admin|vendor-staff|manager|support|auth|checkout|developers)/.test(normalizedPath);
  const csp = buildCsp(nonce, isPrivateRoute);

  if (normalizedPath.startsWith("/api/")) {
    return applySecurityHeaders(NextResponse.next(), csp);
  }

  // Propagate both `x-nonce` and `content-security-policy` onto request headers BEFORE
  // invoking `intlMiddleware` so Next.js unpacks them into SSR `headers()` and auto-attaches
  // the matching nonce to all framework hydration & chunk `<script>` tags without leaking
  // internal `x-middleware-request-*` headers on HTTP responses.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const forwardedRequest = new NextRequest(request.url, {
    headers: requestHeaders,
    method: request.method,
  });

  const response = intlMiddleware(forwardedRequest);

  // Ensure override headers include x-nonce & content-security-policy for non-redirect responses
  if (!response.headers.has("location")) {
    const existingOverrides = (response.headers.get("x-middleware-override-headers") ?? "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    const merged = new Set([...existingOverrides, "x-nonce", "content-security-policy"]);
    response.headers.set("x-middleware-override-headers", Array.from(merged).join(","));
    response.headers.set("x-middleware-request-x-nonce", nonce);
    response.headers.set("x-middleware-request-content-security-policy", csp);
  }

  return applySecurityHeaders(response, csp);
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!_next/static|_next/image|favicon.ico|assets/|robots.txt|sitemap.xml|\\.well-known/|llms\\.txt).*)",
  ],
};
