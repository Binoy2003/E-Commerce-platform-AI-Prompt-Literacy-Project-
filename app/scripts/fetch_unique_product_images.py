#!/usr/bin/env python3
"""Fetch a unique, title-matched hero + macro image for every expanded demo product.

The catalog in ``app/src/modules/catalog/demo-catalog-expanded.ts`` contains 96
products.  Twelve flagship products and three Jamdani products already have
their own artwork.  This script fills the remaining products from the Openverse
API, guaranteeing that **no source image URL is ever used twice** across the
whole expanded catalog.

For every product it writes:

    app/public/assets/products/<slug>-hero.webp    (900x900, centre crop)
    app/public/assets/products/<slug>-macro.webp   (900x900, 55% centre crop)

Both files are WebP and are compressed until they are below the 80 KB cap
enforced by ``app/scripts/security/check-assets-budget.mjs``.

Usage
-----
    python3 app/scripts/fetch_unique_product_images.py
    python3 app/scripts/fetch_unique_product_images.py --limit 3
    python3 app/scripts/fetch_unique_product_images.py --only slug-a,slug-b
    python3 app/scripts/fetch_unique_product_images.py --recompress-only
    python3 app/scripts/fetch_unique_product_images.py --update-catalog

The script is idempotent: existing valid 900x900 images are left alone (unless
they exceed the byte cap, in which case they are re-compressed).  A credit /
state file is kept at ``app/public/assets/products/.openverse-credits.json`` so
re-runs keep the used-URL set and preserve attribution metadata.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable

from PIL import Image, ImageFilter, ImageOps

# ---------------------------------------------------------------------------
# Paths / constants
# ---------------------------------------------------------------------------

APP_DIR = Path(__file__).resolve().parents[1]
CATALOG_TS = APP_DIR / "src/modules/catalog/demo-catalog-expanded.ts"
CATALOG_SQL = APP_DIR / "src/db/migrations/0005_demo_seed_100plus_products.sql"
ASSETS_DIR = APP_DIR / "public/assets/products"
STATE_PATH = ASSETS_DIR / ".openverse-credits.json"

OUTPUT_SIZE = (900, 900)
MACRO_FRACTION = 0.55
BYTE_CAP = 80_000  # BRAND_ASSETS.md section 5 + check-assets-budget.mjs
MIN_SOURCE_EDGE = 300
MAX_DOWNLOAD_BYTES = 30 * 1024 * 1024

OPENVERSE_ENDPOINT = "https://api.openverse.org/v1/images/"
USER_AGENT = (
    "haat-catalog-asset-fetcher/1.0 "
    "(+https://github.com/haatshop; contact: shahriarhasantasin85@gmail.com)"
)

# The API allows 100 burst requests/minute for anonymous clients.  Stay well
# under that so a long run never trips the limiter.
API_DELAY_SECONDS = 0.65
DOWNLOAD_DELAY_SECONDS = 0.15

STOPWORDS = {
    "a", "an", "and", "the", "of", "for", "in", "on", "with", "by", "from",
    "set", "piece", "pieces", "pair", "size", "cm", "inch", "inches", "litre",
    "liter", "ml", "kg", "gm", "gram", "grams", "no", "new", "pure", "fine",
    "soft", "natural", "premium", "organic", "wild", "raw", "fresh", "free",
    "hand", "made", "handmade", "handwoven", "handcrafted", "handcraft",
    "hand-painted", "hand-carved", "hand-beaten", "hand-hammered",
    "hand-stitched", "hand-tooled", "hand-thrown", "hand-molded",
    "hand-braided", "handspun", "handloom", "traditional", "artisan",
    "artisanal", "authentic", "heritage", "bengal", "bangladesh", "bangladeshi",
    "full", "grain", "full-grain", "cold", "pressed", "sun", "dried",
    "orthodox", "broken", "leaf", "hand-rolled", "hand-knitted", "upcycled",
    "recycled", "blessing", "appreciation", "corporate", "favor", "favors",
    "collection", "collective",
    "motif", "motifs", "design", "style", "classic", "modern", "luxury",
    "exclusive", "limited", "edition", "large", "small", "mini", "medium",
    "mix", "starter", "culture", "day", "mothers",
    "with", "without", "two", "three", "four", "six", "twelve", "2", "4", "6",
    "12", "15", "1", "3", "5", "7", "8", "9", "10", "11",
}

LOCATIONS = {
    "dhaka", "dhakai", "tangail", "delduar", "kalihati", "narayanganj",
    "sylhet", "jaintiapur", "mymensingh", "jashore", "jessore", "jhikargacha",
    "dhamrai", "savar", "hazaribagh", "rajshahi", "khulna", "bogura", "comilla",
    "natore", "faridpur", "dinajpur", "satkhira", "sreemangal", "sonargaon",
    "bangladesh", "bengal", "padma",
}

# Material words are strong signals of the right product.  Several have
# common synonyms in Openverse metadata (kansa is almost always tagged brass).
MATERIAL_SYNONYMS: dict[str, tuple[str, ...]] = {
    "brass": ("brass", "bronze"),
    "kansa": ("kansa", "brass", "bronze"),
    "pital": ("pital", "brass"),
    "terracotta": ("terracotta", "clay", "earthenware", "pottery"),
    "clay": ("clay", "terracotta", "pottery"),
    "leather": ("leather",),
    "kantha": ("kantha", "quilt", "embroidery", "embroidered"),
    "jamdani": ("jamdani", "handloom", "saree"),
    "silk": ("silk",),
    "cotton": ("cotton",),
    "muslin": ("muslin", "cotton"),
    "jute": ("jute",),
    "cane": ("cane", "bamboo", "wicker"),
    "bamboo": ("bamboo", "cane", "wicker"),
    "shitalpati": ("shitalpati", "mat", "woven"),
    "tea": ("tea",),
    "honey": ("honey",),
    "mustard": ("mustard",),
    "jaggery": ("jaggery", "palm sugar", "gur"),
    "mango": ("mango",),
    "rice": ("rice",),
    "enamel": ("enamel",),
    "conch": ("conch", "shell", "shankha"),
    "shell": ("shell", "conch", "shankha"),
    "glass": ("glass",),
    "palm": ("palm", "jaggery"),
    "date": ("date", "jaggery"),
    "wood": ("wood", "wooden"),
}
MATERIALS = set(MATERIAL_SYNONYMS)

CATEGORY_CONTEXT: dict[str, str] = {
    "handloom-jamdani": "textile",
    "kantha-living": "textile",
    "dhamrai-craft": "brass",
    "regional-pantry": "food",
    "festival-gifting": "gift",
    "terracotta-pottery": "terracotta",
    "heritage-jewelry": "jewelry",
    "artisanal-leather": "leather",
}

# Single words that are unambiguous enough to search on their own.  Anything
# else gets combined with the category context (e.g. "longi" alone matches an
# Italian village, whereas "manipuri" needs "textile" to stay on-topic).
STRONG_SINGLE_TOKENS = {
    "saree", "sarees", "jamdani", "dupatta", "panjabi", "kurta", "stole",
    "gamcha", "phanek", "kantha", "quilt", "bedspread", "throw", "cushion",
    "placemat", "runner", "tote", "bag", "basket", "mat", "blanket",
    "hanging", "brass", "kansa", "bowl", "jug", "bell", "diya", "incense",
    "thali", "plate", "knocker", "sprinkler", "tea", "honey", "oil", "jaggery",
    "mango", "rice", "rosomalai", "yogurt", "hamper", "vase", "planter",
    "pitcher", "handi", "tumbler", "terracotta", "pottery", "clay", "bangles",
    "bangle", "earrings", "earring", "necklace", "pendant", "anklet", "pin",
    "tikka", "chain", "jewelry", "leather", "wallet", "backpack", "sandals",
    "belt", "journal", "strap", "sleeve", "case", "keychain", "pouch",
    "holder", "jhumka", "shakha", "pola", "payel", "mantasha", "kamarbandh",
}

CATEGORY_QUERIES: dict[str, list[str]] = {
    "handloom-jamdani": [
        "jamdani saree", "handloom saree", "cotton saree", "dupatta",
        "panjabi", "handwoven textile", "handloom fabric",
    ],
    "kantha-living": [
        "nakshi kantha", "kantha quilt", "kantha throw", "cushion cover",
        "table runner", "placemat", "tote bag", "wall hanging", "jute basket",
        "woven mat",
    ],
    "dhamrai-craft": [
        "brass bowl", "brass jug", "brass bell", "brass diya", "brass plate",
        "incense holder", "kansa bowl", "brass handicraft",
    ],
    "regional-pantry": [
        "tea leaves", "honey jar", "mustard oil", "jaggery", "dried mango",
        "aromatic rice", "tea gift box", "food gift hamper",
    ],
    "festival-gifting": [
        "gift hamper", "gift box", "gift set", "festive gift", "tea gift box",
        "handicraft gift",
    ],
    "terracotta-pottery": [
        "terracotta vase", "terracotta bowl", "terracotta planter",
        "terracotta pitcher", "terracotta diya", "terracotta handicraft",
        "clay pottery",
    ],
    "heritage-jewelry": [
        "bangles", "earrings", "necklace", "pendant", "anklet", "nose pin",
        "bridal jewelry", "brass jewelry", "handmade jewelry",
    ],
    "artisanal-leather": [
        "leather wallet", "leather bag", "leather tote bag", "leather backpack",
        "leather sandals", "leather belt", "leather journal", "leather case",
        "leather handicraft",
    ],
}

# Phrases that almost never describe a usable product photograph.
BAD_PHRASES = (
    "map of", "location map", "diagram", "schematic", "infographic",
    "clipart", "clip art", "logo", "screenshot", "x-ray", "xray", "mri",
    "ct scan", "ear exam", "human ear", "ear anatomy", "bar chart",
    "pie chart", "graph of", "road sign", "street sign", "book cover",
    "factory", "textile mill", "cotton mill", "spinning mill", "industrial",
    "power plant", "railway station", "train station", "building of",
    "archie panjabi", "panjabi mc", "emmy", "red carpet", "actress", "actor",
    "singer", "musician",
    "bitcoin", "crypto", "atari", "lynx", "nintendo", "playstation", "xbox",
    "smartphone sleeve", "phone sleeve", "smoothie", "american flag", "usa flag",
    "buddha statue", "terracotta army", "balance scale", "iphone", "brooch",
    "food storage products", "plastic container", "jayadeba", "kendubilwa",
    "idol of", "for a bull", "grain scoop",
    "exotic india", "tasmanian", "shortbread", "gourlay", "anzac",
    "dragon boat", "spot uv", "sideview", "aboriginal", "wellcome",
    "festival of friends", "noel", "christmas", "kali shea", "tula pink",
    "laminated", "blogspot", "1973 diary", "biro", "gi pro", "vegan yogurt",
    "minh phat", "bobby goldsboro", "united artists", "grand mosque",
    "agrigento", "enthroned goddess", "520-500 bc", "cuevas de la villa",
    "canari frigo", "pot cooler", "thirteenkcanddle", "cts waist chains",
    "lacma", "boudoir slippers", "roshogolla", "mutton kosha",
    "singing bowls", "singing bowl", "tibetan", "monastery", "monks",
    "starter image", "mii challenge", "matson photo", "glass negative",
    "thumb print", "felt pendant", "travellightly", "zongzi",
    "shutterstock", "dreamstime", "istock", "watermark", "alamy", "getty",
    "bee on", "baubles bangles", "chopsticks",
    "pasta", "gnocchi", "spaghetti", "fusili", "opium", "canopic", "imsety",
    "funerary", "ancient greek", "cyprian", "etruscan", "ceramic art",
    "smoker", "barbecue", "bbq", "martin link", "shackle", "restraint",
    "embassy", "great wall",
)

# Extra title/text guardrails for products whose generic keywords pull in noisy
# results.  A candidate must contain at least one term from each required group
# (or at least one term in the tuple) and zero excluded terms.
SLUG_TITLE_TERMS: dict[str, tuple[str, ...]] = {
    "narayanganj-fine-cotton-summer-panjabi": ("kurta", "panjabi", "punjabi"),
    "ivory-handwoven-jamdani-cotton-stole": ("shawl", "stole", "scarf"),
    "kora-cotton-kantha-baby-blanket": ("quilt", "blanket", "kantha"),
    "indigo-kantha-table-runner": ("table runner", "runner"),
    "upcycled-kantha-cotton-tote-bag": ("tote", "bag"),
    "nakshi-kantha-story-wall-hanging": ("tapestry", "wall hanging", "embroidery", "kantha"),
    "sylhet-shitalpati-table-runner": ("mat", "runner", "bamboo", "cane", "reed", "straw"),
    "indigo-madder-kantha-sofa-throw": ("throw", "quilt", "blanket"),
    "dhamrai-brass-water-jug": ("pitcher", "ewer", "jug", "pot", "lotah"),
    "kansa-pooja-thali-with-bell": ("thali", "puja", "pooja", "aarti"),
    "brass-rose-water-sprinkler": ("sprinkler", "rose water", "rosewater", "gulab", "perfume bottle"),
    "hand-painted-dhamrai-clay-owl-bank": ("owl",),
    "natore-date-palm-jaggery": ("jaggery", "gur", "palm sugar"),
    "bogura-doi-starter-culture": ("yogurt", "curd", "doi", "dahi"),
    "khulna-mustard-flower-honey": ("honey",),
    "dinajpur-kataribhog-aromatic-rice": ("rice",),
    "eid-blessing-artisan-gift-hamper": ("hamper", "gift basket", "gift box"),
    "bridal-nakshi-kantha-trousseau-set": ("saree", "sari", "shawl", "bridal", "embroidered"),
    "newborn-blessing-muslin-honey-hamper": ("muslin", "baby blanket", "gift basket", "hamper"),
    "teacher-appreciation-tea-craft-box": ("tea",),
    "corporate-bangladesh-heritage-gift-box": ("gift box", "wooden box", "hamper"),
    "bijoy-dibosh-red-white-gift-set": ("bangle", "bangles", "shakha", "saree", "pottery"),
    "mothers-day-kantha-tea-gift-box": ("tea",),
    "ramadan-iftar-brass-honey-tray": ("tray", "platter"),
    "unglazed-terracotta-rice-bowl-set": ("bowl", "bowls"),
    "terracotta-tea-light-holder-set": ("diya", "oil lamp", "tealight", "tea light", "candle holder"),
    "traditional-terracotta-cooking-handi": ("pot", "handi", "vessel", "cookware"),
    "terracotta-spice-storage-box": ("jar", "pot", "box", "canister"),
    "terracotta-hand-molded-incense-holder": ("incense",),
    "pital-hand-engraved-bangle-set": ("bangle", "bangles", "bracelet"),
    "nakshi-kantha-enamel-pendant-necklace": ("pendant", "necklace"),
    "traditional-kansa-nath-nose-pin": ("nose pin", "nose ring", "nath"),
    "hand-painted-terracotta-clay-necklace": ("necklace", "beads"),
    "heritage-kansa-waist-chain-kamarbandh": ("kamarbandh", "oddiyanam", "vaddanam", "waist chain", "gold belt"),
    "hand-tooled-leather-journal-cover": ("journal", "notebook", "sketchbook"),
    "artisanal-leather-day-backpack": ("backpack", "rucksack"),
    "leather-prayer-mat-carry-case": ("case", "bag", "pouch", "roll", "tube"),
    "dhamrai-kansa-bowl-set-6": ("bowl", "bowls"),
    "pitha-utshob-winter-harvest-hamper": ("pitha",),
}

# Per-slug required secondary terms (e.g. material/context) and excluded terms.
SLUG_REQUIRED_CONTEXT: dict[str, tuple[str, ...]] = {
    "narayanganj-fine-cotton-summer-panjabi": ("men", "cotton", "khadi", "punjabi", "kurta"),
    "khulna-mustard-flower-honey": ("jar", "bottle", "comb", "spoon", "glass"),
    "dinajpur-kataribhog-aromatic-rice": ("grain", "grains", "uncooked", "raw", "basmati", "sack", "harvest", "paddy"),
    "teacher-appreciation-tea-craft-box": ("box", "chest", "caddy", "wooden", "tin"),
    "mothers-day-kantha-tea-gift-box": ("box", "set", "basket", "cup", "wooden"),
    "ramadan-iftar-brass-honey-tray": ("brass", "copper", "metal"),
    "unglazed-terracotta-rice-bowl-set": ("terracotta", "clay", "earthenware"),
    "terracotta-tea-light-holder-set": ("terracotta", "clay", "earthenware"),
    "traditional-terracotta-cooking-handi": ("terracotta", "clay", "earthenware"),
    "terracotta-spice-storage-box": ("terracotta", "clay", "earthenware"),
    "terracotta-hand-molded-incense-holder": ("terracotta", "clay", "ceramic", "pottery"),
    "hand-painted-dhamrai-clay-owl-bank": ("terracotta", "clay", "pottery", "earthenware"),
    "pital-hand-engraved-bangle-set": ("brass", "metal", "gold", "copper", "bronze", "indian"),
    "nakshi-kantha-enamel-pendant-necklace": ("enamel", "brass", "copper", "cloisonne", "painted"),
    "hand-painted-terracotta-clay-necklace": ("clay", "terracotta", "beads"),
    "heritage-kansa-waist-chain-kamarbandh": ("jewelry", "gold", "brass", "silver", "indian", "bridal", "belly"),
    "hand-tooled-leather-journal-cover": ("leather",),
    "artisanal-leather-day-backpack": ("leather",),
    "leather-prayer-mat-carry-case": ("leather",),
    "bijoy-dibosh-red-white-gift-set": ("red",),
}

SLUG_EXCLUDE_TERMS: dict[str, tuple[str, ...]] = {
    "narayanganj-fine-cotton-summer-panjabi": ("dupatta", "salwar", "woman", "women", "girl", "ladies"),
    "ivory-handwoven-jamdani-cotton-stole": ("cushion", "plastic", "exotic india"),
    "kora-cotton-kantha-baby-blanket": ("roses", "personalized", "kali shea"),
    "indigo-kantha-table-runner": ("carol", "christmas", "numbers", "typography"),
    "upcycled-kantha-cotton-tote-bag": ("laminated", "vinyl", "prince charming", "frog"),
    "nakshi-kantha-story-wall-hanging": ("fingerprint", "thumb print", "blogspot"),
    "sylhet-shitalpati-table-runner": ("christmas", "noel", "holiday", "poinsettia", "reed mat"),
    "indigo-madder-kantha-sofa-throw": ("guatemalan", "plastic"),
    "dhamrai-brass-water-jug": ("dragon", "monk", "monks", "monastery", "tibetan"),
    "kansa-pooja-thali-with-bell": ("mutton", "rice", "kosha", "bhaja", "lunch", "dinner", "meal", "curry"),
    "brass-rose-water-sprinkler": ("cork", "starter image", "mii challenge"),
    "hand-painted-dhamrai-clay-owl-bank": ("tree", "bark", "grass", "be wise"),
    "natore-date-palm-jaggery": ("roshogolla", "rasgulla", "sponge", "syrup"),
    "bogura-doi-starter-culture": ("gi pro", "vegan", "bottle", "supplement", "prostart"),
    "khulna-mustard-flower-honey": ("bee on", "pollination", "pasta", "gnocchi", "spaghetti", "fusili"),
    "dinajpur-kataribhog-aromatic-rice": ("cooked", "supermarket", "minh phat", "takeout", "fried"),
    "eid-blessing-artisan-gift-hamper": ("shortbread", "tasmanian", "chocolate", "gourlay", "hawthorn", "wine", "biscuit", "fruit", "banana", "pineapple"),
    "bridal-nakshi-kantha-trousseau-set": ("slippers", "boudoir", "lacma", "shoe"),
    "newborn-blessing-muslin-honey-hamper": ("bobby", "goldsboro", "album", "vinyl", "stereo", "united artists"),
    "teacher-appreciation-tea-craft-box": ("spot uv", "sideview", "dragon boat", "zongzi", "varnished"),
    "corporate-bangladesh-heritage-gift-box": ("shortbread", "tasmanian", "anzac", "hawthorn", "biscuit", "embassy", "china", "great wall"),
    "bijoy-dibosh-red-white-gift-set": ("baubles", "market", "shopkeeper"),
    "mothers-day-kantha-tea-gift-box": ("spot uv", "sideview", "dragon boat", "zongzi", "varnished", "sushi"),
    "ramadan-iftar-brass-honey-tray": ("matson", "negative", "archival"),
    "unglazed-terracotta-rice-bowl-set": ("chopsticks", "beef", "cooked", "noodle", "opium", "pipe", "ivory"),
    "terracotta-tea-light-holder-set": ("metal", "iron", "ganesh", "thirteenkcanddle"),
    "traditional-terracotta-cooking-handi": ("cooler", "frigo", "vegetable", "tomato", "fridge", "smoker", "bbq", "lawn"),
    "terracotta-spice-storage-box": ("cave", "cuevas", "requena", "amphora", "wine", "canopic", "imsety", "funerary", "egyptian"),
    "terracotta-hand-molded-incense-holder": ("marble", "stone", "temple", "garden", "trees", "ancient greek", "cyprian", "etruscan", "ceramic art"),
    "pital-hand-engraved-bangle-set": ("festival of friends", "band", "drum", "concert", "stage", "guitar", "pink", "wood", "lacquered", "pebble"),
    "nakshi-kantha-enamel-pendant-necklace": ("felt", "plum"),
    "traditional-kansa-nath-nose-pin": ("aboriginal", "australia", "wellcome"),
    "hand-painted-terracotta-clay-necklace": ("goddess", "statue", "agrigento", "520", "figurine"),
    "heritage-kansa-waist-chain-kamarbandh": ("cts", "prison", "handcuff", "jumpsuit", "martin link", "shackle", "restraint"),
    "hand-tooled-leather-journal-cover": ("1973", "diary", "biro", "appointments"),
    "artisanal-leather-day-backpack": ("nylon", "solo", "california", "travellightly"),
    "leather-prayer-mat-carry-case": ("mosque", "carpet", "architecture"),
}

# Hand-picked search terms for products where the generic keyword ladder
# lands on homonyms or loosely-related stock photos.
QUERY_OVERRIDES: dict[str, tuple[str, ...]] = {
    "narayanganj-fine-cotton-summer-panjabi": ("men cotton kurta", "khadi kurta men", "white cotton kurta"),
    "ivory-handwoven-jamdani-cotton-stole": ("white cotton shawl", "handloom cotton shawl", "handwoven cotton scarf"),
    "kora-cotton-kantha-baby-blanket": ("kantha quilt", "hand stitched cotton quilt", "quilted baby blanket"),
    "indigo-kantha-table-runner": ("indigo woven table runner", "blue embroidered table runner", "indigo handwoven textile"),
    "upcycled-kantha-cotton-tote-bag": ("embroidered cotton tote bag", "handwoven tote bag", "patchwork cotton tote bag"),
    "nakshi-kantha-story-wall-hanging": ("embroidered textile wall hanging", "indian embroidered tapestry", "kantha embroidery"),
    "sylhet-shitalpati-table-runner": ("bamboo place mat", "woven bamboo mat", "cane table mat"),
    "indigo-madder-kantha-sofa-throw": ("indigo cotton throw blanket", "handwoven cotton throw", "kantha throw blanket"),
    "dhamrai-brass-water-jug": ("antique brass pitcher", "brass water pitcher", "indian brass ewer", "brass lota"),
    "kansa-pooja-thali-with-bell": ("brass puja thali", "brass pooja plate", "brass aarti thali"),
    "brass-rose-water-sprinkler": ("gulab pash", "rose water sprinkler", "brass perfume bottle"),
    "hand-painted-dhamrai-clay-owl-bank": ("terracotta owl figurine", "clay owl pottery", "painted terracotta owl"),
    "natore-date-palm-jaggery": ("palm jaggery", "jaggery blocks", "raw jaggery", "cane jaggery"),
    "bogura-doi-starter-culture": ("mishti doi", "curd clay pot", "yogurt earthenware pot"),
    "khulna-mustard-flower-honey": ("honey jar", "jar of honey", "wildflower honey", "honeycomb"),
    "dinajpur-kataribhog-aromatic-rice": ("uncooked basmati rice", "raw white rice grains", "rice grains wooden bowl"),
    "eid-blessing-artisan-gift-hamper": ("craft gift hamper", "tea gift basket", "handmade gift hamper"),
    "pohela-boishakh-terracotta-gift-box": ("terracotta gift box", "terracotta box", "terracotta pottery"),
    "bridal-nakshi-kantha-trousseau-set": ("silk embroidered bridal saree", "embroidered bridal shawl", "red silk saree"),
    "newborn-blessing-muslin-honey-hamper": ("muslin baby blanket", "cotton baby gift basket", "woven baby hamper"),
    "teacher-appreciation-tea-craft-box": ("wooden tea box", "wooden tea chest", "loose leaf tea gift box"),
    "corporate-bangladesh-heritage-gift-box": ("handmade wooden gift box", "artisan craft box", "artisan gift box"),
    "bijoy-dibosh-red-white-gift-set": ("red white bangles", "red ceramic vase", "red white handloom"),
    "mothers-day-kantha-tea-gift-box": ("tea gift set", "herbal tea box", "wooden tea box"),
    "pitha-utshob-winter-harvest-hamper": ("pitha", "rice cake", "sweets hamper"),
    "artisan-wedding-favor-box-set-6": ("wedding favor box", "favor box", "gift box"),
    "ramadan-iftar-brass-honey-tray": ("engraved brass tray", "round brass serving tray", "brass platter"),
    "unglazed-terracotta-rice-bowl-set": ("earthenware clay bowl", "terracotta bowl pottery", "handmade clay bowl"),
    "terracotta-tea-light-holder-set": ("terracotta clay diya", "clay oil lamp diya", "terracotta candle holder"),
    "traditional-terracotta-cooking-handi": ("indian clay cooking pot", "earthenware cooking pot", "clay handi pot"),
    "terracotta-spice-storage-box": ("earthenware jar", "clay spice jar", "terracotta pot lid"),
    "terracotta-hand-molded-incense-holder": ("terracotta incense holder", "pottery incense holder", "clay incense burner"),
    "terracotta-hand-thrown-dinner-set": ("terracotta dinnerware", "terracotta plate set", "terracotta plates"),
    "dhamrai-terracotta-water-tumbler-set": ("terracotta cups", "clay cup set", "terracotta tumbler"),
    "dhamrai-kansa-bowl-set-6": ("brass bowl set", "brass bowl", "kansa bowl"),
    "hand-beaten-brass-fruit-bowl": ("brass fruit bowl", "brass bowl", "fruit bowl"),
    "rajshahi-sun-dried-mango-leather": ("dried mango", "mango leather", "mango bar"),
    "comilla-handmade-rosomalai-mix": ("rasmalai", "rosomalai", "sweets"),
    "pital-hand-engraved-bangle-set": ("indian brass bangles", "antique brass bangle", "engraved brass bracelet"),
    "nakshi-kantha-enamel-pendant-necklace": ("enamel pendant necklace", "cloisonne pendant necklace", "painted brass pendant"),
    "traditional-kansa-nath-nose-pin": ("indian nose ring", "gold nose pin", "nath nose ring"),
    "hand-painted-terracotta-clay-necklace": ("terracotta bead necklace", "handmade clay bead necklace", "painted clay beads"),
    "brass-conch-shell-shankha-pendant": ("conch shell pendant", "conch shell", "shankha", "brass pendant"),
    "heritage-kansa-waist-chain-kamarbandh": ("oddiyanam", "kamarbandh", "vaddanam", "gold chain belt"),
    "dhamrai-hammered-brass-jhumka-earrings": ("jhumka earrings", "brass earrings", "earrings"),
    "hand-tooled-leather-journal-cover": ("handmade leather journal", "tooled leather notebook", "brown leather notebook cover"),
    "artisanal-leather-day-backpack": ("brown leather backpack", "vintage leather rucksack", "tan leather backpack"),
    "leather-prayer-mat-carry-case": ("leather cylindrical bag", "leather roll bag", "brown leather pouch case"),
}

# Product words whose title spelling varies in Openverse metadata.
TITLE_SYNONYMS: dict[str, tuple[str, ...]] = {
    "panjabi": ("panjabi", "punjabi", "kurta"),
    "saree": ("saree", "sari"),
    "stole": ("stole", "shawl"),
    "dupatta": ("dupatta", "stole", "shawl"),
    "gamcha": ("gamcha", "gamucha", "towel"),
    "shitalpati": ("shitalpati", "woven mat", "mat"),
    "chappal": ("chappal", "sandal", "sandals", "slipper"),
    "jhumka": ("jhumka", "earring", "earrings"),
    "payel": ("payel", "anklet", "anklets"),
    "nath": ("nath", "nose pin", "nose ring"),
    "tikka": ("tikka", "headpiece", "maang tikka"),
    "mantasha": ("mantasha", "necklace"),
    "kamarbandh": ("kamarbandh", "waist chain"),
    "diya": ("diya", "oil lamp", "lamp"),
    "handi": ("handi", "pot", "clay pot"),
    "tumbler": ("tumbler", "glass", "cup"),
    "ewer": ("ewer", "jug", "pitcher"),
    "thali": ("thali", "plate", "tray"),
    "knocker": ("knocker", "door knocker"),
    "sprinkler": ("sprinkler", "bottle", "rose water"),
    "doi": ("doi", "yogurt", "curd"),
    "rosomalai": ("rosomalai", "rasmalai", "sweets", "dessert"),
    "pitha": ("pitha", "sweets", "cake"),
    "jaggery": ("jaggery", "gur", "palm sugar"),
    "kansa": ("kansa", "brass", "bronze"),
    "pital": ("pital", "brass"),
    "kantha": ("kantha", "quilt", "embroidered"),
    "jamdani": ("jamdani", "saree", "sari"),
}

# Extra queries that help disambiguate words Openverse misreads.
QUERY_SYNONYMS: dict[str, tuple[str, ...]] = {
    "panjabi": ("kurta", "punjabi kurta"),
    "saree": ("sari",),
    "stole": ("shawl",),
    "gamcha": ("gamucha",),
    "chappal": ("sandals",),
    "diya": ("oil lamp",),
    "ewer": ("jug",),
    "handi": ("clay pot",),
    "tumbler": ("drinking glass",),
    "thali": ("plate",),
    "jhumka": ("earrings",),
    "payel": ("anklet",),
    "nath": ("nose pin",),
    "doi": ("yogurt",),
    "rosomalai": ("sweets",),
    "pitha": ("sweets",),
    "jaggery": ("palm sugar",),
}

# Mildly undesirable, but not automatically rejected.
SOFT_PENALTIES = {
    "painting": 25,
    "drawing": 25,
    "illustration": 25,
    "sketch": 25,
    "artwork": 25,
    "carving": 35,
    "sculpture": 35,
    "statue": 35,
    "relief": 15,
    "ancient": 12,
    "model": 10,
    "museum": 8,
    "poster": 14,
    "cartoon": 20,
    "man": 8,
    "men": 8,
    "woman": 8,
    "women": 8,
    "girl": 10,
    "boy": 10,
    "people": 8,
    "person": 8,
    "child": 10,
    "baby": 10,
    "mela": 20,
    "portrait": 20,
    "selfie": 25,
    "crop": 15,
    "cat": 45,
    "dog": 45,
    "animal": 30,
    "bull": 35,
}


@dataclass(frozen=True)
class Product:
    slug: str
    title: str
    category_slug: str


# ---------------------------------------------------------------------------
# Catalog parsing / writing
# ---------------------------------------------------------------------------


def load_products() -> list[Product]:
    text = CATALOG_TS.read_text(encoding="utf-8")
    blocks = re.split(r"\n  \{\n", text)
    products: list[Product] = []
    for block in blocks[1:]:
        slug = re.search(r'slug: "([^"]+)"', block)
        title = re.search(r'titleEn: "([^"]+)"', block)
        category = re.search(r'categorySlug: "([^"]+)"', block)
        if slug and title and category:
            products.append(Product(slug.group(1), title.group(1), category.group(1)))
    if len(products) != 96:
        raise SystemExit(f"Expected 96 expanded products, found {len(products)}")
    return products


def load_sql_product_map() -> dict[str, str]:
    """Return product_id -> slug for the 96 expanded products."""
    sql = CATALOG_SQL.read_text(encoding="utf-8")
    pairs = re.findall(
        r"\(\s*'(a100[0-9a-f-]{32})',\s*'[^']*',\s*'[^']*',\s*'([^']+)',", sql
    )
    mapping = {pid: slug for pid, slug in pairs}
    if len(mapping) != 96:
        raise SystemExit(f"Expected 96 SQL products, found {len(mapping)}")
    return mapping


def update_catalog_files(products: Iterable[Product]) -> tuple[int, int, Path]:
    """Point TS + SQL catalog rows at <slug>-hero.webp / <slug>-macro.webp."""
    product_list = list(products)
    slugs = {p.slug for p in product_list}

    # --- TypeScript catalog -------------------------------------------------
    ts = CATALOG_TS.read_text(encoding="utf-8")
    block_re = re.compile(
        r'(?P<prefix>slug: "(?P<slug>[^"]+)"[\s\S]*?heroImage: ")[^"]+'
        r'(?P<middle>"[\s\S]*?macroImage: ")[^"]+(?P<suffix>")'
    )

    ts_changed = 0

    def ts_repl(match: re.Match[str]) -> str:
        nonlocal ts_changed
        slug = match.group("slug")
        if slug not in slugs:
            return match.group(0)
        ts_changed += 1
        return (
            f'{match.group("prefix")}/assets/products/{slug}-hero.webp'
            f'{match.group("middle")}/assets/products/{slug}-macro.webp'
            f'{match.group("suffix")}'
        )

    ts = block_re.sub(ts_repl, ts)
    CATALOG_TS.write_text(ts, encoding="utf-8")

    # --- SQL migration ------------------------------------------------------
    sql = CATALOG_SQL.read_text(encoding="utf-8")
    id_to_slug = load_sql_product_map()
    sql_changed = 0
    out_lines: list[str] = []
    for line in sql.splitlines(keepends=True):
        match = re.match(
            r"(\s*\('[^']+', '([^']+)', ')([^']+)('.*?, '(?:hero|macro)')",
            line,
        )
        if match:
            product_id = match.group(2)
            slug = id_to_slug.get(product_id)
            if slug:
                kind_match = re.search(r"'(hero|macro)'\s*,", line)
                kind = kind_match.group(1) if kind_match else "hero"
                new_url = f"/assets/products/{slug}-{kind}.webp"
                line = (
                    match.group(1) + new_url + match.group(4)
                    + line[match.end():]
                )
                sql_changed += 1
        out_lines.append(line)
    CATALOG_SQL.write_text("".join(out_lines), encoding="utf-8")

    # --- DB update SQL (run separately) ------------------------------------
    db_sql = build_db_update_sql(product_list)
    db_sql_path = Path("/tmp/opencode/update_product_images.sql")
    db_sql_path.parent.mkdir(parents=True, exist_ok=True)
    db_sql_path.write_text(db_sql, encoding="utf-8")

    return ts_changed, sql_changed, db_sql_path


def build_db_update_sql(products: Iterable[Product]) -> str:
    quoted = ",\n    ".join(f"'{p.slug}'" for p in products)
    return f"""-- Point every expanded demo product at its own hero/macro artwork.
