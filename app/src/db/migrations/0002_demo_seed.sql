-- =============================================================================
-- Haat Migration 0002: Idempotent Bangladesh Demo Seed (ADR-008)
-- Includes peer tenants (custA/custB, sellerA/sellerB, pendingSeller, admin)
-- so automated SEC-05 RLS peer-isolation tests cover every actor cleanly.
-- =============================================================================

INSERT INTO public.users (id, email, password_hash, email_verified_at)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'ayesha@haat.demo', crypt('HaatDemo2026!', gen_salt('bf', 10)), now()),
  ('11111111-1111-4111-8111-111111111112', 'rafiq@haat.demo',  crypt('HaatDemo2026!', gen_salt('bf', 10)), now()),
  ('22222222-2222-4222-8222-222222222222', 'karim@haat.demo',  crypt('HaatDemo2026!', gen_salt('bf', 10)), now()),
  ('22222222-2222-4222-8222-222222222223', 'padma@haat.demo',  crypt('HaatDemo2026!', gen_salt('bf', 10)), now()),
  ('22222222-2222-4222-8222-222222222224', 'pending@haat.demo', crypt('HaatDemo2026!', gen_salt('bf', 10)), now()),
  ('33333333-3333-4333-8333-333333333333', 'admin@haat.demo',  crypt('HaatDemo2026!', gen_salt('bf', 10)), now())
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.profiles (id, full_name, phone, role, locale, currency)
VALUES
  ('11111111-1111-4111-8111-111111111111', 'Ayesha Rahman', '+8801711223344', 'customer', 'en', 'BDT'),
  ('11111111-1111-4111-8111-111111111112', 'Rafiqul Islam', '+8801711998877', 'customer', 'bn', 'BDT'),
  ('22222222-2222-4222-8222-222222222222', 'Karim Mia (Tangail Loom)', '+8801819334455', 'seller', 'bn', 'BDT'),
  ('22222222-2222-4222-8222-222222222223', 'Salma Begum (Padma Kantha)', '+8801919445566', 'seller', 'bn', 'BDT'),
  ('22222222-2222-4222-8222-222222222224', 'Pending Artisan', '+8801611223344', 'seller', 'en', 'BDT'),
  ('33333333-3333-4333-8333-333333333333', 'Dhaka Operations Admin', '+8801911000001', 'admin', 'en', 'BDT')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.addresses (id, user_id, label, recipient_name, phone, line1, division, district, upazila, postcode, country, is_default)
