# PAPER WINGS WORLD — V2 BUILD SPEC (Rendition 2)

Owner: Sam / ooabi LLC
Consultant + verifier: Claude (Francisco)
Code executor: Codex (sole)
Art executor: Grok (image assets only — no code on this project)
Status: Direction approved by Sam — July 8, 2026

Tagline (locked, carried over): **Fold real paper airplanes. Fly them over the real world.**

---

## 0. Decision record — why v2 exists

- **V1 (Unity, `zokratez/paper-wings-world`) is archived as reference only.** It claimed "Phase 7 ~95%" with no playable build: IAP was a PlayerPrefs simulation, Supabase never reached production, the privacy policy was a placeholder, zero device builds existed, and the working tree was dirty. Root cause is structural: Unity's decisive assembly (scene wiring, serialized references, prefab links, pressing Play) happens inside an Editor GUI that no remote agent can operate or verify. Artifact volume substituted for a running game.
- **V2 iron rule that prevents a repeat:** a milestone is DONE only when Sam attaches a device screen recording to its Linear issue. No recording = not done, regardless of merged code. Codex never marks its own milestone complete.
- **Stack:** Expo + React Native + TypeScript + three.js via react-three-fiber on expo-gl. Same pipeline as Huh? and paco-mobile: Codex writes code → Claude reviews diffs → EAS builds → Sam's device proves it. Nothing in the build requires a GUI editor.
- **Monetization: paid upfront.** Launch price $3.99 (Sam confirms at submission). Consequence — DELETED from scope entirely: RevenueCat, IAP, paywall, restore purchases, unlock manager, user accounts, all backend services. All content included in the price.
- **Folding v1: illustrated animated step cards.** The child folds a real sheet of paper along with the cards, then flies its digital twin. Interactive 3D folding is explicitly deferred to v2+.
- **Privacy posture: collect nothing.** Local-only progress. Apple privacy label "Data Not Collected." Kids Category, with a parental gate wrapping the only external link (privacy policy).

---

## 1. Product definition

| Field | Value |
|---|---|
| Name | Paper Wings World |
| Audience | Kids ~6–12 with parents; calm, zero fail states, educational without feeling like school |
| Platforms | iOS first (iPad + iPhone), landscape orientation. Android only after iOS revenue proof |
| Price | $3.99 paid upfront. No IAP. No ads. No accounts |
| Content v1 | 8 planes + 3 regions, all included |
| Core fantasy | "I folded this plane with my own hands, and now I'm flying it" |
| Fail states | None. Minimum-speed floor and ground recovery mean the plane never crashes or stalls dead |

Core loop: Hub → pick plane → fold along with cards (real paper in hand) → pick region → launch gesture → fly → summary → badges/PBs.

---

## 2. Art direction (source: Sam's reference clip, 05-19-2026)

The clip is a painterly red-crowned-crane animation. It is the aesthetic bible, not the literal subject — the player object is always a paper plane.

- **Style:** painterly flat illustration in motion. Anime-background / gouache feel. NOT low-poly-geometric, NOT photoreal, NOT PBR.
- **Palette (eyeballed from frames — approximate, Grok matches to clip):** water teal `#3A9BBF`, deep indigo ranges `#24466F`, sunset-cloud orange `#EF8A4C`, cream `#F4EFE3`, dusk sky gradient `#79C1AF → #F2B27A`, farmland patchwork sage/olive `#8FAF63` `#C8C879`, roof red `#C0533A`. Maximum ~8 colors per region.
- **Rendering rules:** flat/toon shading (2–3 band ramp max), no realtime shadows (soft blob under the plane only), heavy layered fog tinted in the region palette, strong silhouettes, gradient sky dome, painterly billboard clouds.
- **Wildlife:** red-crowned cranes as ambient companions — a small flock crosses the flight path once per flight. That is the "whoa" moment for a kid.
- **Reference frames** extracted from the clip live at `art/reference/` in the repo (Sam supplies the clip file).

---

## 3. Architecture