UPDATE public.product_images AS pi
SET url = '/assets/products/' || p.slug ||
          CASE pi.kind WHEN 'hero' THEN '-hero.webp' ELSE '-macro.webp' END
FROM public.products AS p
WHERE pi.product_id = p.id
  AND pi.kind IN ('hero', 'macro')
  AND p.slug IN (
    {quoted}
  );
"""


# ---------------------------------------------------------------------------
# State / credits
# ---------------------------------------------------------------------------


def load_state() -> dict[str, Any]:
    if STATE_PATH.exists():
        try:
            return json.loads(STATE_PATH.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            pass
    return {"generated_at": None, "products": {}, "failed_urls": []}


def save_state(state: dict[str, Any]) -> None:
    state["generated_at"] = datetime.now(timezone.utc).isoformat()
    tmp = STATE_PATH.with_suffix(".tmp")
    tmp.write_text(json.dumps(state, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, STATE_PATH)


def used_urls(state: dict[str, Any]) -> set[str]:
    return {
        entry["source_url"]
        for entry in state.get("products", {}).values()
        if entry.get("source_url")
    }


def used_hashes(state: dict[str, Any]) -> set[str]:
    return {
        entry["source_sha256"]
        for entry in state.get("products", {}).values()
        if entry.get("source_sha256")
    }


# ---------------------------------------------------------------------------
# Query generation / relevance
# ---------------------------------------------------------------------------


def tokenize(value: str) -> list[str]:
    value = value.lower().replace("&", " and ")
    value = re.sub(r"\([^)]*\)", " ", value)
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return [t for t in value.split() if t]


def significant(tokens: Iterable[str]) -> list[str]:
    return [
        t for t in tokens
        if t not in STOPWORDS and t not in LOCATIONS and len(t) > 1
    ]


def build_queries(product: Product) -> list[str]:
    title_tokens = tokenize(product.title)
    sig = significant(title_tokens)
    slug_tokens = [t for t in product.slug.split("-") if t and t not in STOPWORDS]
    queries: list[str] = []

    def add(value: str | Iterable[str]) -> None:
        if isinstance(value, str):
            query = " ".join(tokenize(value))
        else:
            query = " ".join(value)
        query = re.sub(r"\s+", " ", query).strip()
        if len(query) >= 3 and query not in queries:
            queries.append(query)

    # Hand-picked overrides first, then the generic ladder.
    for override in QUERY_OVERRIDES.get(product.slug, ()):
        add(override)

    # Most specific -> progressively broader.
    add(title_tokens)
    add(sig)
    for size in (5, 4, 3, 2):
        if len(sig) >= size:
            add(sig[-size:])
    context = CATEGORY_CONTEXT.get(product.category_slug, "handicraft")
    # Helpful synonyms before we fall back to bare words.
    for token in sig:
        for synonym in QUERY_SYNONYMS.get(token, ()):
            add(synonym)
    # Individual title words, nouns first.  Ambiguous words get a category
    # context word so they stay on-topic (never emit bare 1-word generic terms).
    for token in reversed(sig):
        if token in STRONG_SINGLE_TOKENS and token not in {"brass", "honey", "rice", "bangle", "dupatta", "kurta", "box", "set", "plate"}:
            add([token])
        elif len(token) >= 4:
            add([token, context])
    add(slug_tokens)
    for size in (4, 3, 2):
        if len(slug_tokens) >= size:
            add(slug_tokens[-size:])
    for token in reversed(slug_tokens):
        if token in STRONG_SINGLE_TOKENS and token not in {"brass", "honey", "rice", "bangle", "dupatta", "kurta", "box", "set", "plate"}:
            add([token])
        elif len(token) >= 4:
            add([token, context])
    for fallback in CATEGORY_QUERIES.get(product.category_slug, []):
        add(fallback)
    return queries


def stem(token: str) -> str:
    if len(token) > 4 and token.endswith("ies"):
        return token[:-3] + "y"
    if len(token) > 3 and token.endswith("s") and not token.endswith("ss"):
        return token[:-1]
    return token


def contains_token(text: str, token: str) -> bool:
    return re.search(rf"\b{re.escape(stem(token))}s?\b", text) is not None


def candidate_text(item: dict[str, Any]) -> str:
    tags = item.get("tags") or []
    tag_names = " ".join(t.get("name", "") for t in tags if isinstance(t, dict))
    raw_title = re.sub(r"<[^>]+>", " ", str(item.get("title") or ""))
    return " ".join(
        str(part)
        for part in (
            raw_title,
            item.get("description") or "",
            tag_names,
            item.get("source") or "",
        )
    ).lower()


def text_contains(text: str, term: str) -> bool:
    if " " in term:
        return term in text
    return contains_token(text, term)


def token_in_title(title: str, token: str) -> bool:
    terms = TITLE_SYNONYMS.get(token, (token,))
    return any(text_contains(title, term) for term in terms)


def score_candidate(
    item: dict[str, Any],
    query: str,
    query_tokens: list[str],
    product_tokens: list[str],
    level: int,
    required_title_terms: tuple[str, ...] = (),
    required_context_terms: tuple[str, ...] = (),
    excluded_terms: tuple[str, ...] = (),
) -> float | None:
    url = item.get("url") or ""
    width = item.get("width") or 0
    height = item.get("height") or 0
    if not url or not width or not height:
        return None
    if min(width, height) < MIN_SOURCE_EDGE:
        return None
    if not re.search(r"\.(jpe?g|png|webp)(?:[?#]|$)", url, re.IGNORECASE):
        return None

    text = candidate_text(item)
    if any(phrase in text for phrase in BAD_PHRASES):
        return None
    if excluded_terms and any(text_contains(text, term) for term in excluded_terms):
        return None

    title = re.sub(r"<[^>]+>", " ", str(item.get("title") or "")).lower()
    tags = item.get("tags") or []
    tag_text = " ".join(t.get("name", "") for t in tags if isinstance(t, dict)).lower()
    title_and_tags = f"{title} {tag_text}".strip()

    requirement_met = False
    if required_title_terms:
        requirement_met = any(
            text_contains(title, term) for term in required_title_terms
        )
        if not requirement_met:
            return None
    if required_context_terms:
        if not any(text_contains(text, term) for term in required_context_terms):
            return None

    title_product_matches = [
        token for token in product_tokens if token_in_title(title, token)
    ]
    tag_product_matches = [
        token for token in product_tokens if token_in_title(title_and_tags, token)
    ]
    if not tag_product_matches and not requirement_met:
        return None
    if level <= 1 and not title_product_matches and not requirement_met:
        return None

    if level == 0:
        materials = [token for token in product_tokens if token in MATERIALS]
        if materials:
            material_ok = any(
                text_contains(text, synonym)
                for material in materials
                for synonym in MATERIAL_SYNONYMS[material]
            )
            if not material_ok:
                return None
        # If the product noun is not itself a material, the title must name
        # that noun (e.g. "panjabi" — not just "cotton").  Explicit
        # per-product title guardrails override this noun check.
        noun = product_tokens[-1] if product_tokens else None
        if (
            noun
            and noun not in MATERIALS
            and not requirement_met
            and not token_in_title(title, noun)
        ):
            return None

    matches = sum(1 for token in query_tokens if contains_token(text, token))
    if query_tokens and matches == 0:
        return None

    score = matches * 8.0 + len(title_product_matches) * 14.0 + len(tag_product_matches) * 4.0
    if query and query in text:
        score += 24.0
    if item.get("category") == "photograph":
        score += 4.0
    if item.get("source") == "wikimedia":
        score += 3.0
    elif item.get("source") == "flickr":
        score += 1.0

    short_edge = min(width, height)
    if short_edge >= 1600:
        score += 8.0
    elif short_edge >= 1200:
        score += 6.0
    elif short_edge >= 800:
        score += 4.0
    elif short_edge >= 600:
        score += 2.0

    ratio = max(width, height) / max(1, min(width, height))
    if ratio <= 1.35:
        score += 6.0
    elif ratio <= 1.8:
        score += 3.0
    elif ratio > 3.0:
        score -= 12.0

    for word, penalty in SOFT_PENALTIES.items():
        if re.search(rf"\b{re.escape(word)}\b", title):
            score -= penalty

    if score < 16.0:
        return None

    return score


# ---------------------------------------------------------------------------
# Openverse API
# ---------------------------------------------------------------------------


class Openverse:
    def __init__(self) -> None:
        self.cache: dict[tuple[str, int], dict[str, Any]] = {}
        self.last_request = 0.0
        self.cache_path = Path("/tmp/opencode/openverse_query_cache.json")
        if self.cache_path.exists():
            try:
                raw = json.loads(self.cache_path.read_text(encoding="utf-8"))
                for key, value in raw.items():
                    query, page_text = key.rsplit("|", 1)
                    self.cache[(query, int(page_text))] = value
            except (json.JSONDecodeError, ValueError):
                self.cache = {}

    def _save_cache(self) -> None:
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        raw = {f"{query}|{page}": value for (query, page), value in self.cache.items()}
        self.cache_path.write_text(json.dumps(raw), encoding="utf-8")

    def _wait(self) -> None:
        elapsed = time.monotonic() - self.last_request
        if elapsed < API_DELAY_SECONDS:
            time.sleep(API_DELAY_SECONDS - elapsed)

    def search(self, query: str, page: int = 1) -> dict[str, Any]:
        key = (query, page)
        if key in self.cache:
            return self.cache[key]
        self._wait()
        params = {
            "q": query,
            "page_size": 15,
            "page": page,
            "license_type": "commercial,modification",
        }
        url = OPENVERSE_ENDPOINT + "?" + urllib.parse.urlencode(params)
        request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        payload: dict[str, Any] = {"results": [], "result_count": 0}
        for attempt in range(4):
            try:
                with urllib.request.urlopen(request, timeout=45) as response:
                    payload = json.load(response)
                break
            except urllib.error.HTTPError as error:
                if error.code == 429 or error.code >= 500:
                    time.sleep(2 ** attempt)
                    continue
                print(f"  ! Openverse HTTP {error.code} for {query!r}")
                break
            except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
                print(f"  ! Openverse error for {query!r}: {error}")
                time.sleep(1.5 * (attempt + 1))
        self.last_request = time.monotonic()
        self.cache[key] = payload
        self._save_cache()
        return payload

    def find(
        self,
        product: Product,
        blocked_urls: set[str],
        blocked_hashes: set[str],
        max_pages: int = 3,
    ) -> tuple[dict[str, Any], str] | None:
        queries = build_queries(product)
        product_tokens = significant(tokenize(product.title))
        required_terms = SLUG_TITLE_TERMS.get(product.slug, ())
        required_context = SLUG_REQUIRED_CONTEXT.get(product.slug, ())
        excluded_terms = SLUG_EXCLUDE_TERMS.get(product.slug, ())
        # Level 0 = title + material/noun match, 1 = title/tag + context match.
        for level in (0, 1):
            for query in queries:
                query_tokens = significant(tokenize(query))
                for page in range(1, max_pages + 1):
                    payload = self.search(query, page)
                    results = payload.get("results") or []
                    if not results:
                        break
                    ranked: list[tuple[float, dict[str, Any]]] = []
                    for item in results:
                        url = item.get("url") or ""
                        if url in blocked_urls:
                            continue
                        score = score_candidate(
                            item,
                            query,
                            query_tokens,
                            product_tokens,
                            level,
                            required_terms,
                            required_context,
                            excluded_terms,
                        )
                        if score is None:
                            continue
                        ranked.append((score, item))
                    ranked.sort(key=lambda pair: pair[0], reverse=True)
                    if ranked:
                        return ranked[0][1], query
                    if len(results) < 15:
                        break
        return None


# ---------------------------------------------------------------------------
# Download / image processing
# ---------------------------------------------------------------------------


def download(url: str, destination: Path) -> bytes:
    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "image/avif,image/webp,image/jpeg,image/png,image/*,*/*;q=0.8",
        },
    )
    last_error: Exception | None = None
    for attempt in range(4):
        try:
            with urllib.request.urlopen(request, timeout=75) as response:
                data = response.read(MAX_DOWNLOAD_BYTES + 1)
            if len(data) > MAX_DOWNLOAD_BYTES:
                raise ValueError(f"image exceeds {MAX_DOWNLOAD_BYTES} bytes")
            if not data:
                raise ValueError("empty download")
            destination.write_bytes(data)
            return data
        except urllib.error.HTTPError as error:
            last_error = error
            if error.code == 429 or error.code >= 500:
                time.sleep(2 ** attempt)
                continue
            raise
        except (urllib.error.URLError, TimeoutError, ValueError) as error:
            last_error = error
            time.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f"download failed: {url} ({last_error})")


def to_rgb(image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image)
    if image.mode in ("RGBA", "LA") or (
        image.mode == "P" and "transparency" in image.info
    ):
        rgba = image.convert("RGBA")
        background = Image.new("RGB", rgba.size, (251, 248, 243))  # --bg warm paper
        background.paste(rgba, mask=rgba.getchannel("A"))
        return background
    return image.convert("RGB")


def center_square(image: Image.Image, fraction: float) -> Image.Image:
    width, height = image.size
    edge = max(1, int(min(width, height) * fraction))
    left = (width - edge) // 2
    top = (height - edge) // 2
    return image.crop((left, top, left + edge, top + edge)).resize(
        OUTPUT_SIZE, Image.Resampling.LANCZOS
    )


def encode_under_cap(image: Image.Image) -> tuple[bytes, int]:
    qualities = (
        88, 86, 84, 82, 80, 78, 76, 74, 72, 70, 68, 66, 64, 62, 60,
        58, 56, 54, 52, 50, 48, 46, 44, 42, 40, 36, 32, 28, 24, 20, 15, 10,
        6, 3, 0,
    )
    last_size = 0
    for quality in qualities:
        buffer = io.BytesIO()
        image.save(buffer, "WEBP", quality=quality, method=6)
        data = buffer.getvalue()
        last_size = len(data)
        if last_size <= BYTE_CAP:
            return data, quality
    # Very noisy photographs can stay above the cap even at quality 0.  A
    # barely perceptible blur tames that noise without changing the 900x900
    # composition.
    for radius in (0.3, 0.5, 0.7, 0.9, 1.2, 1.6):
        softened = image.filter(ImageFilter.GaussianBlur(radius))
        for quality in (40, 25, 15, 8, 3, 0):
            buffer = io.BytesIO()
            softened.save(buffer, "WEBP", quality=quality, method=6)
            data = buffer.getvalue()
            last_size = len(data)
            if last_size <= BYTE_CAP:
                return data, quality
    raise RuntimeError(
        f"could not compress 900x900 image below {BYTE_CAP} bytes "
        f"(last size {last_size} bytes)"
    )


def write_webp(image: Image.Image, destination: Path) -> tuple[int, int]:
    data, quality = encode_under_cap(image)
    temporary = destination.with_suffix(".tmp.webp")
    temporary.write_bytes(data)
    os.replace(temporary, destination)
    return len(data), quality


def recompress_existing(slug: str) -> list[str]:
    """Bring already-present 900x900 images back under the byte cap."""
    notes: list[str] = []
    for kind in ("hero", "macro"):
        path = ASSETS_DIR / f"{slug}-{kind}.webp"
        if not path.exists():
            continue
        size = path.stat().st_size
        if size <= BYTE_CAP:
            continue
        with Image.open(path) as opened:
            image = to_rgb(opened)
        if image.size != OUTPUT_SIZE:
            image = image.resize(OUTPUT_SIZE, Image.Resampling.LANCZOS)
        new_size, quality = write_webp(image, path)
        notes.append(f"{slug}-{kind}: {size} -> {new_size} B (q{quality})")
    return notes


# ---------------------------------------------------------------------------
# Main per-product routine
# ---------------------------------------------------------------------------


def existing_outputs_valid(slug: str) -> bool:
    for kind in ("hero", "macro"):
        path = ASSETS_DIR / f"{slug}-{kind}.webp"
        if not path.exists():
            return False
        try:
            with Image.open(path) as image:
                if image.size != OUTPUT_SIZE:
                    return False
                if image.mode not in ("RGB", "RGBA"):
                    return False
        except OSError:
            return False
    return True


def remember_failed_url(state: dict[str, Any], url: str) -> None:
    failed = state.setdefault("failed_urls", [])
    if url not in failed:
        failed.append(url)
    save_state(state)


def process_product(
    product: Product,
    api: Openverse,
    state: dict[str, Any],
    blocked_urls: set[str],
    blocked_hashes: set[str],
    force: bool = False,
) -> bool:
    if not force and existing_outputs_valid(product.slug):
        return True

    temp_dir = Path("/tmp/opencode")
    temp_dir.mkdir(parents=True, exist_ok=True)

    for _attempt in range(8):
        found = api.find(product, blocked_urls, blocked_hashes)
        if not found:
            print(f"  ✗ no unused candidate found for {product.slug}")
            return False

        item, query = found
        source_url = item["url"]
        source_id = item.get("id") or hashlib.sha1(source_url.encode()).hexdigest()
        temp_file = temp_dir / f"openverse-{source_id}.img"

        try:
            raw = download(source_url, temp_file)
            digest = hashlib.sha256(raw).hexdigest()
            if digest in blocked_hashes:
                print(f"  ↷ duplicate content from {source_url}, skipping")
                raise ValueError("duplicate image content")

            with Image.open(temp_file) as opened:
                source_size = opened.size
                if min(source_size) < MIN_SOURCE_EDGE:
                    raise ValueError(f"source too small ({source_size})")
                image = to_rgb(opened)

            hero = center_square(image, 1.0)
            macro = center_square(image, MACRO_FRACTION)
            hero_bytes, hero_quality = write_webp(
                hero, ASSETS_DIR / f"{product.slug}-hero.webp"
            )
            macro_bytes, macro_quality = write_webp(
                macro, ASSETS_DIR / f"{product.slug}-macro.webp"
            )

            state.setdefault("products", {})[product.slug] = {
                "source_id": source_id,
                "source_url": source_url,
                "source_sha256": digest,
                "source_title": item.get("title"),
                "creator": item.get("creator"),
                "license": item.get("license"),
                "license_version": item.get("license_version"),
                "license_url": item.get("license_url"),
                "foreign_landing_url": item.get("foreign_landing_url"),
                "source": item.get("source"),
                "query": query,
                "source_width": source_size[0],
                "source_height": source_size[1],
                "hero_bytes": hero_bytes,
                "hero_quality": hero_quality,
                "macro_bytes": macro_bytes,
                "macro_quality": macro_quality,
            }
            blocked_urls.add(source_url)
            blocked_hashes.add(digest)
            print(
                f"  ✓ {product.slug}: {source_size[0]}x{source_size[1]} -> "
                f"hero {hero_bytes/1024:.1f} KB, macro {macro_bytes/1024:.1f} KB "
                f"[{query!r}]"
            )
            return True
        except Exception as error:  # noqa: BLE001 - keep a long batch alive
            print(f"  ↷ {product.slug}: {error} — trying next candidate")
            blocked_urls.add(source_url)
            remember_failed_url(state, source_url)
            continue
        finally:
            temp_file.unlink(missing_ok=True)
            time.sleep(DOWNLOAD_DELAY_SECONDS)

    print(f"  ✗ {product.slug}: gave up after several candidates")
    return False


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--limit", type=int, default=0, help="process at most N products")
    parser.add_argument("--only", default="", help="comma-separated slugs")
    parser.add_argument(
        "--recompress-only",
        action="store_true",
        help="only recompress existing over-cap images",
    )
    parser.add_argument(
        "--update-catalog",
        action="store_true",
        help="rewrite TS + SQL catalog image URLs and emit DB update SQL",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="re-fetch selected products, blocking their previous source URLs",
    )
    args = parser.parse_args()

    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    products = load_products()

    if args.update_catalog:
        ts_count, sql_count, sql_path = update_catalog_files(products)
        print(f"Updated {ts_count} TS products and {sql_count} SQL image rows.")
        print(f"DB update SQL: {sql_path}")
        return 0

    if args.recompress_only:
        notes: list[str] = []
        for product in products:
            notes.extend(recompress_existing(product.slug))
        print(f"Recompressed {len(notes)} over-cap files.")
        for note in notes:
            print("  " + note)
        return 0

    selected = products
    if args.only:
        wanted = {s.strip() for s in args.only.split(",") if s.strip()}
        selected = [p for p in products if p.slug in wanted]
        missing = wanted - {p.slug for p in selected}
        if missing:
            print(f"Unknown slugs: {', '.join(sorted(missing))}")
            return 2
    if args.limit:
        selected = selected[: args.limit]

    state = load_state()
    state.setdefault("failed_urls", [])
    if args.force:
        for product in selected:
            entry = state.get("products", {}).get(product.slug)
            if entry and entry.get("source_url"):
                failed = state.setdefault("failed_urls", [])
                if entry["source_url"] not in failed:
                    failed.append(entry["source_url"])
        save_state(state)
    blocked_urls = used_urls(state) | set(state["failed_urls"])
    blocked_hashes = used_hashes(state)

    print(f"Products selected: {len(selected)}")
    print(f"Already recorded source URLs: {len(blocked_urls)}")

    # Recompress any pre-existing artwork that is over budget first.
    notes: list[str] = []
    for product in selected:
        notes.extend(recompress_existing(product.slug))
    if notes:
        print(f"Recompressed {len(notes)} pre-existing over-cap files:")
        for note in notes:
            print("  " + note)

    api = Openverse()
    failures: list[str] = []
    for index, product in enumerate(selected, start=1):
        print(f"[{index}/{len(selected)}] {product.slug} — {product.title}")
        if not args.force and existing_outputs_valid(product.slug):
            print("  = already present")
            continue
        if process_product(product, api, state, blocked_urls, blocked_hashes, force=args.force):
            save_state(state)
        else:
            failures.append(product.slug)

    save_state(state)

    remaining = [
        p.slug for p in products
        if not existing_outputs_valid(p.slug)
    ]
    print()
    print(f"Failures this run: {len(failures)}")
    if failures:
        print("  " + "\n  ".join(failures))
    print(f"Products still missing artwork: {len(remaining)}")
    if remaining:
        print("  " + "\n  ".join(remaining))
        return 1
    print("All 96 expanded products have unique hero + macro artwork.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
