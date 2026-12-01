# V1 (Locked) & V2 (Road-Swap Partition) Plan

Adds a clean **V1 / V2** version switcher in the top-left corner that preserves your current partition untouched as **V1 (Locked)** and introduces **V2**, where **Plot DEFG**, **Binod**, and **Sold Out** share one unified muted archival color (remaining clickable to inspect) while **Sonu**, **Naveen**, **Ravi**, and **Awadhesh** execute the exact 60% inner-to-road land swap.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> All three Phase 1 choices have been confirmed and locked into this plan:

- **V2 Swap Mathematics (Confirmed)**:
  - **Sonu**: `2,774.78 sq ft` (`6,243.25 sq kadi`) in **EHBA** (`+608.72 sq ft` = 60% of `1,014.53 sq ft`) and `0 sq ft` in **EHCD**.
  - **Naveen**: `2,774.78 sq ft` (`6,243.25 sq kadi`) in **EHBA** (`+608.72 sq ft` = 60% of `1,014.53 sq ft`) and `0 sq ft` in **EHCD**.
  - **Ravi**: `1,557.35 sq ft` (`3,504.03 sq kadi`) in **EHBA** + `2,029.06 sq ft` (`4,565.37 sq kadi`) in **EHCD** (Left half) = `3,586.40 sq ft` (`8,069.40 sq kadi`) total.
  - **Awadhesh**: `1,557.35 sq ft` (`3,504.03 sq kadi`) in **EHBA** + `2,029.06 sq ft` (`4,565.37 sq kadi`) in **EHCD** (Right half) = `3,586.40 sq ft` (`8,069.40 sq kadi`) total.
- **Locked Regions Behavior in V2 (Confirmed)**: **Plot DEFG**, **Binod**, and **Sold Out** stay fixed at their exact V1 boundaries, rendered in **one unified muted archival color** so the 4 active plots stand out clearly, while **remaining clickable and keyboard-selectable** to inspect their areas, edges, and coordinates.
- **Inner EHCD Arrangement (Confirmed)**: Inside `Rectangle EHCD` between `Plot DEFG` and `Binod`, the **left half** belongs to **Ravi** (`G–R–R′–F`) and the **right half** belongs to **Awadhesh** (`R–S–S′–R′`).

---

## 1. Overview & Core Concept

- **What It Does**: Introduces dual-plan version comparison (`V1` vs `V2`) directly in the top-left header. **V1** stays permanently locked to your verified 6-part equal-area layout (with Part 5 split into Binod and merged into Sold Out). Switching to **V2** dynamically re-cuts the 3D parcel slabs, road-kerb boundary bollards, projected map labels, edge-length callouts, inspector tables, and standalone HTML export to reflect the 60% road-facing swap for **Sonu** and **Naveen** and the 2-part inner consolidation for **Ravi** and **Awadhesh**.
- **Target Audience / Persona**: Family members and stakeholders comparing the baseline split (**V1**) against the consolidated road-vs-inner exchange (**V2**) with zero ambiguity in areas, road frontage lengths, and coordinates.
- **Key Value**: Lets everyone flip instantly between **V1** and **V2** on the exact same 3D model without losing camera angle, theme, or unit mode (`Kadi` / `Feet`), making it effortless to see how much wider Sonu's and Naveen's road-facing slices become and how cleanly Ravi and Awadhesh split the inner `EHCD` section.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Instant V1 ↔ V2 Switching (Top-Left Header)**:
   - A compact segmented control (`V1` | `V2`) sits directly inside the top-left title bar (plus keyboard shortcut `V` to toggle versions).
   - Switching between **V1** and **V2** preserves the current camera viewpoint, theme (`Light` / `Dark`), unit (`Kadi` / `Feet`), and active owner selection (e.g., if **Sonu** is selected in V1, switching to V2 keeps **Sonu** selected so you immediately watch his `EHCD` piece disappear and his `EHBA` road frontage expand from `2,166.06 sq ft` to `2,774.78 sq ft`!).
2. **Visual Contrast in V2**:
   - **Locked Group (`Plot DEFG`, `Binod`, `Sold Out`)**: Rendered in one calm, unified muted mineral-stone neutral tone in both Light and Dark modes, visually receding behind the four active plots while remaining fully interactive on hover/click/keyboard.
   - **Active Four Shares (`Sonu`, `Naveen`, `Ravi`, `Awadhesh`)**: Styled with warm archival differentiation — cohesive golden-parchment tones for road-only **Sonu** and **Naveen**, and distinct warm sage/amber-ochre accents for two-piece **Ravi** and **Awadhesh** so their paired `EHBA` + `EHCD` pieces read effortlessly together.
   - **Mutual Road (`EHJI`)**: Keeps its signature calm survey green across both V1 and V2.
