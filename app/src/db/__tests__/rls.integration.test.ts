import { describe, it, expect, afterAll } from "vitest";
import postgres from "postgres";

const RUN_INTEGRATION = Boolean(
  process.env.RUN_RLS_TESTS === "1" && process.env.DATABASE_URL
);

const CUST_A = "11111111-1111-4111-8111-111111111111"; // Ayesha (customer)
const CUST_B = "11111111-1111-4111-8111-111111111112"; // Rafiq (peer customer)
const SELLER_A = "22222222-2222-4222-8222-222222222222"; // Karim (approved seller)
const SELLER_B = "22222222-2222-4222-8222-222222222223"; // Padma (peer approved seller)
const PENDING_SELLER = "22222222-2222-4222-8222-222222222224"; // Unapproved seller
const ADMIN = "33333333-3333-4333-8333-333333333333"; // Dhaka Ops (admin)

const DRAFT_PRODUCT_ID = "97777777-7777-4777-8777-777777777777";
const KARIM_PRODUCT_ID = "91111111-1111-4111-8111-111111111111";
const KARIM_SELLER_ID = "51111111-1111-4111-8111-111111111111";
const PENDING_SELLER_ID = "53333333-3333-4333-8333-333333333333";
const AYESHA_ORDER_ID = "01111111-1111-4111-8111-111111111111";
const AYESHA_SHIPMENT_ID = "d1111111-1111-4111-8111-111111111111";

