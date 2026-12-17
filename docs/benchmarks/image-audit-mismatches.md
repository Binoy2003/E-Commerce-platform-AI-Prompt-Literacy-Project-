# Product Image Audit & Openverse Replacement Manifest

- **Audit date:** 2026-12-17
- **Catalog audited:** `app/src/modules/catalog/demo-catalog-expanded.ts` (96 expanded products; 3 bespoke Jamdani artworks + 93 Openverse-sourced products in `app/public/assets/products/.openverse-credits.json`)
- **Fetcher hardened:** `app/scripts/fetch_unique_product_images.py`

## 1. Root Causes Fixed in `fetch_unique_product_images.py`

1. **Removed `level == 2` relaxed fallback and bare generic queries** (`"craft"`, `"handicraft"`, `"brass"`, `"honey"`, `"rice"`, `"bangle"`, `"dupatta"`, `"kurta"`, `"box"`, `"set"`, `"plate"`).
2. **Strict title & tag relevance gating (`score_candidate`):**
   - `SLUG_TITLE_TERMS` now matches strictly against the Openverse `title` (not noisy user tags/descriptions that caused `"Glass jar filled with pasta"` or `"Lid of Canopic jars"` false positives).
   - Added `SLUG_REQUIRED_CONTEXT` and `SLUG_EXCLUDE_TERMS` for disambiguation.
   - Enforced `score >= 16.0` and at least one query token + product token match.
   - Expanded `BAD_PHRASES` to reject commercial packaging (`tasmanian`, `shortbread`, `gi pro`, `minh phat`, `spot uv`, `zongzi`), music/bands/albums (`bobby goldsboro`, `festival of friends`, `drum`), archival/non-product artifacts (`wellcome`, `aboriginal`, `agrigento`, `canopic`, `opium`, `matson photo`, `glass negative`, `martin link`), and off-topic items (`christmas`, `noel`, `exotic india`, `tula pink`, `kali shea`, `grand mosque`, `canari frigo`).
3. **Non-destructive `--force` mode:** Old URLs are added to `failed_urls` and existing files are only overwritten once a valid replacement succeeds.

## 2. Replaced Products (37 / 93 Openverse Entries)

All 37 replacements produced unique `900x900` `-hero.webp` and `-macro.webp` files (`<= 80,000` bytes each), with **93/93 unique source URLs and SHA-256 hashes** verified.

