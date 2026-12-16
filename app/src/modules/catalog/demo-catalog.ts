export interface DemoVariant {
  sku: string;
  labelEn: string;
  labelBn: string;
  pricePaisa: number;
  stockCount: number;
}

export interface DemoProduct {
  id: string;
  slug: string;
  categoryKey: "fashion" | "home" | "craft";
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  craftOriginEn: string;
  craftOriginBn: string;
  makerEn: string;
  makerBn: string;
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

export const FLAGSHIP_DEMO_PRODUCTS: DemoProduct[] = [
  {
    id: "91111111-1111-4111-8111-111111111111",
    slug: "tangail-kora-indigo-jamdani-saree",
    categoryKey: "fashion",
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
    stockCount: 6,
    heroImage: "/assets/products/jamdani-saree-hero.webp",
    macroImage: "/assets/products/jamdani-saree-macro.webp",
    altEn: "Handwoven kora and indigo Tangail Jamdani saree draped over teak rail",
    altBn: "কাঠের রেলে ঝোলানো টাঙ্গাইল কোরা ও নীল জামদানি শাড়ি",
    variants: [
      {
        sku: "HAAT-JAM-01",
        labelEn: "12 Haat + Unstitched Blouse Piece",
        labelBn: "১২ হাত + ব্লাউজ পিস",
        pricePaisa: 420_000,
        stockCount: 6,
      },
    ],
  },
  {
    id: "92222222-2222-4222-8222-222222222222",
    slug: "bengal-indigo-kantha-eid-panjabi",
    categoryKey: "fashion",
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
    stockCount: 18,
    heroImage: "/assets/products/eid-panjabi-hero.webp",
    macroImage: "/assets/products/eid-panjabi-macro.webp",
    altEn: "Deep Bengal indigo cotton Panjabi with Nakshi Kantha collar embroidery",
    altBn: "নকশী কাঁথা কাজের গাঢ় নীল সুতির ঈদ পাঞ্জাবি",
    variants: [
      { sku: "HAAT-PAN-M", labelEn: "Size 40 (M)", labelBn: "সাইজ ৪০ (এম)", pricePaisa: 245_000, stockCount: 11 },
      { sku: "HAAT-PAN-L", labelEn: "Size 42 (L)", labelBn: "সাইজ ৪২ (এল)", pricePaisa: 245_000, stockCount: 2 },
      { sku: "HAAT-PAN-XL", labelEn: "Size 44 (XL)", labelBn: "সাইজ ৪৪ (এক্সএল)", pricePaisa: 255_000, stockCount: 5 },
    ],
  },
  {
    id: "93333333-3333-4333-8333-333333333333",
    slug: "jessore-nakshi-kantha-cotton-throw",
    categoryKey: "home",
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
    stockCount: 4,
    heroImage: "/assets/products/jessore-kantha-throw.webp",
    macroImage: "/assets/products/jessore-kantha-throw-macro.webp",
    altEn: "Jessore Nakshi Kantha cotton throw draped on a cane chair",
    altBn: "বেতের চেয়ারে রাখা যশোরের নকশী কাঁথা থ্রো",
    variants: [
      {
        sku: "HAAT-KAN-01",
        labelEn: "Throw (150 × 210 cm)",
        labelBn: "থ্রো (১৫০ × ২১০ সেমি)",
        pricePaisa: 360_000,
        stockCount: 4,
      },
    ],
  },
  {
    id: "94444444-4444-4444-8444-444444444444",
    slug: "dhamrai-terracotta-sylhet-tea-set",
    categoryKey: "craft",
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
    stockCount: 18,
    heroImage: "/assets/products/sylhet-tea-terracotta.webp",
    macroImage: "/assets/products/sylhet-tea-terracotta-macro.webp",
    altEn: "Dhamrai terracotta teapot and cup with steaming Sylhet tea",
    altBn: "ধামরাইয়ের পোড়ামাটির কেটলি ও কাপে সিলেটের চা",
    variants: [
      {
        sku: "HAAT-TEA-01",
        labelEn: "Kettle + 2 Cups + 250g Tea",
        labelBn: "কেটলি + ২ কাপ + ২৫০ গ্রাম চা",
        pricePaisa: 165_000,
        stockCount: 18,
      },
    ],
  },
  {
    id: "95555555-5555-4555-8555-555555555555",
    slug: "dhamrai-lost-wax-brass-lamp",
    categoryKey: "home",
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
    stockCount: 3,
    heroImage: "/assets/products/dhamrai-brass-lamp.webp",
    macroImage: "/assets/products/dhamrai-brass-lamp-macro.webp",
    altEn: "Hand-beaten Dhamrai antique brass oil lamp on warm sand ledge",
    altBn: "ধামরাইয়ের হাতে পেটানো পিতলের প্রদীপ",
    variants: [
      {
        sku: "HAAT-BRS-01",
        labelEn: "Table Size (22 cm)",
        labelBn: "টেবিল সাইজ (২২ সেমি)",
        pricePaisa: 285_000,
        stockCount: 3,
      },
    ],
  },
  {
    id: "96666666-6666-4666-8666-666666666666",
    slug: "sundarbans-raw-kholisha-honey",
    categoryKey: "craft",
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
    stockCount: 25,
    heroImage: "/assets/products/sundarbans-honey-jar.webp",
    macroImage: "/assets/products/sundarbans-honey-jar-macro.webp",
    altEn: "Raw golden Sundarbans Kholisha honey jar with wooden dipper",
    altBn: "সুন্দরবনের খাঁটি খলিশা মধুর কাঁচের জার",
    variants: [
      {
        sku: "HAAT-HNY-500",
        labelEn: "500g Glass Jar + Neem Dipper",
        labelBn: "৫০০ গ্রাম জার + নিম ডিপার",
        pricePaisa: 115_000,
        stockCount: 25,
      },
    ],
  },
];
