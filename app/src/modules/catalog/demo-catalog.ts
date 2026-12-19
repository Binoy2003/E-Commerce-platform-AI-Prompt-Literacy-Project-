import { EXPANDED_DEMO_PRODUCTS } from "./demo-catalog-expanded";

export interface DemoVariant {
  /** DB `product_variants.id` when the product was loaded from Postgres (absent in the static demo set). */
  variantId?: string;
  sku: string;
  labelEn: string;
  labelBn: string;
  options?: Record<string, string>;
  pricePaisa: number;
  stockCount: number;
}

export type DemoCategoryFilter = "all" | "fashion" | "home" | "craft";


export interface DemoCategory {
  id: string;
  slug: string;
  nameEn: string;
  nameBn: string;
  subtitleEn: string;
  subtitleBn: string;
  image: string;
  filter: DemoCategoryFilter;
}

export interface DemoProduct {
  id: string;
  slug: string;
  categoryKey: "fashion" | "home" | "craft";
  categorySlug: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  craftOriginEn: string;
  craftOriginBn: string;
  makerEn: string;
  makerBn: string;
  sellerSlug?: string;
  pricePaisa: number;
  compareAtPaisa?: number;
  rating: number;
  reviewCount: number;
  stockCount: number;
  heroImage: string;
  macroImage?: string;
  altEn: string;
  altBn: string;
  variants: DemoVariant[];
}

const SELLER_SLUG_BY_MAKER: Record<string, string> = {
  "Karim Handloom Collective": "karim-handloom-tangail",
  "Padma Kantha Guild": "padma-kantha-jessore",
  "Banik Brass Workshop": "banik-brass-dhamrai",
};

function withSellerSlug(product: DemoProduct): DemoProduct {
  return product.sellerSlug
    ? product
    : { ...product, sellerSlug: SELLER_SLUG_BY_MAKER[product.makerEn] };
}

