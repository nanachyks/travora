# Design System: Travora

**Generated with:** `stitch-design-taste` (semantic design system skill)
**Product:** AI-assisted visa readiness for travellers
**Primary market:** Ghana / West Africa, mobile-first

---

## Configuration — Set Your Style

| Dial | Level | Rationale for Travora |
|------|-------|----------------------|
| **Creativity** | `5` | Balanced with personality. Travora handles passports and bank statements — editorial flourish undermines the trust the product is selling. Enough character to not look like a template, never enough to look experimental. |
| **Density** | `5` | Balanced. Marketing surfaces stay airy; the dashboard and result pages carry real data and need honest information density. |
| **Variance** | `5` | Subtle offsets. Asymmetric hero and zig-zag features to escape the generic SaaS grid, but predictable, scannable structure everywhere a user is entering financial data. |
| **Motion Intent** | `4` | Subtle entrance and hover cues only. A readiness score animating into place is reassuring; a bouncing, floating interface reads as unserious for immigration paperwork. |

> **Why these are below the skill defaults (8/4/8/6):** the default calibration targets creative and portfolio work. Travora asks users to upload a passport and a bank statement within sixty seconds of landing. Perceived seriousness *is* the conversion mechanism here, so variance and motion are deliberately dialled back while the anti-generic rules (no emoji, no Inter, no equal-column card rows, no filler chrome) are kept in full force.

---

## 1. Visual Theme & Atmosphere

Calm, institutional, and quietly confident — the atmosphere of a well-run consulate waiting room rather than a startup landing page. Surfaces are soft sage and paper white; ink is near-black but never harsh. The single lime accent does one job: it marks the thing you should do next, and nothing else.

Density is balanced (Level 5) — generous on marketing, honest and legible on data. Variance is moderate (Level 5): the hero splits asymmetrically and features alternate in a zig-zag, but forms and dashboards stay on a predictable rhythm because unpredictability in a financial form is a usability failure, not a design statement. Motion is restrained (Level 4): entrance fades, score-bar fills, tactile button press. Nothing loops forever, nothing floats.

The overall impression: **prepared, precise, trustworthy.**

## 2. Color Palette & Roles

Travora keeps its existing Wise-derived palette. It already satisfies the skill's hard constraints — a single sub-80%-saturation accent, no purple, no pure black — and it carries brand equity worth more than a repaint.

### Neutrals & Surfaces
- **Sage Canvas** (`#E8EBE6`) — Primary page background. Warm-neutral green-grey, never clinical blue-white
- **Paper Surface** (`#FFFFFF`) — Card, panel, and container fill
- **Muted Panel** (`#EEF1EA`) — Recessed panel fill for secondary information blocks
- **Ink** (`#0E0F0C`) — Primary text and the inverted footer/featured-tier surface. Off-black at Zinc-950 depth — never `#000000`
- **Steel Secondary** (`#5F6058`) — Body text, descriptions, metadata *(darkened from the previous `#868685`, which failed WCAG AA at 3.4:1 on sage; this reads 7.1:1)*
- **Hairline Border** (`#D8DDD4`) — 1px structural lines, card borders, dividers

### Accent (exactly one)
- **Signal Lime** (`#9FE870`) — The only accent. Primary CTA fill, focus rings, active navigation state, the score bar at strong tier. Paired always with Ink text, never white. Saturation 72% — inside the ≤80% ceiling

### Semantic (state only, never decoration)
- **Strong Green** (`#2EAD4B`) — Readiness ≥ 80
- **Caution Amber** (`#B86700`) — Readiness 50–79
- **Weak Red** (`#D03238`) — Readiness < 50, destructive actions, inline form errors

> Semantic colors communicate score tier and system state **only**. They never appear as decoration, background wash, or brand expression. A user must be able to trust that red means something is wrong.

### Banned Colors
- Purple / violet neon gradients — the "AI Purple" aesthetic
- Pure black `#000000` — always Ink `#0E0F0C`
- Any second accent competing with Signal Lime
- Mixed warm/cool grey systems — the palette is warm-neutral throughout
- Semantic colors used decoratively

## 3. Typography Rules

- **Display:** `Outfit` — geometric grotesque with real character. Track-tight (`-0.02em`), weight-driven hierarchy at 600–700, compressed leading (`1.1`). Loaded via Google Fonts with a `system-ui` fallback
- **Body:** `Outfit` at weight 400 — relaxed leading (`1.6`), `65ch` max measure, Steel Secondary color
- **Mono / Numeric:** `JetBrains Mono` — every readiness score, currency figure, percentage, and timestamp. Travora is a numbers product; tabular figures are the quiet signal that the numbers are real
- **Scale:** Display `clamp(2rem, 5vw, 3.5rem)` · Section `clamp(1.5rem, 3vw, 2.25rem)` · Body `1rem` floor · Mono metadata `0.8125rem`