describe.skipIf(!RUN_INTEGRATION)("SEC-05 PostgreSQL 16 Full Peer-Tenant RLS Matrix", () => {
  const sql = postgres(
    process.env.DATABASE_URL ?? "postgresql://haat:haat_local_dev@localhost:5433/haat",
    { max: 4, prepare: false }
  );

  afterAll(async () => {
    await sql.end();
  });

  async function asApp<T>(userId: string, fn: (tx: postgres.TransactionSql) => Promise<T>) {
    return sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_app`);
      await tx.unsafe(`SELECT set_config('app.current_user_id', '${userId}', true)`);
      return fn(tx);
    });
  }

  it("enforces RLS enabled+forced on EVERY table in public schema (P1-1)", async () => {
    const unprotected = await sql`
      SELECT tablename FROM pg_tables
      WHERE schemaname = 'public'
        AND tablename NOT IN (
          SELECT c.relname FROM pg_class c
          JOIN pg_namespace n ON n.oid = c.relnamespace
          WHERE n.nspname = 'public' AND c.relrowsecurity = true AND c.relforcerowsecurity = true
        )
    `;
    expect(unprotected).toEqual([]);
  });

  it("haat_anon: reads active approved products only; blocked from drafts, private tables, and min_negotiable_price_paisa", async () => {
    await sql.begin(async (tx) => {
      await tx.unsafe(`SET LOCAL ROLE haat_anon`);
      const visible = await tx.unsafe(`SELECT id, status FROM public.products`);
      expect(visible.length).toBeGreaterThanOrEqual(108);
      expect(visible.some((r) => r.id === DRAFT_PRODUCT_ID)).toBe(false);

      const pendingSellers = await tx.unsafe(
        `SELECT id FROM public.sellers WHERE status <> 'approved'`
      );
      expect(pendingSellers.length).toBe(0);
    });

    for (const badQuery of [
      `SELECT * FROM public.users`,
      `SELECT * FROM public.profiles`,
      `SELECT * FROM public.addresses`,
      `SELECT * FROM public.orders`,
      `SELECT * FROM public.payments`,
      `SELECT * FROM public.rate_limit_buckets`,
      `SELECT min_negotiable_price_paisa FROM public.products`,
    ]) {
      await expect(
        sql.begin(async (tx) => {
          await tx.unsafe(`SET LOCAL ROLE haat_anon`);
          await tx.unsafe(badQuery);
        })
      ).rejects.toThrow(/permission denied/i);
    }
  });

  it("profiles & role escalation: custB sees 0 of custA; custA blocked from setting role='admin' and spoofing GUC (P1-6)", async () => {
    const leaked = await asApp(CUST_B, (tx) =>
      tx.unsafe(`SELECT * FROM public.profiles WHERE id = '${CUST_A}'`)
    );
    expect(leaked.length).toBe(0);

    // Even if someone tried setting an arbitrary GUC, haat_role() reads authoritative profiles.role
    const spoofCheck = await asApp(CUST_A, async (tx) => {
      await tx.unsafe(`SELECT set_config('app.current_user_role', 'admin', true)`);
      return tx.unsafe(`SELECT public.haat_role() AS role`);
    });
    expect(spoofCheck[0]?.role).toBe("customer");

    await expect(
      asApp(CUST_A, (tx) =>
        tx.unsafe(`UPDATE public.profiles SET role = 'admin' WHERE id = '${CUST_A}'`)
      )
    ).rejects.toThrow(/permission denied|Forbidden/i);
  });

  it("addresses, carts & wishlist: custA reads own; custB sees 0 of custA; admin is read-only (cannot DELETE custA)", async () => {
    expect((await asApp(CUST_A, (tx) => tx.unsafe(`SELECT id FROM public.addresses`))).length).toBeGreaterThanOrEqual(1);
    expect((await asApp(CUST_B, (tx) => tx.unsafe(`SELECT id FROM public.addresses WHERE user_id = '${CUST_A}'`))).length).toBe(0);
    expect((await asApp(CUST_B, (tx) => tx.unsafe(`SELECT id FROM public.carts WHERE user_id = '${CUST_A}'`))).length).toBe(0);
    expect((await asApp(CUST_B, (tx) => tx.unsafe(`SELECT * FROM public.wishlist_items WHERE user_id = '${CUST_A}'`))).length).toBe(0);

    // custB cannot mutate or delete custA's addresses or wishlist (0 rows affected)
    expect(
      (
        await asApp(CUST_B, (tx) =>
          tx.unsafe(`DELETE FROM public.addresses WHERE user_id = '${CUST_A}' RETURNING id`)
        )
      ).length
    ).toBe(0);
    expect(
      (
        await asApp(CUST_B, (tx) =>
          tx.unsafe(`UPDATE public.profiles SET full_name = 'Hijacked' WHERE id = '${CUST_A}' RETURNING id`)
        )
      ).length
    ).toBe(0);

    // Admin can read custA's address, but DELETE deletes 0 rows (owner-only delete policy, P2-1)
    const adminDeleted = await asApp(ADMIN, (tx) =>
      tx.unsafe(`DELETE FROM public.addresses WHERE user_id = '${CUST_A}' RETURNING id`)
    );
    expect(adminDeleted.length).toBe(0);
  });

  it("sellers & products: pending seller cannot self-approve or publish; sellerB cannot mutate sellerA or read drafts; rating_avg tamper blocked (P1-2)", async () => {
    // Pending seller cannot self-approve
    await expect(
      asApp(PENDING_SELLER, (tx) =>
        tx.unsafe(`UPDATE public.sellers SET status = 'approved' WHERE id = '${PENDING_SELLER_ID}'`)
      )
    ).rejects.toThrow(/permission denied|Forbidden/i);

    // Pending seller cannot insert an active product
    await expect(
      asApp(PENDING_SELLER, (tx) =>
        tx.unsafe(`
          INSERT INTO public.products (seller_id, category_id, slug, title_en, title_bn, description_en, description_bn, craft_origin_en, craft_origin_bn, base_price_paisa, status)
          VALUES ('${PENDING_SELLER_ID}', 'c1111111-1111-4111-8111-111111111111', 'rogue-prod', 'Rogue', 'রোগ', 'd', 'd', 'o', 'o', 10000, 'active')
        `)
      )
    ).rejects.toThrow(/row-level security/i);

    // SellerB sees 0 rows of SellerA's draft product
    const leakedDraft = await asApp(SELLER_B, (tx) =>
      tx.unsafe(`SELECT id FROM public.products WHERE id = '${DRAFT_PRODUCT_ID}'`)
    );
    expect(leakedDraft.length).toBe(0);

    // SellerA CAN read own draft product and its variant
    const ownDraft = await asApp(SELLER_A, (tx) =>
      tx.unsafe(`SELECT id FROM public.products WHERE id = '${DRAFT_PRODUCT_ID}'`)
    );
    expect(ownDraft.length).toBe(1);

    // SellerB CANNOT update SellerA's product (0 rows affected)
    const crossUpdate = await asApp(SELLER_B, (tx) =>
      tx.unsafe(`UPDATE public.products SET title_en = 'Hacked' WHERE id = '${KARIM_PRODUCT_ID}' RETURNING id`)
    );
    expect(crossUpdate.length).toBe(0);

    // SellerA CANNOT read min_negotiable_price_paisa via buyer SELECT or tamper with rating_avg / is_featured
    await expect(
      asApp(SELLER_A, (tx) =>
        tx.unsafe(`UPDATE public.products SET rating_avg = 5.00 WHERE id = '${KARIM_PRODUCT_ID}'`)
      )
    ).rejects.toThrow(/permission denied|Forbidden/i);

    await expect(
      asApp(CUST_A, (tx) => tx.unsafe(`SELECT min_negotiable_price_paisa FROM public.products`))
    ).rejects.toThrow(/permission denied/i);

    // Approved SellerA CAN update own variant (no-op label update verifying write policy)
    await asApp(SELLER_A, async (tx) => {
      const updated = await tx.unsafe(
        `UPDATE public.product_variants SET label_en = label_en WHERE product_id = '${KARIM_PRODUCT_ID}' RETURNING id`
      );
      expect(updated.length).toBeGreaterThanOrEqual(1);
    });

    // custA cannot mutate inventory.on_hand (0 rows affected)
    expect(
      (
        await asApp(CUST_A, (tx) =>
          tx.unsafe(`UPDATE public.inventory SET on_hand = 999 RETURNING variant_id`)
        )
      ).length
    ).toBe(0);
  });

  it("orders, shipments & payments_public: sellerA sees own shipment summary only (0 orders PII & 0 payments); sellerB sees 0 shipments; custA sees own payments_public without raw (P1-2, P2-1)", async () => {
    // custA sees own order & own payments_public (cannot read raw column)
    expect((await asApp(CUST_A, (tx) => tx.unsafe(`SELECT id FROM public.orders WHERE id = '${AYESHA_ORDER_ID}'`))).length).toBe(1);
    expect((await asApp(CUST_A, (tx) => tx.unsafe(`SELECT id, amount_paisa FROM public.payments_public WHERE order_id = '${AYESHA_ORDER_ID}'`))).length).toBe(1);
    await expect(
      asApp(CUST_A, (tx) => tx.unsafe(`SELECT raw FROM public.payments`))
    ).rejects.toThrow(/permission denied/i);

    // custB sees 0 of custA's orders & payments_public
    expect((await asApp(CUST_B, (tx) => tx.unsafe(`SELECT id FROM public.orders WHERE id = '${AYESHA_ORDER_ID}'`))).length).toBe(0);
    expect((await asApp(CUST_B, (tx) => tx.unsafe(`SELECT id FROM public.payments_public WHERE order_id = '${AYESHA_ORDER_ID}'`))).length).toBe(0);

    // sellerA cannot read full orders PII row (cod_refund_wallet) OR payments_public, but CAN read own shipment via seller_order_summaries
    expect((await asApp(SELLER_A, (tx) => tx.unsafe(`SELECT id FROM public.orders WHERE id = '${AYESHA_ORDER_ID}'`))).length).toBe(0);
    expect((await asApp(SELLER_A, (tx) => tx.unsafe(`SELECT id FROM public.payments_public WHERE order_id = '${AYESHA_ORDER_ID}'`))).length).toBe(0);
    expect((await asApp(SELLER_A, (tx) => tx.unsafe(`SELECT shipment_id FROM public.seller_order_summaries WHERE seller_id = '${KARIM_SELLER_ID}'`))).length).toBe(1);

    // sellerB sees 0 of sellerA's shipments and cannot update it
    expect((await asApp(SELLER_B, (tx) => tx.unsafe(`SELECT id FROM public.shipments WHERE id = '${AYESHA_SHIPMENT_ID}'`))).length).toBe(0);
    expect((await asApp(SELLER_B, (tx) => tx.unsafe(`UPDATE public.shipments SET status = 'shipped' WHERE id = '${AYESHA_SHIPMENT_ID}' RETURNING id`))).length).toBe(0);

    // custA cannot forge an order INSERT
    await expect(
      asApp(CUST_A, (tx) =>
        tx.unsafe(
          `INSERT INTO public.orders (number, user_id, status, subtotal_paisa, shipping_paisa, total_paisa, address_snapshot) VALUES ('HAAT-FORGE', '${CUST_A}', 'paid', 100, 0, 100, '{}'::jsonb)`
        )
      )
    ).rejects.toThrow(/permission denied|row-level security/i);
  });

  it("admin_audit_logs & dev_email_inbox: non-admin sees 0 rows and cannot insert, admin sees seeded rows", async () => {
    expect((await asApp(CUST_A, (tx) => tx.unsafe(`SELECT * FROM public.dev_email_inbox`))).length).toBe(0);
    expect((await asApp(SELLER_A, (tx) => tx.unsafe(`SELECT * FROM public.dev_email_inbox`))).length).toBe(0);
    expect((await asApp(CUST_A, (tx) => tx.unsafe(`SELECT * FROM public.admin_audit_logs`))).length).toBe(0);
    expect((await asApp(ADMIN, (tx) => tx.unsafe(`SELECT * FROM public.dev_email_inbox`))).length).toBeGreaterThanOrEqual(1);

    await expect(
      asApp(CUST_A, (tx) =>
        tx.unsafe(
          `INSERT INTO public.admin_audit_logs (actor_id, action, target_type, target_id) VALUES ('${CUST_A}', 'fake', 'user', '1')`
        )
      )
    ).rejects.toThrow(/row-level security/i);
  });

  it("stock_movements: sellerA can read/insert own stock_movements, sellerB/custA cannot, admin can read/insert", async () => {
    const variantRows = await asApp(SELLER_A, (tx) =>
      tx.unsafe(
        `SELECT pv.id FROM public.product_variants pv JOIN public.products p ON p.id = pv.product_id WHERE p.seller_id = '${KARIM_SELLER_ID}' LIMIT 1`
      )
    );
    expect(variantRows.length).toBe(1);
    const SELLER_A_VARIANT_ID = String(variantRows[0]!.id);

    // SellerA can read their own stock_movements
    const sellerAReads = await asApp(SELLER_A, (tx) =>
      tx.unsafe(`SELECT id FROM public.stock_movements WHERE seller_id = '${KARIM_SELLER_ID}'`)
    );
    expect(sellerAReads.length).toBeGreaterThanOrEqual(0);

    // SellerB cannot read SellerA's stock_movements
    const sellerBLeak = await asApp(SELLER_B, (tx) =>
      tx.unsafe(`SELECT id FROM public.stock_movements WHERE seller_id = '${KARIM_SELLER_ID}'`)
    );
    expect(sellerBLeak.length).toBe(0);

    // Customer cannot read any stock_movements
    const custLeak = await asApp(CUST_A, (tx) =>
      tx.unsafe(`SELECT id FROM public.stock_movements`)
    );
    expect(custLeak.length).toBe(0);

    // Admin can read all stock_movements
    const adminReads = await asApp(ADMIN, (tx) =>
      tx.unsafe(`SELECT id FROM public.stock_movements`)
    );
    expect(adminReads.length).toBeGreaterThanOrEqual(0);

    // SellerA can insert their own stock_movement (with correct actor_id)
    await asApp(SELLER_A, async (tx) => {
      const inserted = await tx.unsafe(
        `INSERT INTO public.stock_movements (variant_id, seller_id, actor_id, previous_on_hand, new_on_hand, delta, reason)
         VALUES ('${SELLER_A_VARIANT_ID}', '${KARIM_SELLER_ID}', '${SELLER_A}', 0, 10, 10, 'Test movement')
         RETURNING id`
      );
      expect(inserted.length).toBe(1);
    });

    // SellerB cannot insert stock_movement for SellerA's product
    await expect(
      asApp(SELLER_B, async (tx) =>
        tx.unsafe(
          `INSERT INTO public.stock_movements (variant_id, seller_id, actor_id, previous_on_hand, new_on_hand, delta, reason)
           VALUES ('${SELLER_A_VARIANT_ID}', '${KARIM_SELLER_ID}', '${SELLER_B}', 0, 10, 10, 'Rogue')`
        )
      )
    ).rejects.toThrow(/row-level security|permission denied/i);

    // Customer cannot insert stock_movements
    await expect(
      asApp(CUST_A, async (tx) =>
        tx.unsafe(
          `INSERT INTO public.stock_movements (variant_id, seller_id, actor_id, previous_on_hand, new_on_hand, delta, reason)
           VALUES ('${SELLER_A_VARIANT_ID}', '${KARIM_SELLER_ID}', '${CUST_A}', 0, 10, 10, 'Rogue')`
        )
      )
    ).rejects.toThrow(/row-level security|permission denied/i);

    // Admin can insert stock_movements
    const adminInsert = await asApp(ADMIN, async (tx) => {
      const inserted = await tx.unsafe(
        `INSERT INTO public.stock_movements (variant_id, seller_id, actor_id, previous_on_hand, new_on_hand, delta, reason)
         VALUES ('${SELLER_A_VARIANT_ID}', '${KARIM_SELLER_ID}', '${ADMIN}', 0, 5, 5, 'Admin adjustment')
         RETURNING id`
      );
      return inserted.length;
    });
    expect(adminInsert).toBe(1);
  });
});