const RAW_FLAGSHIP_PRODUCTS: DemoProduct[] = [
  {
    id: "91111111-1111-4111-8111-111111111111",
    slug: "tangail-kora-indigo-jamdani-saree",
    categoryKey: "fashion",
    categorySlug: "handloom-jamdani",
    titleEn: "Tangail Kora & Indigo Jamdani Saree",
    titleBn: "টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি",
    descriptionEn:
      "Handwoven over 14 days in Delduar, Tangail using 84-count unbleached kora cotton and natural Bengal indigo floral motifs. Feather-light for humid Dhaka summers.",
    descriptionBn:
      "টাঙ্গাইলের দেলদুয়ারে ১৪ দিন ধরে ৮৪-কাউন্ট কোরা সুতি ও প্রাকৃতিক নীলে হাতে বোনা জামদানি। ঢাকার গরমে দারুণ আরামদায়ক।",
    craftOriginEn: "Delduar, Tangail",
    craftOriginBn: "দেলদুয়ার, টাঙ্গাইল",
    makerEn: "Karim Handloom Collective",
    makerBn: "করিম হ্যান্ডলুম কালেক্টিভ",
    pricePaisa: 420_000,
    compareAtPaisa: 480_000,
    rating: 4.9,
    reviewCount: 42,
    stockCount: 29,
    heroImage: "/assets/products/jamdani-saree-hero.webp",
    macroImage: "/assets/products/jamdani-saree-macro.webp",
    altEn: "Handwoven kora and indigo Tangail Jamdani saree draped over teak rail",
    altBn: "কাঠের রেলে ঝোলানো টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি",
        variants: [
      { sku: "HAAT-JAM-01", labelEn: "12 Haat + Unstitched Blouse Piece", labelBn: "১২ হাত + ব্লাউজ পিস", options: {"weave": "84-count cotton"}, pricePaisa: 420000, stockCount: 6 },
      { sku: "HAAT-JAM-V2", labelEn: "Crimson-Gold Border", labelBn: "লাল-সোনালি পাড়", options: {"color": "Crimson-Gold"}, pricePaisa: 445000, stockCount: 7 },
      { sku: "HAAT-JAM-V4", labelEn: "Indigo-Ivory Border", labelBn: "নীল-আইভরি পাড়", options: {"color": "Indigo-Ivory"}, pricePaisa: 420000, stockCount: 11 },
      { sku: "HAAT-JAM-V6", labelEn: "Emerald-Brass Border", labelBn: "সবুজ-পিতল পাড়", options: {"color": "Emerald-Brass"}, pricePaisa: 455000, stockCount: 5 },
    ],
  },
  {
    id: "92222222-2222-4222-8222-222222222222",
    slug: "bengal-indigo-kantha-eid-panjabi",
    categoryKey: "fashion",
    categorySlug: "handloom-jamdani",
    titleEn: "Bengal Indigo Kantha-Stitch Eid Panjabi",
    titleBn: "বেঙ্গল ইন্ডিগো নকশী কাঁথা ঈদ পাঞ্জাবি",
    descriptionEn:
      "Breathable natural-dyed indigo handloom cotton Panjabi finished with terracotta and cream Nakshi Kantha running stitches along the collar and placket.",
    descriptionBn:
      "প্রাকৃতিক নীল রঙের হাতে বোনা সুতি পাঞ্জাবি — গলা ও প্লেটে টেরাকোটা ও কোরা সুতার নিখুঁত নকশী কাঁথা কাজ।",
    craftOriginEn: "Tangail & Jashore",
    craftOriginBn: "টাঙ্গাইল ও যশোর",
    makerEn: "Karim Handloom Collective",
    makerBn: "করিম হ্যান্ডলুম কালেক্টিভ",
    pricePaisa: 245_000,
    rating: 4.85,
    reviewCount: 29,
    stockCount: 27,
    heroImage: "/assets/products/eid-panjabi-hero.webp",
    macroImage: "/assets/products/eid-panjabi-macro.webp",
    altEn: "Deep Bengal indigo cotton Panjabi with Nakshi Kantha collar embroidery",
    altBn: "নকশী কাঁথা কাজের গাঢ় নীল সুতির ঈদ পাঞ্জাবি",
        variants: [
      { sku: "HAAT-PAN-L", labelEn: "Size 42 (L)", labelBn: "সাইজ ৪২ (এল)", options: {"size": "42"}, pricePaisa: 245000, stockCount: 2 },
      { sku: "HAAT-PAN-M", labelEn: "Size 40 (M)", labelBn: "সাইজ ৪০ (এম)", options: {"size": "40"}, pricePaisa: 245000, stockCount: 11 },
      { sku: "HAAT-PAN-XL", labelEn: "Size 44 (XL)", labelBn: "সাইজ ৪৪ (এক্সএল)", options: {"size": "44"}, pricePaisa: 255000, stockCount: 5 },
      { sku: "HAAT-PAN-V4", labelEn: "Size 38 (S)", labelBn: "সাইজ ৩৮ (এস)", options: {"size": "38"}, pricePaisa: 235000, stockCount: 9 },
    ],
  },
  {
    id: "93333333-3333-4333-8333-333333333333",
    slug: "jessore-nakshi-kantha-cotton-throw",
    categoryKey: "home",
    categorySlug: "kantha-living",
    titleEn: "Jessore Hand-Stitched Nakshi Kantha Throw",
    titleBn: "যশোরের হাতে সেলাই নকশী কাঁথা থ্রো",
    descriptionEn:
      "Three layers of soft washed kora cotton hand-quilted by 14 women artisans in Jhikargacha with indigo and terracotta botanical motifs.",
    descriptionBn:
      "ঝিকরগাছার ১৪ জন নারী শিল্পীর হাতে সেলাই করা তিন স্তরের নরম কোরা সুতির নকশী কাঁথা।",
    craftOriginEn: "Jhikargacha, Jashore",
    craftOriginBn: "ঝিকরগাছা, যশোর",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 360_000,
    compareAtPaisa: 410_000,
    rating: 4.95,
    reviewCount: 37,
    stockCount: 22,
    heroImage: "/assets/products/jessore-kantha-throw.webp",
    macroImage: "/assets/products/jessore-kantha-throw-macro.webp",
    altEn: "Jessore Nakshi Kantha cotton throw draped on a cane chair",
    altBn: "বেতের চেয়ারে রাখা যশোরের নকশী কাঁথা থ্রো",
        variants: [
      { sku: "HAAT-KAN-01", labelEn: "Throw (150 × 210 cm)", labelBn: "থ্রো (১৫০ × ২১০ সেমি)", options: {"size": "Throw"}, pricePaisa: 360000, stockCount: 4 },
      { sku: "HAAT-KAN-V2", labelEn: "Single (135 × 190 cm)", labelBn: "সিঙ্গেল (১৩৫ × ১৯০ সেমি)", options: {"size": "Single"}, pricePaisa: 306000, stockCount: 8 },
      { sku: "HAAT-KAN-V4", labelEn: "Queen (200 × 230 cm)", labelBn: "কুইন (২০০ × ২৩০ সেমি)", options: {"size": "Queen"}, pricePaisa: 450000, stockCount: 6 },
      { sku: "HAAT-KAN-V6", labelEn: "King (240 × 260 cm)", labelBn: "কিং (২৪০ × ২৬০ সেমি)", options: {"size": "King"}, pricePaisa: 533000, stockCount: 4 },
    ],
  },
  {
    id: "94444444-4444-4444-8444-444444444444",
    slug: "dhamrai-terracotta-sylhet-tea-set",
    categoryKey: "craft",
    categorySlug: "dhamrai-craft",
    titleEn: "Dhamrai Terracotta Kettle & Sylhet Tea Pairing",
    titleBn: "ধামরাই পোড়ামাটির কেটলি ও সিলেটের চা সেট",
    descriptionEn:
      "Kiln-fired unglazed Dhamrai clay teapot and two earthen cups paired with 250g single-estate Sreemangal orthodox loose-leaf tea in a jute pouch.",
    descriptionBn:
      "ধামরাইয়ের ভাটিতে পোড়ানো মাটির কেটলি ও দুটি কাপ, সাথে শ্রীমঙ্গলের খাঁটি ২৫০ গ্রাম অর্থোডক্স চা পাতা।",
    craftOriginEn: "Dhamrai & Sreemangal",
    craftOriginBn: "ধামরাই ও শ্রীমঙ্গল",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 165_000,
    rating: 4.88,
    reviewCount: 19,
    stockCount: 41,
    heroImage: "/assets/products/sylhet-tea-terracotta.webp",
    macroImage: "/assets/products/sylhet-tea-terracotta-macro.webp",
    altEn: "Dhamrai terracotta teapot and cup with steaming Sylhet tea",
    altBn: "ধামরাইয়ের পোড়ামাটির কেটলি ও কাপে সিলেটের চা",
        variants: [
      { sku: "HAAT-TEA-01", labelEn: "Kettle + 2 Cups + 250g Tea", labelBn: "কেটলি + ২ কাপ + ২৫০ গ্রাম চা", options: {"set": "3-piece"}, pricePaisa: 165000, stockCount: 18 },
      { sku: "HAAT-TEA-V2", labelEn: "Smoked Black Clay Finish", labelBn: "স্মোকড কালো মাটির ফিনিশ", options: {"finish": "Smoked Black Clay"}, pricePaisa: 180000, stockCount: 10 },
      { sku: "HAAT-TEA-V4", labelEn: "Hand-Glazed Rim Edition", labelBn: "হাতে গ্লেজ করা সংস্করণ", options: {"finish": "Hand-Glazed"}, pricePaisa: 190000, stockCount: 7 },
      { sku: "HAAT-TEA-V6", labelEn: "Gift-Boxed Edition", labelBn: "গিফট বক্স সংস্করণ", options: {"finish": "Natural Terracotta", "edition": "Gift-Boxed"}, pricePaisa: 200000, stockCount: 6 },
    ],
  },
  {
    id: "95555555-5555-4555-8555-555555555555",
    slug: "dhamrai-lost-wax-brass-lamp",
    categoryKey: "home",
    categorySlug: "dhamrai-craft",
    titleEn: "Dhamrai Hand-Beaten Brass Table Lamp",
    titleBn: "ধামরাই হাতে পেটানো পিতলের প্রদীপ",
    descriptionEn:
      "Lost-wax cast and hand-hammered brass table lamp crafted by Dhamrai metalworkers, finished with a natural warm antique patina.",
    descriptionBn:
      "ধামরাইয়ের ঐতিহ্যবাহী মোম-ছাঁচে তৈরি ও হাতে পেটানো পিতলের প্রদীপ।",
    craftOriginEn: "Dhamrai, Dhaka",
    craftOriginBn: "ধামরাই, ঢাকা",
    makerEn: "Banik Brass Workshop",
    makerBn: "বণিক কাঁসা-পিতল কর্মশালা",
    pricePaisa: 285_000,
    rating: 4.91,
    reviewCount: 14,
    stockCount: 29,
    heroImage: "/assets/products/dhamrai-brass-lamp.webp",
    macroImage: "/assets/products/dhamrai-brass-lamp-macro.webp",
    altEn: "Hand-beaten Dhamrai antique brass oil lamp on warm sand ledge",
    altBn: "ধামরাইয়ের হাতে পেটানো পিতলের প্রদীপ",
        variants: [
      { sku: "HAAT-BRS-01", labelEn: "Table Size (22 cm)", labelBn: "টেবিল সাইজ (২২ সেমি)", options: {"finish": "Antique Brass"}, pricePaisa: 285000, stockCount: 3 },
      { sku: "HAAT-BRS-V2", labelEn: "Burnished Gold Brass", labelBn: "পালিশ করা সোনালি পিতল", options: {"finish": "Burnished Brass"}, pricePaisa: 305000, stockCount: 9 },
      { sku: "HAAT-BRS-V4", labelEn: "Antique Smoked Brass", labelBn: "প্রাচীন স্মোকড পিতল", options: {"finish": "Antique Brass"}, pricePaisa: 285000, stockCount: 12 },
      { sku: "HAAT-BRS-V6", labelEn: "Gift-Boxed Heritage Edition", labelBn: "গিফট বক্স হেরিটেজ সংস্করণ", options: {"finish": "Antique Brass", "edition": "Gift-Boxed"}, pricePaisa: 325000, stockCount: 5 },
    ],
  },
  {
    id: "96666666-6666-4666-8666-666666666666",
    slug: "sundarbans-raw-kholisha-honey",
    categoryKey: "craft",
    categorySlug: "regional-pantry",
    titleEn: "Sundarbans Raw Kholisha Wildflower Honey (500g)",
    titleBn: "সুন্দরবনের খাঁটি খলিশা ফুলের মধু (৫০০ গ্রাম)",
    descriptionEn:
      "Single-harvest unfiltered raw Kholisha flower honey gathered by licensed Satkhira mouwals, sealed in glass with hand-carved neem wood dipper.",
    descriptionBn:
      "সাতক্ষীরার মৌয়ালদের সংগৃহীত খাঁটি প্রাকৃতিক খলিশা ফুলের মধু, সাথে নিম কাঠের হানি ডিপার।",
    craftOriginEn: "Shyamnagar, Satkhira",
    craftOriginBn: "শ্যামনগর, সাতক্ষীরা",
    makerEn: "Karim Handloom Collective",
    makerBn: "করিম হ্যান্ডলুম কালেক্টিভ",
    pricePaisa: 115_000,
    rating: 4.96,
    reviewCount: 63,
    stockCount: 69,
    heroImage: "/assets/products/sundarbans-honey-jar.webp",
    macroImage: "/assets/products/sundarbans-honey-jar-macro.webp",
    altEn: "Raw golden Sundarbans Kholisha honey jar with wooden dipper",
    altBn: "সুন্দরবনের খাঁটি খলিশা মধুর কাঁচের জার",
        variants: [
      { sku: "HAAT-HNY-500", labelEn: "500g Glass Jar + Neem Dipper", labelBn: "৫০০ গ্রাম জার + নিম ডিপার", options: {"weight": "500g"}, pricePaisa: 115000, stockCount: 25 },
      { sku: "HAAT-HNY-V2", labelEn: "250g Travel Jar/Pack", labelBn: "২৫০ গ্রাম জার/প্যাক", options: {"weight": "250g"}, pricePaisa: 67000, stockCount: 22 },
      { sku: "HAAT-HNY-V4", labelEn: "1kg Family Pack", labelBn: "১ কেজি পারিবারিক প্যাক", options: {"weight": "1kg"}, pricePaisa: 216000, stockCount: 14 },
      { sku: "HAAT-HNY-V6", labelEn: "1kg Gift-Boxed Edition", labelBn: "১ কেজি গিফট বক্স সংস্করণ", options: {"weight": "1kg", "edition": "Gift-Boxed"}, pricePaisa: 239000, stockCount: 8 },
    ],
  },
  {
    id: "98888888-8888-4888-8888-888888888888",
    slug: "muslin-shawl",
    categoryKey: "fashion",
    categorySlug: "handloom-jamdani",
    titleEn: "Dhaka Handspun Muslin Cotton Shawl",
    titleBn: "ঢাকাই হাতে কাটা মসলিন সুতির শাল",
    descriptionEn:
      "Airy 300-count handspun Dhaka muslin shawl edged with a fine hand-rolled selvedge, woven by heritage weavers on traditional pit looms for cool summer evenings.",
    descriptionBn:
      "ঢাকার ঐতিহ্যবাহী তাঁতিদের হাতে বোনা ৩০০-কাউন্ট মসলিন সুতির হালকা শাল — গরমের সন্ধ্যায় আরামদায়ক ও নিখুঁত পার্শ্ব-সেলাইসহ।",
    craftOriginEn: "Narayanganj, Dhaka",
    craftOriginBn: "নারায়ণগঞ্জ, ঢাকা",
    makerEn: "Karim Handloom Collective",
    makerBn: "করিম হ্যান্ডলুম কালেক্টিভ",
    pricePaisa: 315_000,
    compareAtPaisa: 350_000,
    rating: 4.89,
    reviewCount: 24,
    stockCount: 33,
    heroImage: "/assets/products/muslin-shawl-hero.webp",
    macroImage: "/assets/products/muslin-shawl-macro.webp",
    altEn: "Handspun Dhaka muslin cotton shawl draped over a sunlit cane rail",
    altBn: "রৌদ্রোজ্জ্বল বেতের রেলে ঝোলানো ঢাকাই মসলিন সুতির শাল",
        variants: [
      { sku: "HAAT-MSL-01", labelEn: "Handspun Muslin Shawl (200 × 70 cm)", labelBn: "হাতে বোনা মসলিন শাল (২০০ × ৭০ সেমি)", options: {"size": "200x70cm"}, pricePaisa: 315000, stockCount: 9 },
      { sku: "HAAT-MSL-V2", labelEn: "Indigo-Ivory Weave", labelBn: "নীল-আইভরি বুনন", options: {"color": "Indigo-Ivory"}, pricePaisa: 315000, stockCount: 10 },
      { sku: "HAAT-MSL-V4", labelEn: "Crimson-Gold Border", labelBn: "লাল-সোনালি পাড়", options: {"color": "Crimson-Gold"}, pricePaisa: 330000, stockCount: 6 },
      { sku: "HAAT-MSL-V6", labelEn: "Emerald-Brass Border", labelBn: "সবুজ-পিতল পাড়", options: {"color": "Emerald-Brass"}, pricePaisa: 335000, stockCount: 8 },
    ],
  },
  {
    id: "99999999-9999-4999-8999-999999999999",
    slug: "terracotta-tea-set",
    categoryKey: "craft",
    categorySlug: "terracotta-pottery",
    titleEn: "Terracotta Hand-Thrown Tea Set (Kettle & 4 Cups)",
    titleBn: "হাতে গড়া পোড়ামাটির চায়ের সেট (কেটলি ও ৪ কাপ)",
    descriptionEn:
      "High-fired unglazed Dhamrai river-clay teapot with four matching handleless cups that keep Sylhet tea warm and mellow.",
    descriptionBn:
      "ধামরাইয়ের নদীর মাটি দিয়ে হাতে গড়া ও ভাটিতে পোড়ানো কেটলি ও চারটি কাপ — সিলেটের চা অনেকক্ষণ গরম ও সুস্বাদু রাখে।",
    craftOriginEn: "Dhamrai, Dhaka",
    craftOriginBn: "ধামরাই, ঢাকা",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 145_000,
    compareAtPaisa: 165_000,
    rating: 4.87,
    reviewCount: 31,
    stockCount: 39,
    heroImage: "/assets/products/terracotta-tea-set-hero.webp",
    macroImage: "/assets/products/terracotta-tea-set-macro.webp",
    altEn: "Hand-thrown Dhamrai terracotta teapot and four cups on a warm table",
    altBn: "উষ্ণ টেবিলে ধামরাইয়ের হাতে গড়া পোড়ামাটির কেটলি ও চারটি কাপ",
        variants: [
      { sku: "HAAT-TER-01", labelEn: "Kettle + 4 Terracotta Cups", labelBn: "কেটলি + ৪ পোড়ামাটির কাপ", options: {"set": "5-piece"}, pricePaisa: 145000, stockCount: 14 },
      { sku: "HAAT-TER-V2", labelEn: "Smoked Black Clay Finish", labelBn: "স্মোকড কালো মাটির ফিনিশ", options: {"finish": "Smoked Black Clay"}, pricePaisa: 157000, stockCount: 11 },
      { sku: "HAAT-TER-V4", labelEn: "Hand-Glazed Rim Finish", labelBn: "হাতে গ্লেজ করা কিনারা", options: {"finish": "Hand-Glazed"}, pricePaisa: 167000, stockCount: 8 },
      { sku: "HAAT-TER-V6", labelEn: "Gift-Boxed Artisan Edition", labelBn: "গিফট বক্স কারু সংস্করণ", options: {"finish": "Natural Kiln-Fired", "edition": "Gift-Boxed"}, pricePaisa: 175000, stockCount: 6 },
    ],
  },
  {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    slug: "nakshi-cushion-set",
    categoryKey: "home",
    categorySlug: "kantha-living",
    titleEn: "Nakshi Kantha Embroidered Cushion Cover Set (2 Pieces)",
    titleBn: "নকশী কাঁথা সেলাইয়ের কুশন কভার সেট (২টি)",
    descriptionEn:
      "Pair of 16-inch hand-stitched kora cotton cushion covers featuring indigo and marigold running-stitch motifs from Jashore women artisans.",
    descriptionBn:
      "যশোরের নারী শিল্পীদের হাতে সেলাই করা ১৬ ইঞ্চি কোরা সুতির দুইটি কুশন কভার — নীল ও গাঁদা রঙের নকশী ফোঁড়ের কাজ।",
    craftOriginEn: "Jhikargacha, Jashore",
    craftOriginBn: "ঝিকরগাছা, যশোর",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 125_000,
    compareAtPaisa: 145_000,
    rating: 4.93,
    reviewCount: 47,
    stockCount: 45,
    heroImage: "/assets/products/nakshi-cushion-set-hero.webp",
    macroImage: "/assets/products/nakshi-cushion-set-macro.webp",
    altEn: "Pair of hand-stitched Nakshi Kantha cotton cushion covers on a linen sofa",
    altBn: "লিনেন সোফায় রাখা হাতে সেলাই করা নকশী কাঁথা কুশন কভারের জোড়া",
        variants: [
      { sku: "HAAT-KNC-02", labelEn: "2 Covers (16 × 16 in)", labelBn: "২টি কভার (১৬ × ১৬ ইঞ্চি)", options: {"set": "2-piece"}, pricePaisa: 125000, stockCount: 16 },
      { sku: "HAAT-KNC-V2", labelEn: "Single Cover (45 × 45 cm)", labelBn: "একটি কভার (৪৫ × ৪৫ সেমি)", options: {"size": "45x45cm"}, pricePaisa: 69000, stockCount: 14 },
      { sku: "HAAT-KNC-V4", labelEn: "Large Pair (50 × 50 cm)", labelBn: "বড় জোড়া (৫০ × ৫০ সেমি)", options: {"size": "50x50cm", "set": "2-piece"}, pricePaisa: 153000, stockCount: 9 },
      { sku: "HAAT-KNC-V6", labelEn: "Set of 4 Covers", labelBn: "৪টি কভারের সেট", options: {"set": "4-piece"}, pricePaisa: 235000, stockCount: 6 },
    ],
  },
  {
    id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    slug: "kansa-thali-set",
    categoryKey: "craft",
    categorySlug: "dhamrai-craft",
    titleEn: "Hand-Beaten Kansa Thali & Bowl Set (5 Pieces)",
    titleBn: "হাতে পেটানো কাঁসার থালি ও বাটি সেট (৫ পিস)",
    descriptionEn:
      "Traditional Dhamrai kansa brass dinner thali with four serving bowls, hand-hammered and finished with a food-safe tin lining.",
    descriptionBn:
      "ধামরাইয়ের কারিগরদের হাতে পেটানো ঐতিহ্যবাহী কাঁসার থালি ও চারটি বাটি — খাবারের উপযোগী টিন প্রলেপসহ।",
    craftOriginEn: "Dhamrai, Dhaka",
    craftOriginBn: "ধামরাই, ঢাকা",
    makerEn: "Banik Brass Workshop",
    makerBn: "বণিক কাঁসা-পিতল কর্মশালা",
    pricePaisa: 385_000,
    compareAtPaisa: 440_000,
    rating: 4.94,
    reviewCount: 21,
    stockCount: 30,
    heroImage: "/assets/products/kansa-thali-set-hero.webp",
    macroImage: "/assets/products/kansa-thali-set-macro.webp",
    altEn: "Hand-beaten Dhamrai kansa thali with four matching bowls on muslin cloth",
    altBn: "মসলিনের ওপর রাখা হাতে পেটানো ধামরাইয়ের কাঁসার থালি ও চারটি বাটি",
        variants: [
      { sku: "HAAT-KNS-05", labelEn: "Thali + 4 Bowls (5-piece)", labelBn: "থালি + ৪ বাটি (৫ পিস)", options: {"set": "5-piece"}, pricePaisa: 385000, stockCount: 6 },
      { sku: "HAAT-KNS-V2", labelEn: "Burnished Mirror Kansa", labelBn: "মিরর-পালিশ কাঁসা", options: {"finish": "Burnished Kansa"}, pricePaisa: 410000, stockCount: 8 },
      { sku: "HAAT-KNS-V4", labelEn: "Antique Hammered Patina", labelBn: "প্রাচীন হাতুড়ি-নকশা ফিনিশ", options: {"finish": "Antique Patina"}, pricePaisa: 385000, stockCount: 11 },
      { sku: "HAAT-KNS-V6", labelEn: "Gift-Boxed Velvet Edition", labelBn: "ভেলভেট গিফট বক্স সংস্করণ", options: {"finish": "Burnished Kansa", "edition": "Gift-Boxed"}, pricePaisa: 430000, stockCount: 5 },
    ],
  },
  {
    id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    slug: "shitalpati-mat",
    categoryKey: "home",
    categorySlug: "kantha-living",
    titleEn: "Sylhet Hand-Braided Shitalpati Cooling Mat",
    titleBn: "সিলেটের হাতে বোনা শীতলপাটি মাদুর",
    descriptionEn:
      "Naturally cooling murta reed mat hand-braided in Sylhet with geometric green and natural motifs, ideal for summer floor seating.",
    descriptionBn:
      "সিলেটের কারিগরদের হাতে বোনা প্রাকৃতিক শীতলপাটি — গরমে মেঝেতে বসার জন্য আরামদায়ক ও টেকসই।",
    craftOriginEn: "Jaintiapur, Sylhet",
    craftOriginBn: "জৈন্তাপুর, সিলেট",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 185_000,
    rating: 4.86,
    reviewCount: 18,
    stockCount: 34,
    heroImage: "/assets/products/shitalpati-mat-hero.webp",
    macroImage: "/assets/products/shitalpati-mat-macro.webp",
    altEn: "Sylhet hand-braided shitalpati cooling mat unrolled on a teak floor",
    altBn: "সেগুন কাঠের মেঝেতে পাতা সিলেটের হাতে বোনা শীতলপাটি মাদুর",
        variants: [
      { sku: "HAAT-SHP-01", labelEn: "Single Mat (180 × 90 cm)", labelBn: "একটি মাদুর (১৮০ × ৯০ সেমি)", options: {"size": "180x90cm"}, pricePaisa: 185000, stockCount: 12 },
      { sku: "HAAT-SHP-V2", labelEn: "Double (180 × 150 cm)", labelBn: "ডাবল (১৮০ × ১৫০ সেমি)", options: {"size": "Double"}, pricePaisa: 268000, stockCount: 7 },
      { sku: "HAAT-SHP-V4", labelEn: "Large Family (210 × 180 cm)", labelBn: "বড় পারিবারিক (২১০ × ১৮০ সেমি)", options: {"size": "Large"}, pricePaisa: 342000, stockCount: 5 },
      { sku: "HAAT-SHP-V6", labelEn: "Standard + Jute Carry Sleeve", labelBn: "স্ট্যান্ডার্ড + পাটের কভার", options: {"size": "Standard", "edition": "With Sleeve"}, pricePaisa: 210000, stockCount: 10 },
    ],
  },
  {
    id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    slug: "leather-satchel",
    categoryKey: "fashion",
    categorySlug: "artisanal-leather",
    titleEn: "Artisanal Full-Grain Leather Satchel",
    titleBn: "কারুশিল্পীদের তৈরি খাঁটি চামড়ার স্যাচেল",
    descriptionEn:
      "Vegetable-tanned full-grain cowhide satchel hand-stitched in Hazaribagh, Dhaka with solid brass buckles and a padded 14-inch laptop sleeve.",
    descriptionBn:
      "ঢাকার হাজারীবাগের কারিগরদের হাতে সেলাই করা উদ্ভিজ্জ-ট্যানড চামড়ার স্যাচেল — পিতলের বাকল ও ল্যাপটপ পকেটসহ।",
    craftOriginEn: "Hazaribagh, Dhaka",
    craftOriginBn: "হাজারীবাগ, ঢাকা",
    makerEn: "Padma Kantha Guild",
    makerBn: "পদ্মা নকশী কাঁথা সংঘ",
    pricePaisa: 295_000,
    compareAtPaisa: 340_000,
    rating: 4.9,
    reviewCount: 28,
    stockCount: 30,
    heroImage: "/assets/products/leather-satchel-hero.webp",
    macroImage: "/assets/products/leather-satchel-macro.webp",
    altEn: "Artisanal full-grain leather satchel with brass buckles on a wooden bench",
    altBn: "কাঠের বেঞ্চে পিতলের বাকলসহ কারুশিল্পীদের তৈরি চামড়ার স্যাচেল",
        variants: [
      { sku: "HAAT-LTH-01", labelEn: "Full-Grain Satchel (14-inch laptop)", labelBn: "ফুল-গ্রেইন স্যাচেল (১৪ ইঞ্চি ল্যাপটপ)", options: {"size": "14-inch"}, pricePaisa: 295000, stockCount: 7 },
      { sku: "HAAT-LTH-V2", labelEn: "Espresso Brown", labelBn: "এসপ্রেসো বাদামি", options: {"color": "espresso"}, pricePaisa: 295000, stockCount: 10 },
      { sku: "HAAT-LTH-V4", labelEn: "Jet Black", labelBn: "জেট কালো", options: {"color": "black"}, pricePaisa: 305000, stockCount: 8 },
      { sku: "HAAT-LTH-V6", labelEn: "Gift-Boxed + Beeswax Balm", labelBn: "গিফট বক্স + বিসওয়াক্স বাম", options: {"color": "tan", "edition": "Gift-Boxed"}, pricePaisa: 325000, stockCount: 5 },
    ],
  },
];

