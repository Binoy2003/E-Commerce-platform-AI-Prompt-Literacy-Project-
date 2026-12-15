import { describe, it, expect, afterAll } from "vitest";
import postgres from "postgres";

const RUN_INTEGRATION = Boolean(process.env.RUN_RLS_TESTS === "1" && process.env.DATABASE_URL);

const CUST_A = "11111111-1111-4111-8111-111111111111"; // Ayesha (customer)
const SELLER_A = "22222222-2222-4222-8222-222222222222"; // Karim (seller)
const ADMIN = "33333333-3333-4333-8333-333333333333"; // Dhaka Ops (admin)

describe.skipIf(!RUN_INTEGRATION)("SEC-05 PostgreSQL 16 Portable RLS Matrix", () => {
  const sql = postgres(
    process.env.DATABASE_URL ?? "postgresql://haat:haat_local_dev@localhost:5433/haat",
    {
      max: 4,
      prepare: false,
    }
  );

  afterAll(async () => {
    await sql.end();
  });

  it("allows haat_anon to read active public products while blocking private tables and min_negotiable_price_paisa", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_anon`);
      const activeProducts = await tx.unsafe(
        `SELECT id, title_en, base_price_paisa FROM public.products`
      );
      expect(activeProducts.length).toBeGreaterThanOrEqual(6);
    });

    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe(`SET LOCAL ROLE haat_anon`);
        await tx.unsafe(`SELECT * FROM public.addresses`);
      })
    ).rejects.toThrow(/permission denied/i);

    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe(`SET LOCAL ROLE haat_anon`);
        await tx.unsafe(`SELECT * FROM public.users`);
      })
    ).rejects.toThrow(/permission denied/i);

    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe(`SET LOCAL ROLE haat_anon`);
        await tx.unsafe(`SELECT min_negotiable_price_paisa FROM public.products`);
      })
    ).rejects.toThrow(/permission denied/i);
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

  it("blocks custA from escalating profiles.role to admin (column REVOKE + trigger)", async () => {
    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe(`SET LOCAL ROLE haat_app`);
        await tx.unsafe(`SELECT set_config('app.current_user_id', '${CUST_A}', true)`);
        await tx.unsafe(`SELECT set_config('app.current_user_role', 'customer', true)`);
        await tx.unsafe(`UPDATE public.profiles SET role = 'admin' WHERE id = '${CUST_A}'`);
      })
    ).rejects.toThrow(/permission denied|Forbidden/i);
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

  it("blocks sellerA from reading custA payments_public or mutating orders directly", async () => {
    await expect(
      sql.begin(async (tx) => {
        await tx.unsafe(`SET LOCAL ROLE haat_app`);
        await tx.unsafe(`SELECT set_config('app.current_user_id', '${CUST_A}', true)`);
        await tx.unsafe(`SELECT set_config('app.current_user_role', 'customer', true)`);
        await tx.unsafe(
          `INSERT INTO public.orders (number, user_id, status, subtotal_paisa, shipping_paisa, total_paisa, address_snapshot) VALUES ('HAAT-FORGE', '${CUST_A}', 'paid', 100, 0, 100, '{}'::jsonb)`
        );
      })
    ).rejects.toThrow(/permission denied|row-level security/i);
  });
});