3. **Inspector & Standalone HTML Parity**:
   - The **Survey Inspector** clearly indicates the active plan (`V1 — Baseline Split (Locked)` vs `V2 — 60% Road-Swap Plan`), lists separate **EHBA** and **EHCD** areas for every owner (explicitly showing `0.0 sq ft` in `EHCD` for Sonu and Naveen in V2, and `2,029.1 sq ft` each for Ravi and Awadhesh), and updates all computed edge lengths and corner coordinates live.
   - **Export HTML** includes the `V1 | V2` toggle inside the downloaded zero-dependency standalone HTML file as well, so offline recipients can compare both versions too.

### Visual Identity & Theme

- **Aesthetic Direction**: Preserves the warm archival drafting paper and ink aesthetic (`Fraunces` display, `Plus Jakarta Sans` UI, `IBM Plex Mono` tabular numerals) across both Light and Dark modes.
- **V2 Color Discipline (60-30-10)**:
  - *Unified Locked Tone (`Plot DEFG`, `Binod`, `Sold Out` in V2)*: Quiet archival ash-stone (`#CFC9BE` / stroke `#847D72` in Light; `#343937` / stroke `#737A76` in Dark) — unmistakably grouped as untouched without visually disappearing.
  - *Active 4 Shares (`Sonu`, `Naveen`, `Ravi`, `Awadhesh` in V2)*: Warm archival vellum/ochre and warm sienna-amber contrasts that harmonize with the brass accents (`#9A632C` light / `#D49B54` dark).
- **Controls & Accessibility**: Top-left `V1 | V2` segmented buttons stay single-line (`whitespace-nowrap shrink-0`), maintain `>= 36px` height, include `aria-pressed` states and visible focus rings, and never introduce `backdrop-filter` over WebGL.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Exact Closed-Form Area Cuts for V2 Road Boundary (`ABJI`)**
  - *Chosen Approach*: Solve the exact cumulative area fractions for V2 directly through our quadratic Shoelace solver (`solveEqualAreaRoadT`) so the tilted road-side boundaries `K–K′`, `L–L′`, `M–M′` hit the exact target areas down to `0.01 sq ft`:
    - `K` (Sonu / Naveen divider): `2,774.78 / 12,996.38` = `21.3504%` of `ABJI` (`6,243.25 sq kadi`)
    - `L` (Naveen / Ravi divider): `5,549.56 / 12,996.38` = `42.7008%` of `ABJI` (`12,486.51 sq kadi`)
    - `M` (Ravi / Awadhesh divider): `7,106.91 / 12,996.38` = `54.6837%` of `ABJI` (`15,990.54 sq kadi`)
    - `N` (Awadhesh / Binod divider): **Unchanged** at exact `8/12` (`66.6667%`) of `ABJI` — guaranteeing Binod and Sold Out do not shift by even `0.001` kadi!
    - `O` (Binod / Sold Out divider): **Unchanged** at exact `9/12` (`75.0000%`) of `ABJI`!
  - *Why*: Guarantees exact 60% exchange fidelity (`+608.72 sq ft` each to Sonu & Naveen, `-608.72 sq ft` each from Ravi & Awadhesh) and guarantees zero movement on Binod's and Sold Out's borders.

- **Decision 2: Exact Inner `EHCD` Consolidation for Ravi & Awadhesh**
  - *Chosen Approach*: In `Rectangle EHCD`, drop the V1 intermediate cuts `P/P′` and `Q/Q′`, leaving the single exact midpoint divider `R/R′` (`4/12 = 1/3` of `FHCG`, i.e., exact midpoint between `F/G` and `S/S′`) so **Ravi** takes `G–R–R′–F` (`2,029.06 sq ft`) and **Awadhesh** takes `R–S–S′–R′` (`2,029.06 sq ft`), while `S/S′` and `T/T′` remain locked at their exact V1 coordinates for **Binod** and **Sold Out**.
  - *Why*: Eliminates unnecessary vertices on Ravi's and Awadhesh's merged inner parcels so edge lengths on the 3D map read cleanly (`G–R`, `R–R′`, `R′–F`, `F–G`, etc.).

