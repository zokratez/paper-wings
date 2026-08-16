# THE FIRST FOLD — Onboarding Intro + Design Language

Companion to `PAPER-WINGS-V2-BUILD-SPEC.md`. This document owns the first-run experience and the app-wide East Asian design language. Codex implements motion/code; Grok delivers image assets against Section 6 briefs. Sam approves art at M2 and audio at M5.

---

## 1. Concept — "The First Fold"

One 25-second story that IS the product: paper's oldest dream of flight (the origami crane) handed down to the child's paper airplane.

Narrative logic: the red-crowned crane is the bird in Sam's reference clip and the most iconic fold in origami (orizuru). In Chinese art it symbolizes longevity and good fortune; in Japanese tradition, peace and the thousand-cranes wish. The intro folds a crane first, then refolds it into a plane — establishing the lineage, and explaining why cranes fly alongside the player in-game as companions. Parents get the cultural story; kids get magic.

Influence, not costume. Named sources, applied precisely:
- **Shan shui** (Chinese landscape painting): layered mountain silhouettes with mist bands between depth planes.
- **Ukiyo-e** (Japanese woodblock): flat color blocking, stylized cumulus forms, strong horizon composition.
- **Sumi-e** brushwork: the logotype only. Never body text.
- **Washi** paper: surface texture for backgrounds, cards, and buttons.
- **Hanko / yinzhang seal**: a vermilion square seal as the brand chop and tap-confirmation mark.
- Hard bans: no "chopstick/wonton" display fonts, no gongs, no pagoda clichés, no dragon kitsch.

---

## 2. The sequence — beats, timing, copy

Total ~26s. Skippable ("Skip", brush-edge style, fades in at 3s). Plays once; `hasSeenIntro` flag in AsyncStorage; replayable from Settings → "Watch intro again."

**Beat 1 — The paper (0–6s).** Washi cream field with subtle fiber grain. A single white sheet drifts down like a falling petal (slow sway, 2 arcs). The logotype "Paper Wings World" draws itself as an animated brushstroke (stroke-dashoffset reveal on SVG paths). The vermilion seal stamps beside it with a soft thunk + light haptic. No words besides the title.

**Beat 2 — The lineage fold (6–12s).** The sheet folds itself in 4 elegant moves into an origami crane (procedural: layered polygons with Reanimated rotate/skew — no 3D sim). Each crease: paper foley + haptic tick. Copy fades in: **"Long ago, paper learned to fly."** The crane flaps once. Beat of stillness. It unfolds two moves and refolds into the Classic Dart. Copy: **"Now, fold your own wings."**

**Beat 3 — The reveal (12–20s).** The washi background splits and slides apart like shoji screens (two panels exit left/right). Behind them: the real Region 1 (Wetland Dawn) rendered live in the actual R3F engine — teal water, indigo shan shui ranges with mist bands, orange cumulus. The paper plane launches into the scene; a crane sweeps in and flies alongside for two seconds (the companion moment, foreshadowing gameplay). Camera drifts forward with parallax. This beat reuses Region 1 assets — no duplicate art, and the intro doubles as a living demo of the real renderer.

**Beat 4 — The invitation (20–26s).** Plane banks toward camera and settles. A washi card with brush-edge border rises: single button, **"Begin."** Tap → the seal stamps onto the card (scale-down + thunk + medium haptic) → cross-fade to Plane Select with Classic Dart pre-highlighted.

**Copy lockdown (entire intro = 15 words):** "Long ago, paper learned to fly." / "Now, fold your own wings." / "Begin." Minimal by design — trivial to localize (ES/JP/ZH later).

**First-run continuation (after intro, still onboarding):**
1. Plane Select: coach mark on Classic Dart — "Tap to fold your first plane."
2. Fold cards: built-in "grab a real sheet of paper" prompt (per build spec §5).
3. First flight only: three fading gesture hints — "Drag to steer," "Ride the shimmer" (thermals), "Follow the cranes."
4. Zero permission prompts anywhere. No notifications ask, no tracking, no account. The app asks the child for nothing.