export const FLAGSHIP_DEMO_PRODUCTS: DemoProduct[] =
  RAW_FLAGSHIP_PRODUCTS.map(withSellerSlug);

export const ALL_DEMO_PRODUCTS: DemoProduct[] = [
  ...FLAGSHIP_DEMO_PRODUCTS,
  ...EXPANDED_DEMO_PRODUCTS.map(withSellerSlug),
];

export const DEMO_CATEGORIES: DemoCategory[] = [
  {
    id: "c1111111-1111-4111-8111-111111111111",
    slug: "handloom-jamdani",
    nameEn: "Handloom & Jamdani",
    nameBn: "তাঁত ও জামদানি",
    subtitleEn: "Tangail, Dhakai, Monipuri",
    subtitleBn: "টাঙ্গাইল, ঢাকাই, মণিপুরী",
    image: "/assets/editorial/cat-fashion.webp",
    filter: "fashion",
  },
  {
    id: "c2222222-2222-4222-8222-222222222222",
    slug: "kantha-living",
    nameEn: "Kantha & Living",
    nameBn: "কাঁথা ও অন্দরসজ্জা",
    subtitleEn: "Jessore quilts, cane & linen",
    subtitleBn: "যশোরের কাঁথা, বেত ও লিনেন",
    image: "/assets/editorial/cat-home.webp",
    filter: "home",
  },
  {
    id: "c3333333-3333-4333-8333-333333333333",
    slug: "dhamrai-craft",
    nameEn: "Dhamrai Metal & Clay",
    nameBn: "ধামরাই কাঁসা ও মাটি",
    subtitleEn: "Brasswork & fired terracotta",
    subtitleBn: "পিতল ও পোড়ামাটির শিল্প",
    image: "/assets/editorial/cat-handicrafts.webp",
    filter: "craft",
  },
  {
    id: "c4444444-4444-4444-8444-444444444444",
    slug: "regional-pantry",
    nameEn: "Regional Pantry",
    nameBn: "আঞ্চলিক খাঁটি খাবার",
    subtitleEn: "Sylhet tea & Sundarbans honey",
    subtitleBn: "সিলেটের চা ও সুন্দরবনের মধু",
    image: "/assets/editorial/cat-food.webp",
    filter: "craft",
  },
  {
    id: "c5555555-5555-4555-8555-555555555555",
    slug: "festival-gifting",
    nameEn: "Festival Gifting",
    nameBn: "উৎসবের উপহার",
    subtitleEn: "Eid & Pohela Boishakh boxes",
    subtitleBn: "ঈদ ও পহেলা বৈশাখ উপহার বক্স",
    image: "/assets/editorial/cat-gifting.webp",
    filter: "all",
  },
  {
    id: "c6666666-6666-4666-8666-666666666666",
    slug: "terracotta-pottery",
    nameEn: "Terracotta Pottery",
    nameBn: "পোড়ামাটি ও মৃৎশিল্প",
    subtitleEn: "Dhamrai kiln-fired clay",
    subtitleBn: "ধামরাইয়ের ভাটিতে পোড়ানো মাটি",
    image: "/assets/editorial/cat-pottery.webp",
    filter: "craft",
  },
  {
    id: "c7777777-7777-4777-8777-777777777777",
    slug: "heritage-jewelry",
    nameEn: "Heritage Jewelry",
    nameBn: "ঐতিহ্যবাহী অলংকার",
    subtitleEn: "Heirloom Bangladeshi adornments",
    subtitleBn: "বাংলার ঐতিহ্যবাহী অলংকার",
    image: "/assets/editorial/cat-jewelry.webp",
    filter: "fashion",
  },
  {
    id: "c8888888-8888-4888-8888-888888888888",
    slug: "artisanal-leather",
    nameEn: "Artisanal Leather",
    nameBn: "কারু চর্মশিল্প",
    subtitleEn: "Hazaribagh hand-stitched leather",
    subtitleBn: "হাজারীবাগের হাতে সেলাই চামড়া",
    image: "/assets/editorial/cat-leather.webp",
    filter: "fashion",
  },
];