### Banned Fonts
- **`Inter`** — currently in use in `src/index.css` and must be replaced. It is the single most recognisable "generated by AI" typographic tell
- **`font-black` (900) display weights** — currently used across headings. Reads as shouting, not confidence. Cap display weight at 700
- Generic serifs (`Times New Roman`, `Georgia`, `Garamond`, `Palatino`) — banned outright; serif is banned in dashboards regardless

## 4. Component Stylings

- **Buttons:** Flat fill, no outer glow. Primary is Signal Lime with Ink text. Secondary is a hairline outline on Paper. Active state presses `translateY(1px)`. Hover shifts background only. Minimum `44px` height on all touch surfaces — the current `h-9` (36px) default fails this
- **Cards:** Rounded `1.5rem` *(reduced from the current `2.5rem`/`rounded-3xl`, which reads as consumer-app playful on a document-handling product)*. Paper fill, hairline border, diffused shadow `0 20px 40px -15px rgba(14,15,12,0.06)` tinted to the canvas hue. Used only where elevation communicates hierarchy
- **Inputs:** Label above, helper text optional, error below in Weak Red. Focus ring Signal Lime at `2px` offset. No floating labels. `44px` minimum height
- **Score Display:** The readiness number is the product's hero object. Mono font, large, always tier-coloured, always paired with the tier bar and a plain-language sentence. It must never render in a tier colour that contradicts its value
- **Loaders:** Skeletal shimmer matching the exact layout dimensions and corner radius of the content being loaded. No circular spinners
- **Empty States:** A composed prompt showing what the populated state looks like plus one clear action. Never a bare "No data" line
- **Error States:** Inline and contextual, adjacent to the field or action that failed, with a stated recovery path

## 5. Hero Section

- **Asymmetric split:** Left column carries eyebrow, headline, subhead, and one CTA. Right column carries a real product artefact — a rendered readiness score card showing an actual destination, tier-coloured bar, and a missing-document line. The current centered, text-only hero is banned at this variance level
- **Show the product:** Travora's entire value proposition is "see your score." Nobody should have to sign up to find out what a score looks like. The hero artefact *is* the argument
- **Single CTA:** One primary action. The current secondary "Learn More" button is removed — it competes with the primary and sends users sideways
- **No filler chrome:** No "Scroll to explore", no bouncing chevrons, no scroll arrows
- **No emoji:** The current `🌍 AI-powered visa intelligence` badge becomes a text eyebrow. Emoji in a hero badge is a top-tier AI tell

## 5b. Surface Rhythm

The home page alternates three surfaces so it reads as a sequence of moves rather than one long sheet. Section order is deliberate, not decorative:

| Section | Surface | Why |
|---|---|---|
| Hero | Sage canvas | Calm open; the score card carries the colour |
| How it works | **Ink** | Lime step numerals on ink make the sequence the focal point |
| Destination explorer | Sage canvas | Data-dense — maximum legibility, no surface competing with it |
| Features | Paper white | Quiet reading surface between two loud ones |
| Trust | **Ink** | A security statement reads as more serious on a dark surface |
| Pricing | Paper white | Comparison needs neutrality; the featured tier supplies the ink |
| FAQ | Sage canvas | Long-form reading |
| Closing CTA | **Lime** | The only full-bleed accent on the page |
| Footer | Ink | Resolves against the lime band above it |

**Rules for this rhythm:**

- **Lime appears at full bleed exactly once.** The closing CTA is the only section that carries the accent as a background. Used twice, it stops meaning "act here" — which is the entire job of the accent.
- **Never white text on lime.** Lime `#9FE870` is a light colour; white on it fails contrast badly. Text on lime is always Ink, and the button there uses the `inverse` variant, because a lime primary button on a lime band is invisible.
- **Ink sections set inherited colour.** `.surface-ink` sets its children's base colour, with `.surface-muted`, `.surface-hairline` and `.surface-panel` for the secondary tiers. Don't hand-annotate every child with an override.
- **Never two ink sections adjacent.** They merge into a single undifferentiated block and the rhythm collapses.
- **Scores never render on ink or lime.** Tier colours (green/amber/red) are calibrated against light surfaces; on ink the amber and red tiers lose their distinction, which breaks the one thing the score must communicate.

## 6. Layout Principles

- **Grid-first:** CSS Grid for structural layout. No flexbox percentage math, no `calc()` width hacks
- **No overlapping:** Every element occupies its own spatial zone. No absolute-positioned content stacked over content
- **Feature sections:** The equal-column card row is banned. Features alternate in a 2-column zig-zag; process steps run as a numbered vertical rail with a connecting line, not three identical tiles
- **Containment:** `max-width: 1280px` centered, with padding `1rem` mobile → `2rem` tablet → `4rem` desktop
- **Full-height:** `min-h-[100dvh]` only. The current `min-h-screen` on the hero causes the iOS Safari address-bar jump
- **Section rhythm:** Vertical gaps at `clamp(3rem, 8vw, 6rem)`