---

## 3. App-wide design language tokens

These tokens govern the whole app, not just the intro.

| Token | Value | Use |
|---|---|---|
| Washi cream | `#F4EFE3` | Backgrounds, cards, buttons — with subtle fiber-grain texture |
| Sumi ink | `#2B2B33` | All linework and text (never pure black) |
| Seal vermilion | `#B03A2E` | The seal mark + key accents ONLY. Restraint is the style |
| Water teal | `#3A9BBF` | Region 1 water, progress accents |
| Indigo range | `#24466F` | Mountains, dark UI moments |
| Cloud orange | `#EF8A4C` | Cumulus, badge gold-adjacent warmth |
| Dusk gradient | `#79C1AF → #F2B27A` | Sky domes |
| Patchwork sage/olive | `#8FAF63` / `#C8C879` | Region 2 fields |

- **Typography:** brush-calligraphic style for the logotype ONLY (delivered as SVG art by Grok, not a font). All functional UI text in a rounded humanist sans (Nunito, OFL license, $0), large sizes, WCAG-AA contrast — kids aged 6 must read every button.
- **Motion language:** everything eases like paper in air. 400–700ms ease-out curves, drift-and-settle. No bounces, no snappy pops. Screen transitions = shoji slides or a single paper-fold page turn. Respect the OS reduce-motion flag: static crossfades replace parallax and fold animation.
- **Surfaces:** washi cards with slightly deckled (irregular) edges; hairline sumi-ink borders.
- **Confirmation pattern:** important taps stamp the seal (scale + thunk + haptic). This replaces generic checkmarks app-wide.
- **Sound palette (Sam approves direction at M5):** paper crease foley, single koto/guzheng plucks as punctuation, low wind bed, shakuhachi-like breath swells, one crane call in Beat 3, seal thunk. Sparse — silence is part of the style (ma).

---

## 4. Implementation notes (Codex)

- `IntroSequence` component: Beats 1–2 in RN + Reanimated + SVG layers; Beat 3 mounts the shared R3F `<Canvas>` with Region 1 scene + scripted camera spline; Beat 4 is an RN overlay on the live canvas.
- Fold animation is procedural: 6–8 layered polygons with washi texture, animated via shared values. No Lottie dependency unless a spec amendment approves it.
- Skip button interrupts cleanly at any beat (fade audio 300ms, jump to Plane Select).
- `hasSeenIntro` in AsyncStorage; Settings entry "Watch intro again."
- Sequencing: **M3** ships the skeleton (all beats, placeholder art, timing, skip, flag). **M5** ships full art + audio + haptics.
- Perf guard: Beat 3 must hold 60fps on target iPad; if the intro scene needs a lighter LOD of Region 1, build the LOD, don't fork the art.

## 5. Acceptance criteria (proof-gated, per build spec rule)

- M3 proof recording must show: full intro start-to-finish, a skip mid-Beat-2, and that second launch bypasses the intro.
- M5 proof recording must show: final art + audio intro on device, reduce-motion variant, and the Settings replay path.

## 6. Grok asset briefs (image only, Section 3 palette mandatory)

1. Logotype "Paper Wings World" as sumi-e brushstroke art — layered SVG paths ordered for stroke-reveal animation.
2. Vermilion seal mark (square hanko style, paper-plane glyph inside) — SVG.
3. Washi paper texture, tileable, subtle — 2 variants (light field, card).
4. Crane silhouette sprite set — 3 poses (glide, flap-up, flap-down).
5. Fold-paper face texture (slight tooth, crease-shadow variant).
6. Four concept paintings, one per beat, as art-direction reference for Sam's M2 review.

Every asset delivered against this document; anything off-palette is rejected at review.
