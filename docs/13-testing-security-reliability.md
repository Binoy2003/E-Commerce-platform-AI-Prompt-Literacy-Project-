# 13 — Testing, Security & Reliability

## 1. Test pyramid

| Level | Tool | What | Target |
|---|---|---|---|
| Static | TypeScript strict, ESLint (+ boundaries, jsx-a11y), Prettier | Types, module boundaries, a11y lint | 0 errors in CI |
| Unit | Vitest | Pricing and totals, coupon rules, order state machine, ranker scoring, Zod schemas, cart merge | ≥ 80 % coverage on `src/modules` |
| Integration | Vitest + Supabase test DB | Server actions with RLS (customer cannot read another's order, seller sees only own shipments), webhook idempotency, stock reservation races | All RLS policies covered |
| End-to-end | Playwright (Chromium + mobile WebKit) | Critical journeys (below) | Green on every PR |
| Visual | Playwright screenshots | Key pages × light/dark × en/bn × mobile/desktop | No unreviewed diffs |
| Accessibility | @axe-core/playwright | Every e2e page | 0 critical/serious |
| Performance | Lighthouse CI, k6 | See [11](./11-benchmarking-plan.md) | Budgets enforced |
| AI evals | `evals/*` | Search, Concierge, visual search | Score ≥ thresholds; run nightly and on prompt changes |

### Critical e2e journeys

1. Guest browses → filters → adds 2 items from 2 sellers → checks out with a Stripe test card → sees order tracking.
2. User registers → verifies email (Inbucket/Mailpit in test) → saves an address → buys with SSLCommerz sandbox.
3. Buyer messages a seller from a PDP → seller replies in real time → buyer sees an unread badge clear.
4. Seller creates a product with AI-drafted listing → publishes → product appears in search.
5. Seller marks shipped → buyer timeline updates live.
6. Concierge: request a budget gift → approve cart diff → cart contains the items.
7. Admin approves a pending seller.
8. External agent script creates a checkout session → buyer approves → order created.

## 2. Security plan (OWASP Top 10, 2021 categories)

| Risk | Mitigation |
|---|---|
| A01 Broken access control | RLS on every table, role checks in middleware and actions, integration tests per policy, no IDs trusted from the client without an ownership check |
| A02 Cryptographic failures | Supabase Auth bcrypt hashing; HTTPS/HSTS; agent API keys stored as SHA-256 hashes; no card data stored (hosted payment fields) |
| A03 Injection | Drizzle parameterized queries; Zod validation; sanitized rich text (DOMPurify for seller descriptions) |
| A03 (LLM) Prompt injection | Untrusted-content delimiters, tool-scoped permissions, no payment tools, output rendered from DB data, red-team scenarios in the eval set |
| A04 Insecure design | Threat model for checkout and agent API; human-in-the-loop ADR-006 |
| A05 Security misconfiguration | Strict CSP (nonce-based), security headers, Supabase security advisor, env validation |
| A06 Vulnerable components | Dependabot, `pnpm audit` in CI, SonarQube or CodeQL scan |
| A07 Auth failures | Rate limiting (Upstash or in-DB), email verification, secure cookies, session rotation |
| A08 Integrity failures | Webhook signature verification, idempotency keys, lockfile |
| A09 Logging failures | Sentry; audit log for admin actions and stock movements; no PII or secrets in logs |
| A10 SSRF | Image upload via signed Storage URLs only; no server-side fetching of arbitrary user URLs |

## 3. Reliability plan

| Concern | Plan |
|---|---|
| Error handling | `error.tsx` and `not-found.tsx` per route group; typed `Result` errors; user-friendly copy in en/bn; retry buttons |
| External failures | AI: timeouts, one retry with backoff, graceful fallback to keyword search ("Concierge is busy, here are search results"). Payments: webhook retries are idempotent, plus a reconciliation cron |
| Data backups | Supabase daily backups. Additionally, a weekly `pg_dump` via GitHub Action to an encrypted artifact. A **restore drill** documented in `docs/runbooks/restore.md` and performed once before submission |
| Availability | Vercel multi-region edge for static content; `/api/health`; uptime monitor with email alert |
| Inventory correctness | Reservation with TTL, `CHECK` constraints, `SELECT … FOR UPDATE` in checkout transactions, race-condition tests |
| Observability | Sentry traces on checkout and Concierge; PostHog dashboards; Concierge turn logs (latency, tokens, cost) |

## 4. CI pipeline (GitHub Actions)

```mermaid
flowchart LR
    A["push / PR"] --> B["install (pnpm, cached)"]
    B --> C["lint + typecheck"]
    C --> D["unit + integration"]
    D --> E["build"]
    E --> F["e2e + axe + visual (preview URL)"]
    E --> G["Lighthouse CI (budgets)"]
    F --> H{"all green?"}
    G --> H
    H -->|yes| I["merge allowed → Vercel prod"]
```

Nightly: AI evals, k6 load test against the preview environment, `pnpm audit`, ZAP baseline against the preview.
