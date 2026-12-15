import { describe, it, expect, afterAll } from "vitest";
import postgres from "postgres";

const RUN_INTEGRATION = Boolean(process.env.RUN_RLS_TESTS === "1" && process.env.DATABASE_URL);

const CUST_A = "11111111-1111-4111-8111-111111111111"; // Ayesha (customer)
const SELLER_A = "22222222-2222-4222-8222-222222222222"; // Karim (seller)
const ADMIN = "33333333-3333-4333-8333-333333333333"; // Dhaka Ops (admin)

describe.skipIf(!RUN_INTEGRATION)("SEC-05 PostgreSQL 16 Portable RLS Matrix", () => {
  const sql = postgres(process.env.DATABASE_URL ?? "postgresql://haat:haat_local_dev@localhost:5432/haat", {
    max: 3,
    prepare: false,
  });

  afterAll(async () => {
    await sql.end();
  });

  it("blocks haat_anon from reading private users, profiles, addresses, and server-only min_negotiable_price_paisa", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_anon`);
      const activeProducts = await tx.unsafe(`SELECT id, title_en, base_price_paisa FROM public.products`);
      expect(activeProducts.length).toBeGreaterThan(0);

      await expect(tx.unsafe(`SELECT * FROM public.addresses`)).rejects.toThrow(/permission denied/i);
      await expect(tx.unsafe(`SELECT * FROM public.users`)).rejects.toThrow(/permission denied/i);
      await expect(
        tx.unsafe(`SELECT min_negotiable_price_paisa FROM public.products`)
      ).rejects.toThrow(/permission denied/i);
    });
  });

  it("prevents cross-tenant address reads (sellerA sees 0 rows of custA addresses)", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${SELLER_A}', true)`);
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'seller', true)`);

      const leaked = await tx.unsafe(
        `SELECT * FROM public.addresses WHERE user_id = '${CUST_A}'`
      );
      expect(leaked.length).toBe(0);
    });
  });

  it("allows custA to read own address under haat_app", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${CUST_A}', true)`);
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'customer', true)`);

      const own = await tx.unsafe(`SELECT id, division, district FROM public.addresses`);
      expect(own.length).toBeGreaterThanOrEqual(1);
    });
  });

  it("blocks custA from escalating profiles.role to admin (column grant + trigger)", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${CUST_A}', true)`);
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'customer', true)`);

      await expect(
        tx.unsafe(`UPDATE public.profiles SET role = 'admin' WHERE id = '${CUST_A}'`)
      ).rejects.toThrow(/permission denied|Forbidden/i);
    });
  });

  it("blocks non-admin access to dev_email_inbox and grants admin access", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${CUST_A}', true)`);
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'customer', true)`);
      const custRows = await tx.unsafe(`SELECT * FROM public.dev_email_inbox`);
      expect(custRows.length).toBe(0);
    });

    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${ADMIN}', true)`);
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'admin', true)`);
      const adminRows = await tx.unsafe(`SELECT * FROM public.dev_email_inbox`);
      expect(adminRows.length).toBeGreaterThanOrEqual(1);
    });
  });
});
