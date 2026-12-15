---
name: design-review
description: Use before committing any UI change in Haat (new page, component, or visual tweak) or when the user asks whether something looks good. Checks the change against Haat's design system for beauty, consistency, responsiveness, bilingual layout, motion, and accessibility.
---

# design-review

Haat competes on being the **most beautiful, human-crafted** project — strictly **no generic AI design**. Every UI change gets this review. Sources of truth: `BRAND_ASSETS.md`, `docs/22-visual-media-market-research.md`, and `docs/09-design-system.md`.

## Procedure

1. **Run the page** (`pnpm dev`) and open it with the browser subagent, or take Playwright screenshots at **360, 768, 1024 and 1440 px**, in **light and dark** mode, in **en and bn**.
2. Check each item and report pass or fail with a screenshot reference:

| # | Check |
|---|---|
| 0 | **Anti-AI-Slop check:** Looks like a real human-crafted Bangladeshi editorial store — zero neon purple/cyan gradients, zero glassmorphism blobs, zero plastic AI imagery, zero cliché AI copy |
| 1 | Only `BRAND_ASSETS.md` design tokens are used (grep the diff for raw `#hex`, `rgb(` or arbitrary Tailwind colors) |
| 2 | Typography: Fraunces/Noto Serif Bengali for headings, Inter/Hind Siliguri for body; the scale is respected |
| 3 | Spacing follows the 4 px scale; alignment is consistent; generous whitespace |
| 4 | One clear primary action per view |
| 5 | Bengali text: no clipping, line height OK, no overflow in buttons or chips |
| 6 | Loading skeleton matches the final layout (no layout shift) |
| 7 | Empty, error and success states exist and are designed (not plain text) |
| 8 | Motion uses tokens (`--ease-out`, durations) and is disabled under `prefers-reduced-motion` |
| 9 | Keyboard: tab order is logical, focus ring visible, no traps; Radix primitives used for overlays |
| 10 | Contrast ≥ 4.5:1 (text) and ≥ 3:1 (UI); axe shows 0 critical/serious |
| 11 | Images: `next/image`, correct `sizes`, alt text in both languages |
| 12 | Touch targets ≥ 44 × 44 px on mobile |

3. Suggest concrete fixes (class names or token names), not vague advice.
4. If the change introduces a new reusable pattern, propose adding it to the component table in `docs/09-design-system.md`.