VALUES
  ('a1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'Home', 'Ayesha Rahman', '+8801711223344', 'House 18, Road 9/A, Dhanmondi', 'Dhaka', 'Dhaka', 'Dhanmondi', '1209', 'BD', true),
  ('a1111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111112', 'Home', 'Rafiqul Islam', '+8801711998877', 'House 4, Zindabazar Main Road', 'Sylhet', 'Sylhet', 'Sylhet Sadar', '3100', 'BD', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.sellers (id, owner_id, name, name_bn, slug, region_en, region_bn, bio_en, bio_bn, status, rating_avg)
VALUES
  (
    '51111111-1111-4111-8111-111111111111',
    '22222222-2222-4222-8222-222222222222',
    'Karim Handloom Collective',
    'করিম হ্যান্ডলুম কালেক্টিভ',
    'karim-handloom-tangail',
    'Delduar, Tangail',
    'দেলদুয়ার, টাঙ্গাইল',
    'Third-generation Jamdani and breathable kora cotton weavers using natural Bengal indigo and madder dyes.',
    'তিন প্রজন্মের জামদানি ও কোরা সুতির তাঁতি — প্রাকৃতিক নীল ও মঞ্জিষ্ঠা রঙে হাতে বোনা।',
    'approved',
    4.92
  ),
  (
    '52222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222223',
    'Padma Kantha Guild',
    'পদ্মা নকশী কাঁথা সংঘ',
    'padma-kantha-jessore',
    'Jhikargacha, Jashore',
    'ঝিকরগাছা, যশোর',
    '14 women artisans hand-stitching heirloom Nakshi Kantha throws, clayware pairings, and regional gifts.',
    'ঝিকরগাছার ১৪ জন নারী শিল্পীর হাতে সেলাই করা নকশী কাঁথা ও ঐতিহ্যবাহী কারুশিল্প।',
    'approved',
    4.95
  ),
  (
    '53333333-3333-4333-8333-333333333333',
    '22222222-2222-4222-8222-222222222224',
    'Unapproved Workshop',
    'অযাচাইকৃত কর্মশালা',
    'unapproved-workshop-demo',
    'Bogura',
    'বগুড়া',
    'Pending verification workshop used to test seller approval RLS boundaries.',
    'ভেরিফিকেশন অপেক্ষমাণ কর্মশালা।',
    'pending',
    0.00
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (id, slug, name_en, name_bn, position)
VALUES
  ('c1111111-1111-4111-8111-111111111111', 'handloom-jamdani', 'Handloom & Jamdani', 'তাঁত ও জামদানি', 1),
  ('c2222222-2222-4222-8222-222222222222', 'kantha-living', 'Kantha & Living', 'কাঁথা ও অন্দরসজ্জা', 2),
  ('c3333333-3333-4333-8333-333333333333', 'dhamrai-craft', 'Dhamrai Metal & Clay', 'ধামরাই কাঁসা ও মাটি', 3),
  ('c4444444-4444-4444-8444-444444444444', 'regional-pantry', 'Regional Pantry', 'আঞ্চলিক খাঁটি খাবার', 4),
  ('c5555555-5555-4555-8555-555555555555', 'festival-gifting', 'Festival Gifting', 'উৎসবের উপহার', 5)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (
  id, seller_id, category_id, slug, title_en, title_bn,
  description_en, description_bn, craft_origin_en, craft_origin_bn,
  base_price_paisa, compare_at_paisa, min_negotiable_price_paisa, status, rating_avg, rating_count, is_featured
)
VALUES
  (
    '91111111-1111-4111-8111-111111111111',
    '51111111-1111-4111-8111-111111111111',
    'c1111111-1111-4111-8111-111111111111',
    'tangail-kora-indigo-jamdani-saree',
    'Tangail Kora & Indigo Jamdani Saree',
    'টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি',
    'Handwoven over 14 days in Delduar, Tangail using 84-count unbleached kora cotton and natural Bengal indigo floral motifs. Feather-light for humid Dhaka summers.',
    'টাঙ্গাইলের দেলদুয়ারে ১৪ দিন ধরে ৮৪-কাউন্ট কোরা সুতি ও প্রাকৃতিক নীলে হাতে বোনা জামদানি। ঢাকার গরমে দারুণ আরামদায়ক।',
    'Delduar, Tangail',
    'দেলদুয়ার, টাঙ্গাইল',
    420000, 480000, 385000, 'active', 4.90, 42, true
  ),
  (
    '92222222-2222-4222-8222-222222222222',
    '51111111-1111-4111-8111-111111111111',
    'c1111111-1111-4111-8111-111111111111',
    'bengal-indigo-kantha-eid-panjabi',
    'Bengal Indigo Kantha-Stitch Eid Panjabi',
    'বেঙ্গল ইন্ডিগো নকশী কাঁথা ঈদ পাঞ্জাবি',
    'Breathable natural-dyed indigo handloom cotton Panjabi finished with terracotta and cream Nakshi Kantha running stitches along the collar and placket.',
    'প্রাকৃতিক নীল রঙের হাতে বোনা সুতি পাঞ্জাবি — গলা ও প্লেটে টেরাকোটা ও কোরা সুতার নিখুঁত নকশী কাঁথা কাজ।',
    'Tangail & Jashore',
    'টাঙ্গাইল ও যশোর',
    245000, NULL, 220000, 'active', 4.85, 29, true
  ),
  (
    '93333333-3333-4333-8333-333333333333',
    '52222222-2222-4222-8222-222222222222',
    'c2222222-2222-4222-8222-222222222222',
    'jessore-nakshi-kantha-cotton-throw',
    'Jessore Hand-Stitched Nakshi Kantha Throw',
    'যশোরের হাতে সেলাই নকশী কাঁথা থ্রো',
    'Three layers of soft washed kora cotton hand-quilted by 14 women artisans in Jhikargacha with indigo and terracotta botanical motifs.',
    'ঝিকরগাছার ১৪ জন নারী শিল্পীর হাতে সেলাই করা তিন স্তরের নরম কোরা সুতির নকশী কাঁথা।',
    'Jhikargacha, Jashore',
    'ঝিকরগাছা, যশোর',
    360000, 410000, 330000, 'active', 4.95, 37, true
  ),
  (
    '94444444-4444-4444-8444-444444444444',
    '52222222-2222-4222-8222-222222222222',
    'c3333333-3333-4333-8333-333333333333',
    'dhamrai-terracotta-sylhet-tea-set',
    'Dhamrai Terracotta Kettle & Sylhet Tea Pairing',
    'ধামরাই পোড়ামাটির কেটলি ও সিলেটের চা সেট',
    'Kiln-fired unglazed Dhamrai clay teapot and two earthen cups paired with 250g single-estate Sreemangal orthodox loose-leaf tea in a jute pouch.',
    'ধামরাইয়ের ভাটিতে পোড়ানো মাটির কেটলি ও দুটি কাপ, সাথে শ্রীমঙ্গলের খাঁটি ২৫০ গ্রাম অর্থোডক্স চা পাতা।',
    'Dhamrai & Sreemangal',
    'ধামরাই ও শ্রীমঙ্গল',
    165000, NULL, 150000, 'active', 4.88, 19, true
  ),
  (
    '95555555-5555-4555-8555-555555555555',
    '52222222-2222-4222-8222-222222222222',
    'c3333333-3333-4333-8333-333333333333',
    'dhamrai-lost-wax-brass-lamp',
    'Dhamrai Hand-Beaten Brass Table Lamp',
    'ধামরাই হাতে পেটানো পিতলের প্রদীপ',
    'Lost-wax cast and hand-hammered brass table lamp crafted by Dhamrai metalworkers, finished with a natural warm antique patina.',
    'ধামরাইয়ের ঐতিহ্যবাহী মোম-ছাঁচে তৈরি ও হাতে পেটানো পিতলের প্রদীপ।',
    'Dhamrai, Dhaka',
    'ধামরাই, ঢাকা',
    285000, NULL, 260000, 'active', 4.91, 14, true
  ),
  (
    '96666666-6666-4666-8666-666666666666',
    '51111111-1111-4111-8111-111111111111',
    'c4444444-4444-4444-8444-444444444444',
    'sundarbans-raw-kholisha-honey',
    'Sundarbans Raw Kholisha Wildflower Honey (500g)',
    'সুন্দরবনের খাঁটি খলিশা ফুলের মধু (৫০০ গ্রাম)',
    'Single-harvest unfiltered raw Kholisha flower honey gathered by licensed Satkhira mouwals, sealed in glass with hand-carved neem wood dipper.',
    'সাতক্ষীরার মৌয়ালদের সংগৃহীত খাঁটি প্রাকৃতিক খলিশা ফুলের মধু, সাথে নিম কাঠের হানি ডিপার।',
    'Shyamnagar, Satkhira',
    'শ্যামনগর, সাতক্ষীরা',
    115000, NULL, 105000, 'active', 4.96, 63, true
  ),
  (
    '97777777-7777-4777-8777-777777777777',
    '51111111-1111-4111-8111-111111111111',
    'c1111111-1111-4111-8111-111111111111',
    'karim-private-draft-muslin',
    'Unreleased Draft Muslin Sample',
    'অপ্রকাশিত খসড়া মসলিন নমুনা',
    'Draft product visible ONLY to owning seller Karim and Admin.',
    'শুধুমাত্র বিক্রেতা ও অ্যাডমিনের জন্য খসড়া।',
    'Delduar, Tangail',
    'দেলদুয়ার, টাঙ্গাইল',
    950000, NULL, 850000, 'draft', 0.00, 0, false
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_variants (id, product_id, sku, label_en, label_bn, options, price_paisa, compare_at_paisa)
VALUES
  ('71111111-1111-4111-8111-111111111111', '91111111-1111-4111-8111-111111111111', 'HAAT-JAM-01', '12 Haat + Unstitched Blouse Piece', '১২ হাত + ব্লাউজ পিস', '{"weave":"84-count cotton"}', 420000, 480000),
  ('72222222-2222-4222-8222-222222222222', '92222222-2222-4222-8222-222222222222', 'HAAT-PAN-M',  'Size 40 (M)', 'সাইজ ৪০ (এম)', '{"size":"40"}', 245000, NULL),
  ('72222222-2222-4222-8222-222222222223', '92222222-2222-4222-8222-222222222222', 'HAAT-PAN-L',  'Size 42 (L)', 'সাইজ ৪২ (এল)', '{"size":"42"}', 245000, NULL),
  ('72222222-2222-4222-8222-222222222224', '92222222-2222-4222-8222-222222222222', 'HAAT-PAN-XL', 'Size 44 (XL)', 'সাইজ ৪৪ (এক্সএল)', '{"size":"44"}', 255000, NULL),
  ('73333333-3333-4333-8333-333333333333', '93333333-3333-4333-8333-333333333333', 'HAAT-KAN-01', 'Throw (150 × 210 cm)', 'থ্রো (১৫০ × ২১০ সেমি)', '{"size":"Throw"}', 360000, 410000),
  ('74444444-4444-4444-8444-444444444444', '94444444-4444-4444-8444-444444444444', 'HAAT-TEA-01', 'Kettle + 2 Cups + 250g Tea', 'কেটলি + ২ কাপ + ২৫০ গ্রাম চা', '{"set":"3-piece"}', 165000, NULL),
  ('75555555-5555-4555-8555-555555555555', '95555555-5555-4555-8555-555555555555', 'HAAT-BRS-01', 'Table Size (22 cm)', 'টেবিল সাইজ (২২ সেমি)', '{"finish":"Antique Brass"}', 285000, NULL),
  ('76666666-6666-4666-8666-666666666666', '96666666-6666-4666-8666-666666666666', 'HAAT-HNY-500', '500g Glass Jar + Neem Dipper', '৫০০ গ্রাম জার + নিম ডিপার', '{"weight":"500g"}', 115000, NULL),
  ('77777777-7777-4777-8777-777777777777', '97777777-7777-4777-8777-777777777777', 'HAAT-DRF-01', 'Draft Sample', 'খসড়া নমুনা', '{"status":"draft"}', 950000, NULL)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO public.inventory (variant_id, on_hand, reserved, low_stock_threshold)
VALUES
  ('71111111-1111-4111-8111-111111111111', 6, 0, 2),
  ('72222222-2222-4222-8222-222222222222', 11, 0, 3),
  ('72222222-2222-4222-8222-222222222223', 2, 0, 3),
  ('72222222-2222-4222-8222-222222222224', 5, 0, 3),
  ('73333333-3333-4333-8333-333333333333', 4, 0, 2),
  ('74444444-4444-4444-8444-444444444444', 18, 0, 4),
  ('75555555-5555-4555-8555-555555555555', 3, 0, 2),
  ('76666666-6666-4666-8666-666666666666', 25, 0, 5),
  ('77777777-7777-4777-8777-777777777777', 1, 0, 1)
ON CONFLICT (variant_id) DO NOTHING;

INSERT INTO public.product_images (id, product_id, url, kind, alt_en, alt_bn, position)
VALUES
  ('81111111-1111-4111-8111-111111111111', '91111111-1111-4111-8111-111111111111', '/assets/products/jamdani-saree-hero.webp', 'hero', 'Handwoven kora and indigo Tangail Jamdani saree draped over teak rail', 'কাঠের রেলে ঝোলানো টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি', 0),
  ('81111111-1111-4111-8111-111111111112', '91111111-1111-4111-8111-111111111111', '/assets/products/jamdani-saree-macro.webp', 'macro', 'Extreme close-up of Tangail Jamdani hand-inlaid cotton weave', 'টাঙ্গাইল জামদানি কাপড়ের সূক্ষ্ম বুননের কাছের ছবি', 1),
  ('82222222-2222-4222-8222-222222222221', '92222222-2222-4222-8222-222222222222', '/assets/products/eid-panjabi-hero.webp', 'hero', 'Deep Bengal indigo cotton Panjabi with Nakshi Kantha collar embroidery', 'নকশী কাঁথা কাজের গাঢ় নীল সুতির ঈদ পাঞ্জাবি', 0),
  ('82222222-2222-4222-8222-222222222222', '92222222-2222-4222-8222-222222222222', '/assets/products/eid-panjabi-macro.webp', 'macro', 'Macro detail of cream and terracotta running stitches on indigo cotton', 'নীল সুতিতে ক্রিম ও টেরাকোটা নকশী কাঁথা ফোঁড়ের কাছের ছবি', 1),
  ('83333333-3333-4333-8333-333333333331', '93333333-3333-4333-8333-333333333333', '/assets/products/jessore-kantha-throw.webp', 'hero', 'Jessore Nakshi Kantha cotton throw draped on a cane chair', 'বেতের চেয়ারে রাখা যশোরের নকশী কাঁথা থ্রো', 0),
  ('83333333-3333-4333-8333-333333333332', '93333333-3333-4333-8333-333333333333', '/assets/products/jessore-kantha-throw-macro.webp', 'macro', 'Macro close-up of Jessore Nakshi Kantha hand-stitched motifs', 'যশোরের নকশী কাঁথা সেলাইয়ের কাছের ছবি', 1),
  ('84444444-4444-4444-8444-444444444441', '94444444-4444-4444-8444-444444444444', '/assets/products/sylhet-tea-terracotta.webp', 'hero', 'Dhamrai terracotta teapot and cup with steaming Sylhet tea', 'ধামরাইয়ের পোড়ামাটির কেটলি ও কাপে সিলেটের চা', 0),
  ('84444444-4444-4444-8444-444444444442', '94444444-4444-4444-8444-444444444444', '/assets/products/sylhet-tea-terracotta-macro.webp', 'macro', 'Macro detail of matte kiln-fired clay grain and Sreemangal tea leaves', 'পোড়ামাটির টেক্সচার ও শ্রীমঙ্গলের চা পাতার কাছের ছবি', 1),
  ('85555555-5555-4555-8555-555555555551', '95555555-5555-4555-8555-555555555555', '/assets/products/dhamrai-brass-lamp.webp', 'hero', 'Hand-beaten Dhamrai antique brass oil lamp on warm sand ledge', 'ধামরাইয়ের হাতে পেটানো পিতলের প্রদীপ', 0),
  ('85555555-5555-4555-8555-555555555552', '95555555-5555-4555-8555-555555555555', '/assets/products/dhamrai-brass-lamp-macro.webp', 'macro', 'Macro detail of hand-hammered Dhamrai brass surface patina', 'ধামরাইয়ের হাতে পেটানো পিতলের কারুকাজের কাছের ছবি', 1),
  ('86666666-6666-4666-8666-666666666661', '96666666-6666-4666-8666-666666666666', '/assets/products/sundarbans-honey-jar.webp', 'hero', 'Raw golden Sundarbans Kholisha honey jar with wooden dipper', 'সুন্দরবনের খাঁটি খলিশা মধুর কাঁচের জার', 0),
  ('86666666-6666-4666-8666-666666666662', '96666666-6666-4666-8666-666666666666', '/assets/products/sundarbans-honey-jar-macro.webp', 'macro', 'Macro detail of raw golden Sundarbans wildflower honey and wooden dipper', 'সুন্দরবনের খাঁটি মধু ও কাঠের ডিপারের কাছের ছবি', 1)
ON CONFLICT (id) DO NOTHING;

-- Seed sample cart, wishlist, order, shipment & payment for Ayesha (custA) to test peer RLS isolation
INSERT INTO public.carts (id, user_id)
VALUES ('f1111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.wishlist_items (user_id, product_id)
VALUES ('11111111-1111-4111-8111-111111111111', '91111111-1111-4111-8111-111111111111')
ON CONFLICT DO NOTHING;

INSERT INTO public.orders (
  id, number, user_id, status, currency, subtotal_paisa, shipping_paisa, discount_paisa, tax_paisa, total_paisa,
  address_snapshot, cod_refund_wallet, source
)
VALUES (
  '01111111-1111-4111-8111-111111111111',
  'HAAT-2026-0001',
  '11111111-1111-4111-8111-111111111111',
  'paid',
  'BDT',
  420000,
  0,
  0,
  0,
  420000,
  '{"division":"Dhaka","district":"Dhaka","upazila":"Dhanmondi"}'::jsonb,
  '{"provider":"bkash","number":"+8801711223344"}'::jsonb,
  'web'
)
ON CONFLICT (number) DO NOTHING;

INSERT INTO public.shipments (id, order_id, seller_id, status, courier, tracking_no, shipping_paisa)
VALUES (
  'd1111111-1111-4111-8111-111111111111',
  '01111111-1111-4111-8111-111111111111',
  '51111111-1111-4111-8111-111111111111',
  'processing',
  'Pathao',
  'PTH-BD-2026001',
  0
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.payments (id, order_id, provider, provider_ref, amount_paisa, status, raw)
VALUES (
  'b1111111-1111-4111-8111-111111111111',
  '01111111-1111-4111-8111-111111111111',
  'sslcommerz',
  'SSLCZ-DEMO-0001',
  420000,
  'succeeded',
  '{"secret_val_id":"internal_only_raw_payload"}'::jsonb
)
ON CONFLICT (provider, provider_ref) DO NOTHING;

INSERT INTO public.dev_email_inbox (id, to_email, subject, html_body)
VALUES
  (
    'e1111111-1111-4111-8111-111111111111',
    'ayesha@haat.demo',
    'Welcome to Haat (হাট) — Local Isolated Demo Ready',
    'Assalamu Alaikum Ayesha! Your isolated Docker demo inbox is live. All transactional emails are captured safely here when RESEND_API_KEY is unset.'
  )
ON CONFLICT (id) DO NOTHING;