## 7. Responsive Rules

Mobile-first is a hard requirement — the Ghanaian market is overwhelmingly mobile, and this is the primary traffic assumption.

- **Collapse (< 768px):** All multi-column layouts become a single column. No exceptions. Hero artefact stacks below the headline
- **No horizontal scroll:** Horizontal overflow at any viewport is a critical failure
- **Typography:** Headlines scale via `clamp()`. Body never below `1rem`
- **Touch targets:** `44px` minimum on every interactive element. Buttons go full-width on mobile
- **Navigation:** The current desktop nav renders five buttons that wrap into a cramped stack on mobile. Collapse to a single clean menu below `768px`
- **Test viewports:** `375px`, `390px`, `768px`, `1024px`, `1440px`

## 8. Motion & Interaction

Restrained at Motion Level 4. Implementation intent for the coding phase:

- **Physics:** Spring-based, `stiffness: 100, damping: 20`. No linear easing
- **Entrance:** Sections fade and rise `12px` on scroll into view. Lists stagger at `60ms` per item
- **Score bar:** Fills from zero on mount over `800ms`. This is the one animation that carries meaning — it makes the score feel measured rather than asserted
- **Buttons:** `translateY(1px)` press. No glow, no scale bounce
- **Hardware:** Animate `transform` and `opacity` exclusively. Never `top`, `left`, `width`, `height`
- **No perpetual loops:** The skill's default calls for infinite micro-loops on active components. Suppressed here — a permanently pulsing element on a page where someone is entering financial data reads as an unresolved alert, not as polish
- **Respect `prefers-reduced-motion`:** All motion disabled when requested

## 9. Anti-Patterns (Banned)

Verified against the current Travora codebase; items marked **[found]** exist today and are being corrected.

- **[found]** Emoji in UI — `🌍` hero badge, `📊 📄 🌍 🗂️` feature icons, `✈️ 🌍` form headings, `✅ ⚠️ ⚖️` result card titles. Replace with `lucide-react` icons (already a dependency)
- **[found]** `Inter` font — replace with Outfit + JetBrains Mono
- **[found]** Centered hero at this variance level — replace with asymmetric split
- **[found]** Two competing hero CTAs — reduce to one
- **[found]** Equal-column card grid on features and process steps — replace with zig-zag and numbered rail
- **[found]** `min-h-screen` on the hero — replace with `min-h-[100dvh]`
- **[found]** `rounded-3xl` (2.5rem) applied universally — reduce to `1.5rem`
- **[found]** `font-black` (900) headings — cap at 700
- **[found]** Sub-44px touch targets (`h-9` button default)
- **[found]** Insufficient contrast on muted text (`#868685` on sage = 3.4:1, below WCAG AA)
- **[found]** Semantic colour asserted without logic — `Dashboard.tsx` renders every readiness score in strong green regardless of value. This is the most serious issue in the review: it is not a taste problem but a trust problem, because it tells a user with a weak application that they are ready
- No pure black `#000000`
- No neon or outer-glow shadows
- No second accent colour
- No gradient text on headers
- No custom mouse cursors
- No overlapping elements
- No generic placeholder names ("John Doe", "Acme", "Nexus")
- No fake round numbers — score examples use organic values (`72`, `47`), never `99.99%` or `50%`
- No AI copywriting clichés — "Elevate", "Seamless", "Unleash", "Next-Gen", "Revolutionize"
- No filler UI text — "Scroll to explore", "Swipe down", scroll arrows, bouncing chevrons
- No broken image links — `picsum.photos/seed/{id}/800/600` or inline SVG only
- No circular loading spinners — skeletal shimmer only
- No `z-index` spam — reserved for Navbar, Modal, Overlay
- No unmodified `shadcn/ui` defaults — radii, colours, and shadows are customised to this system

---

## Product-Specific Additions

Beyond the skill's generic surface, three rules exist because of what Travora specifically is:

1. **The score must never lie.** Every rendering of a readiness score — dashboard, result page, PDF report, hero mockup — derives its colour from `scoreTier()` in `src/lib/visaScore.ts`. No hardcoded tier colours anywhere.

2. **Readiness is not approval.** Every score display carries the framing that it measures application completeness, not embassy outcome. This is both an honesty requirement and legal positioning — it already exists in the README and must be visible in the UI.

3. **Currency figures are mono and explicit.** Every money value renders in JetBrains Mono with its currency code visible. A user in Accra reading a funds threshold must never be uncertain whether a figure is cedis or dollars.

---

*Attribution: generated with the `stitch-design-taste` skill, adapted from the open-source `taste-skill` project by leonxlnx (MIT).*