export function categoryFilterForSlug(slug: string): DemoCategoryFilter {
  if (slug.includes("handloom") || slug.includes("fashion") || slug.includes("jewelry") || slug.includes("leather")) {
    return "fashion";
  }
  if (slug.includes("kantha") || slug.includes("living")) return "home";
  return "craft";
}

const WORD_SPLIT_RE = /[^\p{L}\p{N}\p{M}]+/u;

/**
 * Short query tokens (< 4 chars) must match a whole word: an unanchored
 * `includes()` lets "cha" hit inside "Jhikargacha" and "tea" inside "theatre".
 * Longer tokens keep substring matching for compound forms.
 */
function haystackContainsToken(haystack: string, token: string): boolean {
  if (token.length >= 4) return haystack.includes(token);
  return haystack.split(WORD_SPLIT_RE).includes(token);
}

export function matchesDemoProductQuery(product: DemoProduct, query: string): boolean {
  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = [
    product.titleEn,
    product.titleBn,
    product.descriptionEn,
    product.descriptionBn,
    product.craftOriginEn,
    product.craftOriginBn,
    product.makerEn,
    product.makerBn,
    product.categorySlug,
    product.slug,
  ]
    .join(" ")
    .toLowerCase();
  return tokens.every((token) => haystackContainsToken(haystack, token));
}

export function filterDemoProducts(
  products: DemoProduct[],
  categorySlug: string,
  query: string
): DemoProduct[] {
  return products.filter((product) => {
    if (categorySlug !== "all" && product.categorySlug !== categorySlug) return false;
    return matchesDemoProductQuery(product, query);
  });
}