| Layer | Choice |
|---|---|
| Framework | Expo, latest stable SDK, managed workflow, TypeScript |
| 3D | `three` + `@react-three/fiber` + `@react-three/drei` (native) on `expo-gl` |
| UI | React Native + Reanimated (hub, fold cards, summary screens) |
| Feel | `expo-haptics`, `expo-audio` |
| State | zustand |
| Persistence | AsyncStorage — JSON progress: PBs per plane×region, badges. Local only |
| Backend | NONE. No auth, no analytics SDKs, no network calls at runtime |
| Builds | EAS under `@ooabisabi`. New repo: `github.com/zokratez/paper-wings`. Bundle: `com.ooabisabi.paperwings` (new — do not reuse v1 bundle) |

**Performance budget:** 60fps on iPad; 60 target / 30 floor on iPhone. Under ~60 draw calls in flight. No postprocessing in v1.

**Content is data:** `/content/planes/*.json` and `/content/regions/*.json`. Adding a plane = new JSON + assets, zero engine code changes.

---

## 4. Flight model (ported from v1 docs — ~150 lines of math, no physics engine dependency)

Fixed 60 Hz step inside a `useFrame` accumulator. Plane state: `{ position, velocity, quaternion, angularVelocity }`. Per tick:

1. Gravity.
2. Lift = forwardSpeed × liftCoefficient × glideEfficiency × (1 + angle-of-attack term), applied along local up.
3. Drag opposing velocity, softened by ÷ max(speed, 1).
4. Auto-level torque toward world-up, scaled by `stability` ("paper plane wants to fly level").
5. Wind = region base vector + sine variation, scaled by `windSensitivity`.
6. Minimum-speed floor: forward push when speed < minSpeed — no stalls, ever.
7. Ground recovery: below `recoveryHeight` and sinking → upward assist and damped descent — no crashes, ever. Peaceful mode is the default and only mode.
8. Input: touch drag X → roll torque (clamp ~1.3), Y → pitch torque (clamp ~1.0). Optional device tilt for bank on tablets. Smoothed.
9. Thermals: cylinder trigger volumes; upward force × windSensitivity, stronger near the axis; visualized as shimmer + rising motes.

Per-plane tuning knobs (exactly five, values ported from the v1 `.asset` files): `baseSpeed`, `glideEfficiency`, `stability`, `windSensitivity`, `thermalMultiplier`.

---

## 5. Screen flow

Hub → **Plane Select** (grid of 8, name + difficulty + one-line personality) → **Fold Cards** (4–6 illustrated steps; prompt to grab a real sheet of paper; big friendly "I folded it!" button → small confetti) → **Region Select** (3 painterly cards) → **Launch** (pull-back-and-release gesture) → **Flight** (minimal HUD: distance, time; pause) → **Summary** (distance, glide time, personal best, badge progress, "Fly again") → **Progress** (PBs and bronze/silver/gold mastery per plane×region).

Parental gate (press-and-hold 3s + simple math question) wraps the single external link (hosted privacy policy). Nothing else leaves the app.

**First-run onboarding:** governed by companion doc `ONBOARDING-INTRO-DESIGN.md` ("The First Fold") — a ~26s skippable painterly intro (washi title → crane-to-plane lineage fold → shoji reveal into live Region 1 → Begin card with seal), then guided first fold and three fading flight hints. Zero permission prompts anywhere in the app.

---

## 6. Content spec

**Planes — 8, carried from v1** (tuning values and fold-step text ported from v1 assets and `notes/Game-Features/Paper-Airplanes.md`; all illustrations regenerated by Grok in the Section 2 style):

| # | Plane | Difficulty | Personality |
|---|---|---|---|
| 1 | Classic Dart | Beginner | Fast and straight — the universal starter |
| 2 | The Ring | Beginner | Weird and wonderful — the science one |
| 3 | Loop Plane | Beginner | Loves stunts and loops |
| 4 | Nakamichi Glider | Intermediate | Long, graceful flights |
| 5 | Stealth Glider | Intermediate | Stays aloft forever |
| 6 | Light Spinner | Intermediate | Corkscrew fun |
| 7 | Canard | Advanced | The aerodynamics lesson |
| 8 | The Bird | Advanced | Maximum distance |

**Regions — 3:**