- **Decision 3: Seamless 3D Version Group Swapping (No Renderer Tear-Down)**
  - *Chosen Approach*: Build both **V1** and **V2** parcel slab groups (and kerb cut bollards) inside the existing WebGL scene and toggle group visibility + raycast target list on version switch, triggering `requestRender()`.
  - *Why*: Instant zero-flicker switching between V1 and V2 while preserving exact camera orientation, lighting, environment reflections, and smooth damped animations.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                     Versioned Cadastral Math Engine                      │
│  PlanVersion = 'v1' | 'v2'                                               │
│  ┌────────────────────────────────┐  ┌────────────────────────────────┐  │
│  │  V1 Dataset (LOCKED)           │  │  V2 Dataset (60% Road Swap)    │  │
│  │  • 4 equal shares (Sonu..Awad.)│  │  • Sonu, Naveen: EHBA +608.72  │  │
│  │  • Binod (½), Sold Out (1½)    │  │    sq ft (0 in EHCD)           │  │
│  │  • DEFG blue, Mutual green     │  │  • Ravi, Awadhesh: EHBA -608.72│  │
│  └───────────────┬────────────────┘  │    sq ft + 2 equal EHCD halves │  │
│                  │                   │  • DEFG, Binod, Sold Out: one  │  │
│                  │                   │    unified muted locked color  │  │
│                  │                   └───────────────┬────────────────┘  │
└──────────────────┼───────────────────────────────────┼───────────────────┘
                   └─────────────────┬─────────────────┘
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                           App UI State                                   │
│  planVersion ('v1'|'v2') · selectedRegionId · hoveredRegionId            │
│  unit ('kadi'|'feet') · theme ('light'|'dark') · cameraPreset            │
└──────────────┬────────────────────────┬──────────────────────┬───────────┘
               ▼                        ▼                      ▼
┌─────────────────────────┐  ┌─────────────────────┐  ┌────────────────────┐
│   Top-Left Header Bar   │  │  3D Survey Viewport │  │  Survey Inspector  │
│  • Plot ABCD Title      │  │  • V1 & V2 Slab     │  │  • Active Plan Tag │
│  • [ V1 | V2 ] Switcher │  │    Groups + Bollards│  │  • Separate EHBA & │
│    (shortcut: V)        │  │  • Live Projected   │  │    EHCD Areas      │
│                         │  │    Labels & Edges   │  │  • Edge Lengths &  │
│                         │  │                     │  │    Coordinates     │
└─────────────────────────┘  └─────────────────────┘  └────────────────────┘
                                                               │
                                                               ▼
                                                      ┌────────────────────┐
                                                      │ Standalone HTML    │
                                                      │ Exporter (V1 + V2) │
                                                      └────────────────────┘
```

### Data Model & State

- **`SurveyPlanData`**: Immutable bundle containing `version` (`'v1' | 'v2'`), `label`, `summary`, `points` (version-specific coordinates `A`–`T′`), `regions` (all 9 computed regions with exact Shoelace areas, separate `ehbaArea` & `ehcdArea`, edges, and coordinates), `regionById`, and `surfaceRegions`.
- **`planVersion` State**: Defaults to `'v1'` (or switches instantaneously on click / `V` key). All downstream consumers (`SurveyScene3D`, `SurveyInspector`, `ControlDock`, `exportStandaloneHtml`) read directly from `SURVEY_PLANS[planVersion]`.

### Interactive Component & State Mapping

- **Top-Left `V1 | V2` Switcher -> State**: Updates `planVersion` while keeping `selectedRegionId`, `unit`, `theme`, and `cameraPreset` intact so the user can watch any owner's boundaries and areas transform directly in place.
- **3D Survey Viewport -> Active Version Slabs**: Toggles visibility between `v1SlabsGroup` / `v2SlabsGroup` (and corresponding road-cut bollards `K–O`), updates the raycaster's pickable mesh list to the active version's slabs, recomputes projected parcel/vertex/edge DOM labels for the active plan, and triggers `requestRender()`.
- **Survey Inspector -> Active Version Data**: Displays the active plan's regions, separate `EHBA` and `EHCD` areas (including explicit `0.0 sq ft` in `EHCD` for Sonu and Naveen in V2, and `Locked` visual indicator tags for DEFG, Binod, and Sold Out in V2), edge lengths, and coordinates.
- **Export Standalone HTML -> Dual-Version Offline File**: Embeds both `V1` and `V2` coordinate registries and region definitions inside the downloaded single `.html` file with a matching top-left `V1 | V2` switch.
