# Local Demo Sign-In Credentials (All Roles)

> **LOCAL / ISOLATED DEMO ONLY.** These accounts are seeded by `0002_demo_seed.sql`, `0003_demo_seed_assets_and_makers.sql`, and `0006_rbac_multi_roles_and_staff.sql` for local development & grading (`mode: isolated_demo`). Never reuse these credentials in production.

- **Local base URL:** `http://localhost:3005`
- **Partner & Staff Portals hub:** `http://localhost:3005/en/portals`
- **Shared demo password (all seeded accounts):** `HaatDemo2026!`

## Role Accounts

| Role | Name | Email | Password | Login Portal | Dashboard |
|---|---|---|---|---|---|
| **Customer** | Ayesha Rahman | `ayesha@haat.demo` | `HaatDemo2026!` | `/en/login` | `/en/account` |
| **Seller** (Tangail Loom) | Karim Mia | `karim@haat.demo` | `HaatDemo2026!` | `/en/login/seller` | `/en/seller` |
| **Seller** (Padma Kantha) | Salma Begum | `padma@haat.demo` | `HaatDemo2026!` | `/en/login/seller` | `/en/seller` |
| **Seller** (Banik Brass) | Sukanta Banik | `banik@haat.demo` | `HaatDemo2026!` | `/en/login/seller` | `/en/seller` |
| **Seller** (Pending) | Pending Artisan | `pending@haat.demo` | `HaatDemo2026!` | `/en/login/seller` | `/en/seller` |
| **Advertiser** (uses Seller / Manager / Admin) | Karim Mia (or Nadia / Admin) | `karim@haat.demo` | `HaatDemo2026!` | `/en/login/advertiser` | `/en/ads` |
| **Vendor Staff** (assigned to Karim Loom) | Rafiqul Islam | `rafiq@haat.demo` | `HaatDemo2026!` | `/en/login/vendor-staff` | `/en/vendor-staff` |
| **Manager** (Operations) | Nadia Chowdhury | `nadia@haat.demo` | `HaatDemo2026!` | `/en/login/manager` | `/en/manager` |
| **Support Desk** | Tariq Hasan | `tariq@haat.demo` | `HaatDemo2026!` | `/en/login/support` | `/en/support` |
| **Admin** (Super Admin) | Dhaka Operations Admin | `admin@haat.demo` | `HaatDemo2026!` | `/en/login/admin` | `/en/admin` |

## Strict Portal Isolation Note

Each login page rejects accounts that do not match its role and displays a direct link to the account's own portal.
- `/en/login` accepts **only** `customer`.
- `/en/login/advertiser` accepts `seller`, `manager`, or `admin`.
- All other staff/partner portals accept **only** their exact matching role.