| # | Region | Source | Notes |
|---|---|---|---|
| R1 | Wetland Dawn | Clip frames 1–11 | Crane lake, teal water, orange cumulus reflections |
| R2 | Patchwork Valley | Clip final frames | Rolling quilted farmland, red roofs, hedgerows — the money shot |
| R3 | Canyon Dusk | Kept from v1 | Layered mesas in indigo/orange for contrast. **Sam may veto/swap at the M2 art review** |

---

## 7. Milestones — proof-gated

**Rule: DONE = Sam's screen recording attached to the Linear issue. Nothing else counts.**

| ID | Milestone | Contents | Proof | Sam time |
|---|---|---|---|---|
| M0 | Boot | New repo, Expo app runs on Sam's device (Expo Go or dev build): gradient sky dome + ground plane at 60fps | 10s recording | ~5 min |
| M1 | Flight core | Paper plane mesh, full Section 4 force model, touch controls, chase camera over placeholder terrain | 30s controlled-flight recording | ~10 min |
| M2 | Region 1 art | Wetland Dawn full art pass: fog, clouds, thermal shimmer, crane flock event, HUD. **Sam art go/no-go gate** | Recording | ~15 min |
| M3 | Full loop | Hub, plane select, fold cards for 2 planes, launch gesture, summary, local PBs, first-run intro skeleton (all beats, placeholder art, skip, `hasSeenIntro`) | Full-loop recording incl. intro + skip + second-launch bypass | ~10 min |
| M4 | Content complete | All 8 planes tuned + illustrated, Regions 2–3, badges | Recording per region | ~15 min |
| M5 | Polish | Audio per ONBOARDING-INTRO-DESIGN.md §3 sound palette (**Sam approves direction here**), intro full art + audio + haptics, app icon, parental gate, reduce-motion variants, perf pass on oldest target device | Recording + fps readout + reduce-motion + Settings replay | ~15 min |
| M6 | Ship | EAS production build; App Store Connect: Kids Category + age band, price, screenshots (Grok-assisted), privacy label "Data Not Collected," hosted privacy policy, submit | "Waiting for Review" screenshot | ~1–2 hrs (Apple paperwork) |

Cadence is gated by proofs, not dates. If Sam's 5–15 minute proof loops keep flowing, M0–M1 land within the first week of Codex work.

---

## 8. Division of labor

- **Sam:** records proofs, art/audio go-no-go at M2/M5, App Store tasks at M6, final price call. Zero terminal work.
- **Claude:** owns this spec, reviews every diff, gatekeeps milestones, maintains Linear hygiene, appends lessons to the PACO Build Playbook at each milestone.
- **Codex:** writes all code, all commits, small PRs (one concern each), never closes its own milestone.
- **Grok:** image assets only — fold-step illustrations (~40 total), region concept art, app icon, store screenshots. Every asset delivered against a written brief using the Section 2 palette. No code on this project.

---

## 9. Rules for Codex (inherits Sam's CLAUDE.md)

Read full files before edits. One fix per commit. Surgical changes only. No guessing. Don't touch what works. Push back when a request breaks things. Never claim done without evidence. Read the diff before commit.

V2 additions: no new dependencies without a spec amendment approved by Sam; content lives in JSON, never hard-coded; every PR description names the milestone it serves; any change to the five flight knobs' semantics requires a spec amendment.

---

## 10. Cost + calendar guardrails

- New spend: **$0.** Existing Apple developer account, existing EAS, existing Codex/Grok plans. Any paid asset, font, or service requires Sam's pre-approval in writing.
- Paper Wings is an **evening lane.** It never touches Money Path dates (M7 go/no-go Aug 16) and never displaces the 4242 merch-card test, which remains Sam's top Sam-only action.

---

## 11. Salvage manifest from v1 repo

**Port:** the 8 plane tuning values (from `.asset` files), fold-step text (`notes/Game-Features/`), region wind/thermal parameters, physics constants, and the success criteria in `notes/Roadmap/Vision.md`.
**Ignore:** all C#, all Unity scenes, prefabs, and editor tools.

---

## 12. Open items on Sam

1. Final price — $3.99 is the default unless changed at M6.
2. Region 3 veto/swap at the M2 art review.
3. Audio direction in words at M5 (describe the clip's sound whenever convenient — ambient pads, wind, music-forward, near-silence).
4. Confirm app name ships as "Paper Wings World."
