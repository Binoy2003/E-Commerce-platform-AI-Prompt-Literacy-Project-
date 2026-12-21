# Google Flow Story & Video Prompts — Haat (হাট)

Ready-to-paste prompts for generating the 4 autoplay story videos **with embedded ambient sound** in Google Flow (`https://labs.google/fx/tools/flow`), matching the exact filenames already wired into [VisualDemoStorefront.tsx](../../app/src/components/VisualDemoStorefront.tsx).

## Target File Mapping

| Story Video | Aspect | Save MP4 To | Sound Cue |
|---|---|---|---|
| **Hero Eid Film (Desktop)** | 16:9 | `app/public/assets/videos/hero-eid-desktop.mp4` | Warm golden-hour Dhaka courtyard, distant lantern breeze, soft woven-silk rustle & gentle bansuri flute |
| **Hero Eid Film (Mobile)** | 9:16 | `app/public/assets/videos/hero-eid-mobile.mp4` | Same ambient soundtrack as Desktop |
| **Chapter 01 — Tangail Loom** | `9:16` (center-cropped to `4:5`) | `app/public/assets/videos/makers/tangail-loom.mp4` | Rhythmic wooden handloom shuttle clack, morning birds, soft cotton thread pull |
| **Chapter 02 — Jessore Kantha** | `9:16` (center-cropped to `4:5`) | `app/public/assets/videos/makers/jessore-kantha.mp4` | Subtle needle-through-cotton stitching, calm veranda breeze, quiet afternoon ambience |
| **Chapter 03 — Dhamrai Brass** | `9:16` (center-cropped to `4:5`) | `app/public/assets/videos/makers/dhamrai-brass.mp4` | Measured metallic hammer taps on warm brass, soft workshop hearth crackle |

---

## Scene Prompts (Copy into Google Flow)

### 0. Hero Film — *Threads of Bengal* (`16:9` desktop / `9:16` mobile)
> **Prompt:** Warm editorial 8-second looping film at golden hour in a Dhaka courtyard. Close-up glide across folded Kora & Indigo Jamdani sarees, hand-hammered Dhamrai brass oil lamps, and crimson terracotta tea cups arranged on warm teak wood. Sunlight drifts gently through woven bamboo lattice. Soft shallow depth of field, natural film grain, zero text or logos. **Audio:** subtle warm evening breeze, delicate silk fabric rustle, faint distant acoustic flute melody.

### 1. Chapter 01 — *Tangail Dawn Loom* (`9:16` vertical — keep key action centered)
> **Story line:** *"Every saree begins at dawn with the rhythm of the handloom."*
> **Prompt:** 8-second cinematic documentary loop inside a sunlit Tangail weaving workshop at early morning. An artisan's weathered hands throw a polished wooden shuttle smoothly across deep indigo and unbleached cotton Jamdani warp threads. Dust motes float in warm diagonal morning light. Calm, authentic, zero text or watermarks. **Audio:** steady rhythmic wooden loom clack, soft thread tension, faint morning birdsong.

### 2. Chapter 02 — *Jessore Nakshi Kantha* (`9:16` vertical — keep key action centered)
> **Story line:** *"Each running stitch preserves a story handed down for generations."*
> **Prompt:** 8-second close-up editorial documentary loop on a sunlit village veranda in Jessore. Skilled artisan hands guide a fine steel needle with crimson and marigold thread through layered vintage white cotton, forming intricate geometric Nakshi Kantha running stitches. Warm natural afternoon light, serene pacing, zero text or logos. **Audio:** gentle crisp sound of needle pulling through cotton cloth, soft veranda breeze.

### 3. Chapter 03 — *Dhamrai Heritage Brass* (`9:16` vertical — keep key action centered)
> **Story line:** *"Hand-hammered antique brass shaped over wood and flame."*
> **Prompt:** 8-second atmospheric documentary loop inside a traditional Dhamrai brass smithy. A master craftsman gently taps a glowing antique brass vessel with a small wooden-handled hammer against a dark anvil, revealing warm burnished texture. Amber firelight and natural daylight mix cleanly, zero text or watermarks. **Audio:** soft rhythmic metallic hammer taps, subtle crackling charcoal hearth warmth.

---

## Adding Generated Videos to the Website

Once downloaded from Google Flow:
1. Replace the matching `.mp4` files in `app/public/assets/videos/` and `app/public/assets/videos/makers/`.
2. (Optional) Center-crop `9:16` maker videos to crisp `4:5` and generate matching `.webm` versions:
   ```bash
   # Crop 9:16 -> 4:5 while preserving audio
   ffmpeg -i input-9x16.mp4 -vf "crop=iw:iw*5/4:0:(ih-iw*5/4)/2" -c:a copy output-4x5.mp4

   # Convert to WebM with Opus audio
   ffmpeg -i output-4x5.mp4 -c:v libvpx-vp9 -crf 32 -b:v 0 -c:a libopus output.webm
   ```
3. Rebuild and restart Docker on `http://localhost:3005`. The autoplay + Sound On/Off toggles in `VisualDemoStorefront.tsx` are already wired and live.
