-- =============================================================================
-- Haat Migration 0003: Idempotent Demo Macro Images & Banik Brass Attribution
-- Ensures existing Docker/Postgres volumes (which already applied 0002) receive
-- the 4 new macro weave/craft images and Banik Brass Workshop maker attribution.
-- Automatically gated by `db-bootstrap.mjs` (`demo_seed` filename guard).
-- =============================================================================

INSERT INTO public.users (id, email, password_hash, email_verified_at)
VALUES (
  '22222222-2222-4222-8222-222222222225',
  'banik@haat.demo',
  crypt('HaatDemo2026!', gen_salt('bf', 10)),
  now()
)
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.profiles (id, full_name, phone, role, locale, currency)
VALUES (
  '22222222-2222-4222-8222-222222222225',
  'Sukanta Banik (Banik Brass)',
  '+8801715445566',
  'seller',
  'bn',
  'BDT'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sellers (
  id, owner_id, name, name_bn, slug, region_en, region_bn, bio_en, bio_bn, status, rating_avg
)
VALUES (
  '54444444-4444-4444-8444-444444444444',
  '22222222-2222-4222-8222-222222222225',
  'Banik Brass Workshop',
  'বণিক কাঁসা-পিতল কর্মশালা',
  'banik-brass-dhamrai',
  'Dhamrai, Dhaka',
  'ধামরাই, ঢাকা',
  'Fourth-generation Dhamrai metalworkers keeping the 400-year-old lost-wax brass casting and hand-hammered patina craft alive.',
  'ধামরাইয়ের ৪০০ বছরের ঐতিহ্যবাহী মোম-ছাঁচ ও হাতে পেটানো কাঁসা-পিতলের কারিগর — চার প্রজন্ম ধরে।',
  'approved',
  4.91
)
ON CONFLICT (slug) DO NOTHING;

UPDATE public.products
SET seller_id = '54444444-4444-4444-8444-444444444444'
WHERE id = '95555555-5555-4555-8555-555555555555';

INSERT INTO public.product_images (id, product_id, url, alt_en, alt_bn, kind, position)
VALUES
  ('83333333-3333-4333-8333-333333333332', '93333333-3333-4333-8333-333333333333', '/assets/products/jessore-kantha-throw-macro.webp', 'Macro view of hand-stitched Jessore Nakshi Kantha cotton threadwork', 'যশোর নকশী কাঁথার সূক্ষ্ম হাতে সেলাইয়ের ক্লোজ-আপ', 'macro', 1),
  ('84444444-4444-4444-8444-444444444442', '94444444-4444-4444-8444-444444444444', '/assets/products/sylhet-tea-terracotta-macro.webp', 'Macro view of unglazed Dhamrai terracotta grain and orthodox tea leaves', 'ধামরাই পোড়ামাটি ও সিলেটের চা পাতার ক্লোজ-আপ', 'macro', 1),
  ('85555555-5555-4555-8555-555555555552', '95555555-5555-4555-8555-555555555555', '/assets/products/dhamrai-brass-lamp-macro.webp', 'Macro view of hand-hammered Dhamrai antique brass patina', 'ধামরাইয়ের হাতে পেটানো পিতলের কারুকাজের ক্লোজ-আপ', 'macro', 1),
  ('86666666-6666-4666-8666-666666666662', '96666666-6666-4666-8666-666666666666', '/assets/products/sundarbans-honey-jar-macro.webp', 'Macro view of raw golden Sundarbans Kholisha honey and neem wood dipper', 'সুন্দরবনের খাঁটি খলিশা মধু ও নিম কাঠের ডিপারের ক্লোজ-আপ', 'macro', 1)
ON CONFLICT (id) DO NOTHING;
