import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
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
      "font-src 'self' data: https://fonts.gstatic.com",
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
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://*.supabase.co https://api.stripe.com https://sandbox.sslcommerz.com https://us.i.posthog.com",
    "frame-src https://js.stripe.com https://hooks.stripe.com https://sandbox.sslcommerz.com",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https://sandbox.sslcommerz.com https://checkout.stripe.com",
  ].join("; ");
}

function applySecurityHeaders(
  response: NextResponse,
  pathname: string,
  nonce: string
): NextResponse {
  const isPrivateRoute =
    /^\/(?:(?:en|bn)\/)?(?:account|seller|admin|auth|checkout|developers)/.test(pathname);

  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  response.headers.set("Content-Security-Policy", buildCsp(nonce, isPrivateRoute));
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
  const nonce = generateNonce();

  if (pathname.startsWith("/api/")) {
    return applySecurityHeaders(NextResponse.next(), pathname, nonce);
  }

  const response = intlMiddleware(request);
  response.headers.set("x-middleware-request-x-nonce", nonce);
  return applySecurityHeaders(response, pathname, nonce);
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!_next/static|_next/image|favicon.ico|assets/|robots.txt|sitemap.xml).*)",
  ],
};
