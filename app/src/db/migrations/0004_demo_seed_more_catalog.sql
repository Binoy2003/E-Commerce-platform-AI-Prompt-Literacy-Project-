-- =============================================================================
-- Haat Migration 0004: Idempotent More Catalog (3 Categories + 6 Artisan Products)
-- Adds terracotta pottery, heritage jewelry, and artisanal leather categories
-- plus six Bangladeshi artisan products with bilingual copy, BDT paisa pricing,
-- variants/inventory, and both hero + macro product image rows.
-- Automatically gated by `db-bootstrap.mjs` (`demo_seed` filename guard).
-- =============================================================================

INSERT INTO public.categories (id, slug, name_en, name_bn, position)
VALUES
  ('c6666666-6666-4666-8666-666666666666', 'terracotta-pottery', 'Terracotta Pottery', 'পোড়ামাটি ও মৃৎশিল্প', 6),
  ('c7777777-7777-4777-8777-777777777777', 'heritage-jewelry', 'Heritage Jewelry', 'ঐতিহ্যবাহী অলংকার', 7),
  ('c8888888-8888-4888-8888-888888888888', 'artisanal-leather', 'Artisanal Leather', 'কারু চর্মশিল্প', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  id, seller_id, category_id, slug, title_en, title_bn,
  description_en, description_bn, craft_origin_en, craft_origin_bn,
  base_price_paisa, compare_at_paisa, min_negotiable_price_paisa, status,
  rating_avg, rating_count, is_featured
)
VALUES
  (
    '98888888-8888-4888-8888-888888888888',
    '51111111-1111-4111-8111-111111111111',
    'c1111111-1111-4111-8111-111111111111',
    'muslin-shawl',
    'Dhaka Handspun Muslin Cotton Shawl',
    'ঢাকাই হাতে কাটা মসলিন সুতির শাল',
    'Airy 300-count handspun Dhaka muslin shawl edged with a fine hand-rolled selvedge, woven by heritage weavers on traditional pit looms for cool summer evenings.',
    'ঢাকার ঐতিহ্যবাহী তাঁতিদের হাতে বোনা ৩০০-কাউন্ট মসলিন সুতির হালকা শাল — গরমের সন্ধ্যায় আরামদায়ক ও নিখুঁত পার্শ্ব-সেলাইসহ।',
    'Narayanganj, Dhaka',
    'নারায়ণগঞ্জ, ঢাকা',
    315000, 350000, 285000, 'active', 4.89, 24, true
  ),
  (
    '99999999-9999-4999-8999-999999999999',
    '52222222-2222-4222-8222-222222222222',
    'c6666666-6666-4666-8666-666666666666',
    'terracotta-tea-set',
    'Terracotta Hand-Thrown Tea Set (Kettle & 4 Cups)',
    'হাতে গড়া পোড়ামাটির চায়ের সেট (কেটলি ও ৪ কাপ)',
    'High-fired unglazed Dhamrai river-clay teapot with four matching handleless cups that keep Sylhet tea warm and mellow.',
    'ধামরাইয়ের নদীর মাটি দিয়ে হাতে গড়া ও ভাটিতে পোড়ানো কেটলি ও চারটি কাপ — সিলেটের চা অনেকক্ষণ গরম ও সুস্বাদু রাখে।',
    'Dhamrai, Dhaka',
    'ধামরাই, ঢাকা',
    145000, 165000, 130000, 'active', 4.87, 31, true
  ),
  (
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    '52222222-2222-4222-8222-222222222222',
    'c2222222-2222-4222-8222-222222222222',
    'nakshi-cushion-set',
    'Nakshi Kantha Embroidered Cushion Cover Set (2 Pieces)',
    'নকশী কাঁথা সেলাইয়ের কুশন কভার সেট (২টি)',
    'Pair of 16-inch hand-stitched kora cotton cushion covers featuring indigo and marigold running-stitch motifs from Jashore women artisans.',
    'যশোরের নারী শিল্পীদের হাতে সেলাই করা ১৬ ইঞ্চি কোরা সুতির দুইটি কুশন কভার — নীল ও গাঁদা রঙের নকশী ফোঁড়ের কাজ।',
    'Jhikargacha, Jashore',
    'ঝিকরগাছা, যশোর',
    125000, 145000, 110000, 'active', 4.93, 47, true
  ),
  (
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    '54444444-4444-4444-8444-444444444444',
    'c3333333-3333-4333-8333-333333333333',
    'kansa-thali-set',
    'Hand-Beaten Kansa Thali & Bowl Set (5 Pieces)',
    'হাতে পেটানো কাঁসার থালি ও বাটি সেট (৫ পিস)',
    'Traditional Dhamrai kansa brass dinner thali with four serving bowls, hand-hammered and finished with a food-safe tin lining.',
    'ধামরাইয়ের কারিগরদের হাতে পেটানো ঐতিহ্যবাহী কাঁসার থালি ও চারটি বাটি — খাবারের উপযোগী টিন প্রলেপসহ।',
    'Dhamrai, Dhaka',
    'ধামরাই, ঢাকা',
    385000, 440000, 350000, 'active', 4.94, 21, true
  ),
  (
    'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    '52222222-2222-4222-8222-222222222222',
    'c2222222-2222-4222-8222-222222222222',
    'shitalpati-mat',
    'Sylhet Hand-Braided Shitalpati Cooling Mat',
    'সিলেটের হাতে বোনা শীতলপাটি মাদুর',
    'Naturally cooling murta reed mat hand-braided in Sylhet with geometric green and natural motifs, ideal for summer floor seating.',
    'সিলেটের কারিগরদের হাতে বোনা প্রাকৃতিক শীতলপাটি — গরমে মেঝেতে বসার জন্য আরামদায়ক ও টেকসই।',
    'Jaintiapur, Sylhet',
    'জৈন্তাপুর, সিলেট',
    185000, NULL, 165000, 'active', 4.86, 18, true
  ),
  (
    'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    '52222222-2222-4222-8222-222222222222',
    'c8888888-8888-4888-8888-888888888888',
    'leather-satchel',
    'Artisanal Full-Grain Leather Satchel',
    'কারুশিল্পীদের তৈরি খাঁটি চামড়ার স্যাচেল',
    'Vegetable-tanned full-grain cowhide satchel hand-stitched in Hazaribagh, Dhaka with solid brass buckles and a padded 14-inch laptop sleeve.',
    'ঢাকার হাজারীবাগের কারিগরদের হাতে সেলাই করা উদ্ভিজ্জ-ট্যানড চামড়ার স্যাচেল — পিতলের বাকল ও ল্যাপটপ পকেটসহ।',
    'Hazaribagh, Dhaka',
    'হাজারীবাগ, ঢাকা',
    295000, 340000, 265000, 'active', 4.90, 28, true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_variants (id, product_id, sku, label_en, label_bn, options, price_paisa, compare_at_paisa)
VALUES
  ('e8888888-8888-4888-8888-888888888888', '98888888-8888-4888-8888-888888888888', 'HAAT-MSL-01', 'Handspun Muslin Shawl (200 × 70 cm)', 'হাতে বোনা মসলিন শাল (২০০ × ৭০ সেমি)', '{"size":"200x70cm"}', 315000, 350000),
  ('e9999999-9999-4999-8999-999999999999', '99999999-9999-4999-8999-999999999999', 'HAAT-TER-01', 'Kettle + 4 Terracotta Cups', 'কেটলি + ৪ পোড়ামাটির কাপ', '{"set":"5-piece"}', 145000, 165000),
  ('eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'HAAT-KNC-02', '2 Covers (16 × 16 in)', '২টি কভার (১৬ × ১৬ ইঞ্চি)', '{"set":"2-piece"}', 125000, 145000),
  ('ebbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'HAAT-KNS-05', 'Thali + 4 Bowls (5-piece)', 'থালি + ৪ বাটি (৫ পিস)', '{"set":"5-piece"}', 385000, 440000),
  ('eccccccc-cccc-4ccc-8ccc-cccccccccccc', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'HAAT-SHP-01', 'Single Mat (180 × 90 cm)', 'একটি মাদুর (১৮০ × ৯০ সেমি)', '{"size":"180x90cm"}', 185000, NULL),
  ('eddddddd-dddd-4ddd-8ddd-dddddddddddd', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'HAAT-LTH-01', 'Full-Grain Satchel (14-inch laptop)', 'ফুল-গ্রেইন স্যাচেল (১৪ ইঞ্চি ল্যাপটপ)', '{"size":"14-inch"}', 295000, 340000)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.inventory (variant_id, on_hand, reserved, low_stock_threshold)
VALUES
  ('e8888888-8888-4888-8888-888888888888', 9, 0, 3),
  ('e9999999-9999-4999-8999-999999999999', 14, 0, 4),
  ('eaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 16, 0, 4),
  ('ebbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 6, 0, 2),
  ('eccccccc-cccc-4ccc-8ccc-cccccccccccc', 12, 0, 3),
  ('eddddddd-dddd-4ddd-8ddd-dddddddddddd', 7, 0, 2)
ON CONFLICT (variant_id) DO NOTHING;

INSERT INTO public.product_images (id, product_id, url, kind, alt_en, alt_bn, position)
VALUES
  ('f8888888-8888-4888-8888-888888888881', '98888888-8888-4888-8888-888888888888', '/assets/products/muslin-shawl-hero.webp', 'hero', 'Handspun Dhaka muslin cotton shawl draped over a sunlit cane rail', 'রৌদ্রোজ্জ্বল বেতের রেলে ঝোলানো ঢাকাই মসলিন সুতির শাল', 0),
  ('f8888888-8888-4888-8888-888888888882', '98888888-8888-4888-8888-888888888888', '/assets/products/muslin-shawl-macro.webp', 'macro', 'Macro detail of fine handspun Dhaka muslin cotton weave', 'ঢাকাই মসলিন সুতির সূক্ষ্ম বুননের কাছের ছবি', 1),
  ('f9999999-9999-4999-8999-999999999991', '99999999-9999-4999-8999-999999999999', '/assets/products/terracotta-tea-set-hero.webp', 'hero', 'Hand-thrown Dhamrai terracotta teapot and four cups on a warm table', 'উষ্ণ টেবিলে ধামরাইয়ের হাতে গড়া পোড়ামাটির কেটলি ও চারটি কাপ', 0),
  ('f9999999-9999-4999-8999-999999999992', '99999999-9999-4999-8999-999999999999', '/assets/products/terracotta-tea-set-macro.webp', 'macro', 'Macro detail of matte kiln-fired Dhamrai terracotta clay texture', 'ধামরাইয়ের ভাটিতে পোড়ানো মাটির ম্যাট টেক্সচারের কাছের ছবি', 1),
  ('faaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '/assets/products/nakshi-cushion-set-hero.webp', 'hero', 'Pair of hand-stitched Nakshi Kantha cotton cushion covers on a linen sofa', 'লিনেন সোফায় রাখা হাতে সেলাই করা নকশী কাঁথা কুশন কভারের জোড়া', 0),
  ('faaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '/assets/products/nakshi-cushion-set-macro.webp', 'macro', 'Macro detail of indigo and marigold Nakshi Kantha running stitches', 'নীল ও গাঁদা রঙের নকশী কাঁথা ফোঁড়ের কাছের ছবি', 1),
  ('fbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '/assets/products/kansa-thali-set-hero.webp', 'hero', 'Hand-beaten Dhamrai kansa thali with four matching bowls on muslin cloth', 'মসলিনের ওপর রাখা হাতে পেটানো ধামরাইয়ের কাঁসার থালি ও চারটি বাটি', 0),
  ('fbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '/assets/products/kansa-thali-set-macro.webp', 'macro', 'Macro detail of hand-hammered kansa brass patina and rim', 'হাতে পেটানো কাঁসার পিতলের প্যাটিনা ও কিনারার কাছের ছবি', 1),
  ('fccccccc-cccc-4ccc-8ccc-ccccccccccc1', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '/assets/products/shitalpati-mat-hero.webp', 'hero', 'Sylhet hand-braided shitalpati cooling mat unrolled on a teak floor', 'সেগুন কাঠের মেঝেতে পাতা সিলেটের হাতে বোনা শীতলপাটি মাদুর', 0),
  ('fccccccc-cccc-4ccc-8ccc-ccccccccccc2', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '/assets/products/shitalpati-mat-macro.webp', 'macro', 'Macro detail of green and natural murta reed shitalpati braid', 'সবুজ ও প্রাকৃতিক মুর্তা বেতের শীতলপাটি বুননের কাছের ছবি', 1),
  ('fddddddd-dddd-4ddd-8ddd-ddddddddddd1', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '/assets/products/leather-satchel-hero.webp', 'hero', 'Artisanal full-grain leather satchel with brass buckles on a wooden bench', 'কাঠের বেঞ্চে পিতলের বাকলসহ কারুশিল্পীদের তৈরি চামড়ার স্যাচেল', 0),
  ('fddddddd-dddd-4ddd-8ddd-ddddddddddd2', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', '/assets/products/leather-satchel-macro.webp', 'macro', 'Macro detail of hand-stitched full-grain leather grain and brass hardware', 'হাতে সেলাই করা চামড়ার দানা ও পিতলের হার্ডওয়্যারের কাছের ছবি', 1)
ON CONFLICT (id) DO NOTHING;