| Product Slug | Previous Mismatch | New Openverse Query | New Source Title |
|---|---|---|---|
| `narayanganj-fine-cotton-summer-panjabi` | Women's kurta/dupatta (`dupatta`) | `men cotton kurta` | `Kurta pajamas for men Indian Dress` |
| `ivory-handwoven-jamdani-cotton-stole` | Plastic bag with Exotic India card | `white cotton shawl` | `KULLU SHAWL` |
| `kora-cotton-kantha-baby-blanket` | "Kali Shea" pink rose blanket | `kantha quilt` | `Kantha (Quilt)` |
| `indigo-kantha-table-runner` | Typography quilt ("23198") | `table runner` | `Table runner for Robina` |
| `upcycled-kantha-cotton-tote-bag` | Laminated vinyl frog tote | `embroidered cotton tote bag` | `shopping bag 'the Oak and Tilia leaves'` |
| `nakshi-kantha-story-wall-hanging` | Green fingerprint + blogspot URL | `embroidered textile wall hanging` | `Linen wall hanging. Panel covered` |
| `sylhet-shitalpati-table-runner` | Christmas "NOEL" runner | `woven bamboo mat` | `Mat roll texture` |
| `indigo-madder-kantha-sofa-throw` | Guatemalan quilt next to plastic bin | `kantha` | `Kantha-style butterfly` |
| `dhamrai-brass-water-jug` | Green plastic dragon lid | `antique brass pitcher` | `An ornate, antique brass pitcher with detailed engravings...` |
| `kansa-pooja-thali-with-bell` | Mutton & rice dinner thali | `pooja brass` | `4 kitchenware and Pooja articles - Brass, Copper...` |
| `brass-rose-water-sprinkler` | Glass corked bottle (`brass`) | `gulab pash` | `Rose Water Sprinkler (gulab pash)` |
| `hand-painted-dhamrai-clay-owl-bank` | White glazed owl in grass | `clay owl pottery` | `Owl` |
| `natore-date-palm-jaggery` | White Roshogolla in syrup | `palm jaggery` | `Date palm Jaggery Jessore Bangladesh (DSC00369)` |
| `bogura-doi-starter-culture` | US "GI ProStart Vegan" bottle | `mishti doi` | `Mishti doi (Mitha Dahi)` |
| `khulna-mustard-flower-honey` | Bee on flower (no honey) | `honey jar` | `Selection of creamed honey jars from Europe` |
| `dinajpur-kataribhog-aromatic-rice` | Plastic takeout cup of cooked rice | `uncooked basmati rice` | `File:1121-Sella-Basmati-Rice.jpg` |
| `eid-blessing-artisan-gift-hamper` | Tasmanian shortbread & chocolates | `tea gift basket` | `Premium gift baskets for Father's Day` |
| `bridal-nakshi-kantha-trousseau-set` | 19th-century European slippers | `kantha` | `SILK KANTHA STOLE` |
| `newborn-blessing-muslin-honey-hamper` | Bobby Goldsboro "Honey" LP cover | `muslin baby blanket` | `My Milestones Muslin Baby Swaddle 2pc Set...` |
| `teacher-appreciation-tea-craft-box` | Chinese Dragon Boat mockup | `tea craft box` | `Tea box - closed` |
| `corporate-bangladesh-heritage-gift-box` | Tasmanian shortbread biscuits | `gift box` | `Decorative Hexagonal Origami Gift Box with Lid: # 02` |
| `bijoy-dibosh-red-white-gift-set` | Blurry bangle storekeeper | `red white bangles` | `newlywed` |
| `mothers-day-kantha-tea-gift-box` | Chinese box mockup | `tea gift set` | `Tea Set` |
| `ramadan-iftar-brass-honey-tray` | Cracked B&W glass negative | `engraved brass tray` | `Tray` |
| `unglazed-terracotta-rice-bowl-set` | Beef & rice bowl with chopsticks | `earthenware clay bowl` | `Rice Bowl` |
| `terracotta-tea-light-holder-set` | Black metal Ganesh cylinder | `clay oil lamp diya` | `Clay oil lamp (diya) burning with open flame...` |
| `traditional-terracotta-cooking-handi` | Buried vegetable cooler | `indian clay cooking pot` | `Grand Canyon Archaeology Day 2013 Making a Clay Pot 3504` |
| `terracotta-spice-storage-box` | Spanish cave wine amphora | `earthenware jar` | `Earthenware Jar` |
| `terracotta-hand-molded-incense-holder` | Chinese white marble temple burner | `clay incense burner` | `Modern Omani Clay Incense Burners` |
| `pital-hand-engraved-bangle-set` | The Bangles rock band on stage | `bangles` | `Colorful Bangles` |
| `nakshi-kantha-enamel-pendant-necklace` | Purple felt craft disc | `enamel pendant necklace` | `Handmade resin & paper pendant` |
| `traditional-kansa-nath-nose-pin` | Archival Aboriginal nose pin | `indian nose ring` | `File:Antique Indian Nose Ring Jewellery.jpg` |
| `hand-painted-terracotta-clay-necklace` | Ancient Greek goddess statue | `terracotta bead necklace` | `File:Terracotta necklace with palmette and lotus pendants...` |
| `heritage-kansa-waist-chain-kamarbandh` | Prison handcuff waist chains | `oddiyanam` | `WLA haa Gold belt Tamil Oddiyanam` |
| `hand-tooled-leather-journal-cover` | 1973 vinyl diary with pen | `handmade leather journal` | `Stack of handmade leather journals` |
| `artisanal-leather-day-backpack` | Nylon Solo laptop backpack | `brown leather backpack` | `Person wearing a brown leather backpack. Old school look` |
| `leather-prayer-mat-carry-case` | Grand Mosque architecture | `leather roll bag` | `Cute little French leather handbag, bought today in Colmar` |

## 3. Queued for Nano Banana (Post-429 Cooldown Polish)

Zero products currently have an off-topic/broken placeholder on disk, and `pnpm check:assets` passes. However, the following 10 items have approximate CC stand-ins on Openverse and are queued for bespoke studio Bangladeshi craft photography once the Gemini/Nano Banana HTTP 429 cooldown (`~2h17m`) resets:

1. `unglazed-terracotta-rice-bowl-set` — currently blue-glazed ceramic bowl (`Rice Bowl`); upgrade to unglazed Dhamrai terracotta bowls.
2. `terracotta-spice-storage-box` — currently watercolor jar illustration (`Earthenware Jar`); upgrade to lidded terracotta spice box photo.
3. `traditional-terracotta-cooking-handi` — currently pottery workshop hands (`Making a Clay Pot`); upgrade to finished round terracotta handi with lid.
4. `mothers-day-kantha-tea-gift-box` — currently felt craft tea set (`Tea Set`); upgrade to kantha-wrapped gift box with tea tin.
5. `teacher-appreciation-tea-craft-box` — currently plain kraft box next to a coin (`Tea box - closed`); upgrade to artisan tea & craft gift box.
6. `eid-blessing-artisan-gift-hamper` — currently Western gift basket (`Premium gift baskets`); upgrade to Bangladeshi Eid hamper (jamdani/honey/dates/brass).
7. `corporate-bangladesh-heritage-gift-box` — currently origami paper box; upgrade to jute/wood corporate Bangladesh heritage box.
8. `dinajpur-kataribhog-aromatic-rice` — currently labeled ziplock sample (`1121-Sella-Basmati-Rice.jpg`); upgrade to jute sack / brass bowl of Kataribhog rice.
9. `kansa-pooja-thali-with-bell` — currently brass items on shelf; upgrade to flat-lay kansa pooja thali with bell & diya.
10. `natural-dyed-tangail-cotton-dupatta` — kept from initial batch (`KOTPAD STOLE`), has a small bindi packet resting on the woven cloth; upgrade to clean studio cotton dupatta drape.
