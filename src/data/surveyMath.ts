export type UnitMode = 'kadi' | 'feet';
export type ThemeMode = 'light' | 'dark';
export type PlanVersion = 'v1' | 'v2';
export type RegionCategory = 'partition' | 'inner-plot' | 'mutual-road' | 'boundary';
export type BlockZone = 'EHBA' | 'EHCD' | 'ALL';

export interface Point2D {
  id: string;
  x: number; // kadi (west-to-east, origin x=0 along AD)
  y: number; // kadi (south-to-north, origin y=0 at road corner B)
  tier: 'primary' | 'cut';
}

export interface ComputedEdge {
  from: string;
  to: string;
  label: string;
  lengthKadi: number;
  lengthFeet: number;
  midpoint: { x: number; y: number };
  angleRad: number;
}

export interface ComputedPiece {
  label: string;
  zone: BlockZone;
  vertexIds: string[];
  points: Point2D[];
  areaSqKadi: number;
  areaSqFt: number;
  perimeterKadi: number;
  centroid: { x: number; y: number };
  edges: ComputedEdge[];
}

export interface ComputedRegion {
  id: string;
  shortName: string;
  name: string;
  shareLabel: string;
  subtitle: string;
  category: RegionCategory;
  lockedInVersion: boolean;
  pieces: ComputedPiece[];
  areaSqKadi: number;
  areaSqFt: number;
  ehbaAreaSqKadi: number;
  ehbaAreaSqFt: number;
  ehcdAreaSqKadi: number;
  ehcdAreaSqFt: number;
  percentOfWhole: number;
  totalPerimeterKadi: number;
  uniqueVertices: Point2D[];
  focusCenter: { x: number; y: number };
  colors: {
    light: { fill: string; stroke: string; accent: string };
    dark: { fill: string; stroke: string; accent: string };
  };
  baseElevation: number;
}

export interface GivenLengthEntry {
  id: string;
  segment: string;
  breakdown: string;
  valueKadi: number;
  approx?: boolean;
  group: 'outer' | 'inner' | 'access';
}

export interface ZoneSummary {
  id: string;
  name: string;
  description: string;
  areaSqKadi: number;
  areaSqFt: number;
  percentOfWhole: number;
}

export interface SurveyPlanData {
  version: PlanVersion;
  badge: string;
  title: string;
  summary: string;
  points: Record<string, Point2D>;
  regions: ComputedRegion[];
  regionById: Record<string, ComputedRegion>;
  surfaceRegions: ComputedRegion[];
  twoBlockSummary: ZoneSummary[];
}

export const KADI_PER_FOOT = 1.5;
export const SQ_KADI_PER_SQ_FT = 2.25;

// ============================================================================
// SHARED OUTER & STRUCTURAL GEOMETRY (kadi)
// - Upper rectangle EHCD is horizontal:
//     D(0, 296), C(212.3, 296), E(0, 162), H(x_H, 162)  [ED = HC = 134]
// - Lower block EHBA carries the 29 kadi tilt on road side AB:
//     A(0, 29) [AE = 133, DA = 267], B(x_B, 0) [BH = 162, BC = 296]
//     x_B = sqrt(209.5^2 - 29^2) = 207.483132... so |AB| = 209.50 exact.
// - Mutual Road EHJI is a horizontal 7.5 kadi strip directly below EH:
//     I(0, 154.5) [AI = 125.5], J(x_J, 154.5) [BJ ≈ 154.5]
// ============================================================================
const Y_TOP = 296.0;
const Y_EH = 162.0;
const Y_IJ = 154.5;
const Y_A = 29.0;
const Y_B = 0.0;

const AB_GIVEN = 209.5;
const CD_GIVEN = 212.3;
const X_B = Math.sqrt(AB_GIVEN * AB_GIVEN - (Y_A - Y_B) * (Y_A - Y_B));
const X_C = CD_GIVEN;

const xOnBC = (y: number) => X_B + ((X_C - X_B) * (y - Y_B)) / (Y_TOP - Y_B);
const X_H = xOnBC(Y_EH);
const X_J = xOnBC(Y_IJ);

const X_G = 110.0; // DG = 110, GC = 102.3
const X_F = 108.0; // EF = 108

// Closed-form quadratic equal-area solver for road-side quadrilateral ABJI:
// 2 * Area(t) = a * t^2 + b * t
const QUAD_A = X_J * Y_A;
const QUAD_B = (X_B + X_J) * (Y_IJ - Y_A);
const QUAD_TOTAL = QUAD_A + QUAD_B;
const ABJI_AREA_SQ_KADI = QUAD_TOTAL / 2;

// Upper inner zone FHCG area (parallel horizontal GC & FH, height 134)
const FHCG_AREA_SQ_KADI = (((X_C - X_G) + (X_H - X_F)) / 2) * (Y_TOP - Y_EH);

function solveEqualAreaRoadT(fraction: number): number {
  const target = fraction * QUAD_TOTAL;
  return (-QUAD_B + Math.sqrt(QUAD_B * QUAD_B + 4 * QUAD_A * target)) / (2 * QUAD_A);
}

const ROAD_CUT_IDS = ['K', 'L', 'M', 'N', 'O'] as const;
const INNER_CUT_IDS = ['P', 'Q', 'R', 'S', 'T'] as const;

function makeBasePrimaryPoints(): Record<string, Point2D> {
  return {
    A: { id: 'A', x: 0, y: Y_A, tier: 'primary' },
    B: { id: 'B', x: X_B, y: Y_B, tier: 'primary' },
    C: { id: 'C', x: X_C, y: Y_TOP, tier: 'primary' },
    D: { id: 'D', x: 0, y: Y_TOP, tier: 'primary' },
    E: { id: 'E', x: 0, y: Y_EH, tier: 'primary' },
    F: { id: 'F', x: X_F, y: Y_EH, tier: 'primary' },
    G: { id: 'G', x: X_G, y: Y_TOP, tier: 'primary' },
    H: { id: 'H', x: X_H, y: Y_EH, tier: 'primary' },
    I: { id: 'I', x: 0, y: Y_IJ, tier: 'primary' },
    J: { id: 'J', x: X_J, y: Y_IJ, tier: 'primary' },
  };
}

function buildVersionPoints(
  roadFractions: readonly [number, number, number, number, number],
  innerFractions: readonly [number, number, number, number, number],
): Record<string, Point2D> {
  const pts = makeBasePrimaryPoints();

  ROAD_CUT_IDS.forEach((id, idx) => {
    const t = solveEqualAreaRoadT(roadFractions[idx]);
    pts[id] = {
      id,
      x: t * X_B,
      y: Y_A * (1 - t),
      tier: 'cut',
    };
    const primeId = `${id}'`;
    pts[primeId] = {
      id: primeId,
      x: t * X_J,
      y: Y_IJ,
      tier: 'cut',
    };
  });

  INNER_CUT_IDS.forEach((id, idx) => {
    const f = innerFractions[idx];
    pts[id] = {
      id,
      x: X_G + f * (X_C - X_G),
      y: Y_TOP,
      tier: 'cut',
    };
    const primeId = `${id}'`;
    pts[primeId] = {
      id: primeId,
      x: X_F + f * (X_H - X_F),
      y: Y_EH,
      tier: 'cut',
    };
  });

  return pts;
}

// ============================================================================
// V1 CUTS (LOCKED): 4 equal shares (Sonu..Awadhesh) + Binod (½) + Sold Out (1½)
// ============================================================================
const V1_CUT_FRACTIONS = [2 / 12, 4 / 12, 6 / 12, 8 / 12, 9 / 12] as const;
const V1_POINTS = buildVersionPoints(V1_CUT_FRACTIONS, V1_CUT_FRACTIONS);

// ============================================================================
// V2 CUTS (60% ROAD-SWAP PLAN):
// - Base 1-share areas:
//     baseRoad  = ABJI / 6  (4,873.64 sq kadi = 2,166.06 sq ft)
//     baseInner = FHCG / 6  (2,282.68 sq kadi = 1,014.53 sq ft)
// - Swap bonus = 60% of baseInner (1,369.61 sq kadi = 608.72 sq ft):
//     Sonu (road only):      baseRoad + 0.60 * baseInner = 2,774.78 sq ft
//     Naveen (road only):    baseRoad + 0.60 * baseInner = 2,774.78 sq ft
//     Ravi (road portion):   baseRoad - 0.60 * baseInner = 1,557.35 sq ft
//     Awadhesh (road):       baseRoad - 0.60 * baseInner = 1,557.35 sq ft
//     Binod (locked):        0.5 * baseRoad (N = 8/12 -> O = 9/12 UNCHANGED)
//     Sold Out (locked):     1.5 * baseRoad (O = 9/12 -> B = 12/12 UNCHANGED)
// - Inner EHCD active zone (G..S = 8/12 of FHCG) split into 2 equal halves at Q = 4/12:
//     Ravi (left half):      G-Q-Q'-F = 2 * baseInner = 2,029.06 sq ft
//     Awadhesh (right half): Q-S-S'-Q' = 2 * baseInner = 2,029.06 sq ft
//     Binod & Sold Out:      S-T-T'-S' & T-C-H-T' UNCHANGED
// ============================================================================
const BASE_ROAD_KADI = ABJI_AREA_SQ_KADI / 6;
const BASE_INNER_KADI = FHCG_AREA_SQ_KADI / 6;
const SWAP_BONUS_KADI = 0.6 * BASE_INNER_KADI;

const V2_ROAD_FRACTIONS = [
  (BASE_ROAD_KADI + SWAP_BONUS_KADI) / ABJI_AREA_SQ_KADI, // K: end of Sonu
  (2 * (BASE_ROAD_KADI + SWAP_BONUS_KADI)) / ABJI_AREA_SQ_KADI, // L: end of Naveen
  (3 * BASE_ROAD_KADI + SWAP_BONUS_KADI) / ABJI_AREA_SQ_KADI, // M: end of Ravi
  8 / 12, // N: end of Awadhesh (locked at exact V1 boundary!)
  9 / 12, // O: end of Binod (locked at exact V1 boundary!)
] as const;

const V2_POINTS = buildVersionPoints(V2_ROAD_FRACTIONS, V1_CUT_FRACTIONS);

export const SURVEY_BOUNDS = {
  minX: 0,
  maxX: X_C,
  minY: 0,
  maxY: Y_TOP,
  centerX: X_C / 2,
  centerY: Y_TOP / 2,
};

export const GIVEN_LENGTHS: GivenLengthEntry[] = [
  { id: 'ab', segment: 'AB (Tilted Road Side)', breakdown: '53.5 + 53 + 52 + 51 (slopes 29 kadi A→B)', valueKadi: 209.5, group: 'outer' },
  { id: 'bc', segment: 'BC (East Edge)', breakdown: 'BH 162 + HC 134', valueKadi: 296, group: 'outer' },
  { id: 'cd', segment: 'CD (Straight North Edge)', breakdown: 'DG 110 + GC (51.8 + 50.5)', valueKadi: 212.3, group: 'outer' },
  { id: 'da', segment: 'DA (West Edge)', breakdown: 'ED 134 + AE 133', valueKadi: 267, group: 'outer' },

  { id: 'ae', segment: 'AE (Lower West)', breakdown: 'A to E on AD', valueKadi: 133, group: 'inner' },
  { id: 'ed', segment: 'ED (Upper West)', breakdown: 'E to D (matches HC = 134)', valueKadi: 134, group: 'inner' },
  { id: 'dg', segment: 'DG (on DC)', breakdown: 'D to G (horizontal)', valueKadi: 110, group: 'inner' },
  { id: 'gc', segment: 'GC (on DC)', breakdown: '51.8 + 50.5 (inner north frontage)', valueKadi: 102.3, group: 'inner' },
  { id: 'gf', segment: 'GF (Inner East)', breakdown: 'G to F (given tape 139; rect height 134)', valueKadi: 139, group: 'inner' },
  { id: 'ef', segment: 'EF (on EH)', breakdown: '55.84 + 52.16 (horizontal)', valueKadi: 108, group: 'inner' },

  { id: 'bh', segment: 'BH (Lower East)', breakdown: 'B to H on BC', valueKadi: 162, approx: true, group: 'access' },
  { id: 'hc', segment: 'HC (Upper East)', breakdown: 'H to C on BC (rect EHCD)', valueKadi: 134, approx: true, group: 'access' },
  { id: 'ei', segment: 'EI / HJ (Road Width)', breakdown: '7.5 below horizontal E–H', valueKadi: 7.5, group: 'access' },
  { id: 'ai', segment: 'AI (Road West Height)', breakdown: 'AE 133 − 7.5', valueKadi: 125.5, group: 'access' },
  { id: 'bj', segment: 'BJ (Road East Height)', breakdown: 'BH 162 − 7.5', valueKadi: 154.5, approx: true, group: 'access' },
];

export function kadiToFeet(kadi: number): number {
  return kadi / KADI_PER_FOOT;
}

export function sqKadiToSqFt(sqKadi: number): number {
  return sqKadi / SQ_KADI_PER_SQ_FT;
}

export function formatLength(kadi: number, unit: UnitMode, digits = 2): string {
  const val = unit === 'kadi' ? kadi : kadiToFeet(kadi);
  return `${val.toFixed(digits)} ${unit === 'kadi' ? 'kadi' : 'ft'}`;
}

export function formatLengthShort(kadi: number, unit: UnitMode): string {
  const val = unit === 'kadi' ? kadi : kadiToFeet(kadi);
  return `${val.toFixed(1)} ${unit === 'kadi' ? 'k' : 'ft'}`;
}

export function formatCoord(kadi: number, unit: UnitMode): string {
  const val = unit === 'kadi' ? kadi : kadiToFeet(kadi);
  return val.toFixed(2);
}

export function formatNumber(n: number, digits = 1): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function computePolygonArea(points: Point2D[]): number {
  let sum = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) / 2;
}

export function computePolygonCentroid(points: Point2D[]): { x: number; y: number } {
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const cross = p1.x * p2.y - p2.x * p1.y;
    signedArea += cross;
    cx += (p1.x + p2.x) * cross;
    cy += (p1.y + p2.y) * cross;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) < 1e-6) {
    return {
      x: points.reduce((acc, p) => acc + p.x, 0) / n,
      y: points.reduce((acc, p) => acc + p.y, 0) / n,
    };
  }
  return {
    x: cx / (6 * signedArea),
    y: cy / (6 * signedArea),
  };
}

function buildPiece(
  pointsMap: Record<string, Point2D>,
  label: string,
  zone: BlockZone,
  vertexIds: string[],
): ComputedPiece {
  const points = vertexIds.map((id) => pointsMap[id]);
  const areaSqKadi = computePolygonArea(points);
  const areaSqFt = sqKadiToSqFt(areaSqKadi);
  const centroid = computePolygonCentroid(points);

  const edges: ComputedEdge[] = [];
  let perimeterKadi = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lengthKadi = Math.hypot(dx, dy);
    perimeterKadi += lengthKadi;
    edges.push({
      from: a.id,
      to: b.id,
      label: `${a.id}–${b.id}`,
      lengthKadi,
      lengthFeet: kadiToFeet(lengthKadi),
      midpoint: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      angleRad: Math.atan2(dy, dx),
    });
  }

  return {
    label,
    zone,
    vertexIds,
    points,
    areaSqKadi,
    areaSqFt,
    perimeterKadi,
    centroid,
    edges,
  };
}

interface RawRegionDef {
  id: string;
  shortName: string;
  name: string;
  shareLabel: string;
  subtitle: string;
  category: RegionCategory;
  lockedInVersion?: boolean;
  pieces: { label: string; zone: BlockZone; vertices: string[] }[];
  colors: ComputedRegion['colors'];
  baseElevation: number;
}

// Whole Land & Two-Block constants (identical across V1 & V2)
const wholeLandPoints = ['A', 'B', 'C', 'D'].map((id) => V1_POINTS[id]);
export const WHOLE_LAND_AREA_SQ_KADI = computePolygonArea(wholeLandPoints);
export const WHOLE_LAND_AREA_SQ_FT = sqKadiToSqFt(WHOLE_LAND_AREA_SQ_KADI);

const EHBA_AREA_KADI = computePolygonArea(['E', 'H', 'B', 'A'].map((id) => V1_POINTS[id]));
const EHCD_AREA_KADI = computePolygonArea(['E', 'H', 'C', 'D'].map((id) => V1_POINTS[id]));

const V1_RAW_REGIONS: RawRegionDef[] = [
  {
    id: 'part-1',
    shortName: 'Sonu',
    name: 'Sonu',
    shareLabel: 'Part 1 · 1 Share',
    subtitle: 'Part 1 — EHBA (AKK′I) + EHCD (GPP′F)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (A–K–K′–I)', zone: 'EHBA', vertices: ['A', 'K', "K'", 'I'] },
      { label: 'Rectangle EHCD (G–P–P′–F)', zone: 'EHCD', vertices: ['G', 'P', "P'", 'F'] },
    ],
    colors: {
      light: { fill: '#E5D3B3', stroke: '#8F6A3B', accent: '#A86E2E' },
      dark: { fill: '#574836', stroke: '#D4A86A', accent: '#E0AE67' },
    },
    baseElevation: 0.34,
  },
  {
    id: 'part-2',
    shortName: 'Naveen',
    name: 'Naveen',
    shareLabel: 'Part 2 · 1 Share',
    subtitle: 'Part 2 — EHBA (KLL′K′) + EHCD (PQQ′P′)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (K–L–L′–K′)', zone: 'EHBA', vertices: ['K', 'L', "L'", "K'"] },
      { label: 'Rectangle EHCD (P–Q–Q′–P′)', zone: 'EHCD', vertices: ['P', 'Q', "Q'", "P'"] },
    ],
    colors: {
      light: { fill: '#D9C8AD', stroke: '#7D6040', accent: '#9B6B38' },
      dark: { fill: '#4E4438', stroke: '#C6A175', accent: '#D9A970' },
    },
    baseElevation: 0.31,
  },
  {
    id: 'part-3',
    shortName: 'Ravi',
    name: 'Ravi',
    shareLabel: 'Part 3 · 1 Share',
    subtitle: 'Part 3 — EHBA (LMM′L′) + EHCD (QRR′Q′)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (L–M–M′–L′)', zone: 'EHBA', vertices: ['L', 'M', "M'", "L'"] },
      { label: 'Rectangle EHCD (Q–R–R′–Q′)', zone: 'EHCD', vertices: ['Q', 'R', "R'", "Q'"] },
    ],
    colors: {
      light: { fill: '#DECBB0', stroke: '#876342', accent: '#A86C3A' },
      dark: { fill: '#55473A', stroke: '#CFA57A', accent: '#DEA870' },
    },
    baseElevation: 0.34,
  },
  {
    id: 'part-4',
    shortName: 'Awadhesh',
    name: 'Awadhesh',
    shareLabel: 'Part 4 · 1 Share',
    subtitle: 'Part 4 — EHBA (MNN′M′) + EHCD (RSS′R′)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (M–N–N′–M′)', zone: 'EHBA', vertices: ['M', 'N', "N'", "M'"] },
      { label: 'Rectangle EHCD (R–S–S′–R′)', zone: 'EHCD', vertices: ['R', 'S', "S'", "R'"] },
    ],
    colors: {
      light: { fill: '#D5C3AA', stroke: '#775E44', accent: '#94673D' },
      dark: { fill: '#4A423A', stroke: '#C09F7C', accent: '#D1A475' },
    },
    baseElevation: 0.31,
  },
  {
    id: 'part-5',
    shortName: 'Binod',
    name: 'Binod',
    shareLabel: 'Part 5 · ½ Share',
    subtitle: 'Part 5 (Half Left) — EHBA (NOO′N′) + EHCD (STT′S′)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (N–O–O′–N′)', zone: 'EHBA', vertices: ['N', 'O', "O'", "N'"] },
      { label: 'Rectangle EHCD (S–T–T′–S′)', zone: 'EHCD', vertices: ['S', 'T', "T'", "S'"] },
    ],
    colors: {
      light: { fill: '#E5CFAF', stroke: '#8E6234', accent: '#B0702D' },
      dark: { fill: '#5A4A36', stroke: '#DBAC70', accent: '#E8B36C' },
    },
    baseElevation: 0.35,
  },
  {
    id: 'part-6',
    shortName: 'Sold Out',
    name: 'Sold Out',
    shareLabel: 'Part 6 + ½ Part 5 · 1½ Shares',
    subtitle: 'Merged Part 6 + ½ Part 5 — EHBA (OBJO′) + EHCD (TCHT′)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (O–B–J–O′)', zone: 'EHBA', vertices: ['O', 'B', 'J', "O'"] },
      { label: 'Rectangle EHCD (T–C–H–T′)', zone: 'EHCD', vertices: ['T', 'C', 'H', "T'"] },
    ],
    colors: {
      light: { fill: '#C9B3A6', stroke: '#7C4B3B', accent: '#9B4D36' },
      dark: { fill: '#4F3B36', stroke: '#C98A77', accent: '#DC957F' },
    },
    baseElevation: 0.3,
  },
  {
    id: 'plot-defg',
    shortName: 'DEFG',
    name: 'Plot DEFG',
    shareLabel: 'Inner Blue Plot · in EHCD',
    subtitle: 'Inner blue plot inside Rectangle EHCD (D–G–F–E)',
    category: 'inner-plot',
    pieces: [{ label: 'Rectangle EHCD (D–G–F–E)', zone: 'EHCD', vertices: ['D', 'G', 'F', 'E'] }],
    colors: {
      light: { fill: '#99B8CC', stroke: '#2F5973', accent: '#2D6182' },
      dark: { fill: '#2B4B61', stroke: '#7FB2D4', accent: '#8CC4EA' },
    },
    baseElevation: 0.44,
  },
  {
    id: 'mutual-road',
    shortName: 'Road 2',
    name: 'Mutual Road for all to access the land 2',
    shareLabel: 'Shared Access · in EHBA',
    subtitle: 'Horizontal 7.5 kadi green corridor inside EHBA (E–H–J–I)',
    category: 'mutual-road',
    pieces: [{ label: 'Rectangle EHBA (E–H–J–I)', zone: 'EHBA', vertices: ['E', 'H', 'J', 'I'] }],
    colors: {
      light: { fill: '#9CC0A7', stroke: '#2E6345', accent: '#2D6E49' },
      dark: { fill: '#2B513B', stroke: '#78BD93', accent: '#85CFA2' },
    },
    baseElevation: 0.2,
  },
  {
    id: 'whole-land',
    shortName: 'ABCD',
    name: 'Whole Land (ABCD)',
    shareLabel: '100% Perimeter',
    subtitle: 'Rectangle EHCD + Tilted-road Rectangle EHBA',
    category: 'boundary',
    pieces: [{ label: 'Outer Perimeter (A–B–C–D)', zone: 'ALL', vertices: ['A', 'B', 'C', 'D'] }],
    colors: {
      light: { fill: '#EFE7D8', stroke: '#2E2A24', accent: '#9A632C' },
      dark: { fill: '#282C2A', stroke: '#DDD3C2', accent: '#D49B54' },
    },
    baseElevation: 0.14,
  },
];

// Unified muted archival stone color for untouched/locked plots in V2 (DEFG, Binod, Sold Out)
const V2_LOCKED_COLORS: ComputedRegion['colors'] = {
  light: { fill: '#CFCAC0', stroke: '#7C766C', accent: '#6B645A' },
  dark: { fill: '#353A38', stroke: '#7A837F', accent: '#9BA49F' },
};

const V2_RAW_REGIONS: RawRegionDef[] = [
  {
    id: 'part-1',
    shortName: 'Sonu',
    name: 'Sonu',
    shareLabel: 'Road Only · +60% Swap',
    subtitle: 'Expanded road slice AKK′I (+608.72 sq ft) · 0 in EHCD',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (A–K–K′–I)', zone: 'EHBA', vertices: ['A', 'K', "K'", 'I'] },
    ],
    colors: {
      light: { fill: '#E8D2A8', stroke: '#8E622B', accent: '#A86D24' },
      dark: { fill: '#614D32', stroke: '#E0B26E', accent: '#EBB972' },
    },
    baseElevation: 0.38,
  },
  {
    id: 'part-2',
    shortName: 'Naveen',
    name: 'Naveen',
    shareLabel: 'Road Only · +60% Swap',
    subtitle: 'Expanded road slice KLL′K′ (+608.72 sq ft) · 0 in EHCD',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (K–L–L′–K′)', zone: 'EHBA', vertices: ['K', 'L', "L'", "K'"] },
    ],
    colors: {
      light: { fill: '#DFC59A', stroke: '#82592B', accent: '#9B6528' },
      dark: { fill: '#55442E', stroke: '#D4A567', accent: '#E3B06D' },
    },
    baseElevation: 0.35,
  },
  {
    id: 'part-3',
    shortName: 'Ravi',
    name: 'Ravi',
    shareLabel: 'Road + Left EHCD Half',
    subtitle: 'EHBA (LMM′L′, −608.72 sq ft) + Left EHCD (GQQ′F, 2× inner)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (L–M–M′–L′)', zone: 'EHBA', vertices: ['L', 'M', "M'", "L'"] },
      { label: 'Rectangle EHCD Left Half (G–Q–Q′–F)', zone: 'EHCD', vertices: ['G', 'Q', "Q'", 'F'] },
    ],
    colors: {
      light: { fill: '#DFBFA1', stroke: '#8D5236', accent: '#A85834' },
      dark: { fill: '#5D4235', stroke: '#DF9B78', accent: '#ECAA87' },
    },
    baseElevation: 0.37,
  },
  {
    id: 'part-4',
    shortName: 'Awadhesh',
    name: 'Awadhesh',
    shareLabel: 'Road + Right EHCD Half',
    subtitle: 'EHBA (MNN′M′, −608.72 sq ft) + Right EHCD (QSS′Q′, 2× inner)',
    category: 'partition',
    pieces: [
      { label: 'Rectangle EHBA (M–N–N′–M′)', zone: 'EHBA', vertices: ['M', 'N', "N'", "M'"] },
      { label: 'Rectangle EHCD Right Half (Q–S–S′–Q′)', zone: 'EHCD', vertices: ['Q', 'S', "S'", "Q'"] },
    ],
    colors: {
      light: { fill: '#B5C9C6', stroke: '#3B6662', accent: '#2E6B66' },
      dark: { fill: '#334C4A', stroke: '#82B9B4', accent: '#91CCC6' },
    },
    baseElevation: 0.34,
  },
  {
    id: 'part-5',
    shortName: 'Binod',
    name: 'Binod',
    shareLabel: 'Locked · ½ Share',
    subtitle: 'Unchanged from V1 — EHBA (NOO′N′) + EHCD (STT′S′)',
    category: 'partition',
    lockedInVersion: true,
    pieces: [
      { label: 'Rectangle EHBA (N–O–O′–N′)', zone: 'EHBA', vertices: ['N', 'O', "O'", "N'"] },
      { label: 'Rectangle EHCD (S–T–T′–S′)', zone: 'EHCD', vertices: ['S', 'T', "T'", "S'"] },
    ],
    colors: V2_LOCKED_COLORS,
    baseElevation: 0.25,
  },
  {
    id: 'part-6',
    shortName: 'Sold Out',
    name: 'Sold Out',
    shareLabel: 'Locked · 1½ Shares',
    subtitle: 'Unchanged from V1 — EHBA (OBJO′) + EHCD (TCHT′)',
    category: 'partition',
    lockedInVersion: true,
    pieces: [
      { label: 'Rectangle EHBA (O–B–J–O′)', zone: 'EHBA', vertices: ['O', 'B', 'J', "O'"] },
      { label: 'Rectangle EHCD (T–C–H–T′)', zone: 'EHCD', vertices: ['T', 'C', 'H', "T'"] },
    ],
    colors: V2_LOCKED_COLORS,
    baseElevation: 0.25,
  },
  {
    id: 'plot-defg',
    shortName: 'DEFG',
    name: 'Plot DEFG',
    shareLabel: 'Locked · in EHCD',
    subtitle: 'Unchanged from V1 — Inner plot D–G–F–E',
    category: 'inner-plot',
    lockedInVersion: true,
    pieces: [{ label: 'Rectangle EHCD (D–G–F–E)', zone: 'EHCD', vertices: ['D', 'G', 'F', 'E'] }],
    colors: V2_LOCKED_COLORS,
    baseElevation: 0.25,
  },
  {
    id: 'mutual-road',
    shortName: 'Road 2',
    name: 'Mutual Road for all to access the land 2',
    shareLabel: 'Shared Access · in EHBA',
    subtitle: 'Horizontal 7.5 kadi green corridor inside EHBA (E–H–J–I)',
    category: 'mutual-road',
    pieces: [{ label: 'Rectangle EHBA (E–H–J–I)', zone: 'EHBA', vertices: ['E', 'H', 'J', 'I'] }],
    colors: {
      light: { fill: '#9CC0A7', stroke: '#2E6345', accent: '#2D6E49' },
      dark: { fill: '#2B513B', stroke: '#78BD93', accent: '#85CFA2' },
    },
    baseElevation: 0.18,
  },
  {
    id: 'whole-land',
    shortName: 'ABCD',
    name: 'Whole Land (ABCD)',
    shareLabel: '100% Perimeter',
    subtitle: 'Rectangle EHCD + Tilted-road Rectangle EHBA',
    category: 'boundary',
    pieces: [{ label: 'Outer Perimeter (A–B–C–D)', zone: 'ALL', vertices: ['A', 'B', 'C', 'D'] }],
    colors: {
      light: { fill: '#EFE7D8', stroke: '#2E2A24', accent: '#9A632C' },
      dark: { fill: '#282C2A', stroke: '#DDD3C2', accent: '#D49B54' },
    },
    baseElevation: 0.14,
  },
];

function compilePlan(
  version: PlanVersion,
  badge: string,
  title: string,
  summary: string,
  pointsMap: Record<string, Point2D>,
  rawDefs: RawRegionDef[],
): SurveyPlanData {
  const regions: ComputedRegion[] = rawDefs.map((def) => {
    const pieces = def.pieces.map((p) => buildPiece(pointsMap, p.label, p.zone, p.vertices));
    const areaSqKadi = pieces.reduce((acc, p) => acc + p.areaSqKadi, 0);
    const areaSqFt = sqKadiToSqFt(areaSqKadi);
    const ehbaAreaSqKadi =
      def.id === 'whole-land'
        ? EHBA_AREA_KADI
        : pieces.filter((p) => p.zone === 'EHBA').reduce((acc, p) => acc + p.areaSqKadi, 0);
    const ehcdAreaSqKadi =
      def.id === 'whole-land'
        ? EHCD_AREA_KADI
        : pieces.filter((p) => p.zone === 'EHCD').reduce((acc, p) => acc + p.areaSqKadi, 0);

    const percentOfWhole = (areaSqKadi / WHOLE_LAND_AREA_SQ_KADI) * 100;
    const totalPerimeterKadi = pieces.reduce((acc, p) => acc + p.perimeterKadi, 0);

    const seen = new Set<string>();
    const uniqueVertices: Point2D[] = [];
    for (const piece of pieces) {
      for (const pt of piece.points) {
        if (!seen.has(pt.id)) {
          seen.add(pt.id);
          uniqueVertices.push(pt);
        }
      }
    }

    const focusCenter = pieces.reduce(
      (acc, p) => ({
        x: acc.x + p.centroid.x * (p.areaSqKadi / areaSqKadi),
        y: acc.y + p.centroid.y * (p.areaSqKadi / areaSqKadi),
      }),
      { x: 0, y: 0 },
    );

    return {
      id: def.id,
      shortName: def.shortName,
      name: def.name,
      shareLabel: def.shareLabel,
      subtitle: def.subtitle,
      category: def.category,
      lockedInVersion: Boolean(def.lockedInVersion),
      pieces,
      areaSqKadi,
      areaSqFt,
      ehbaAreaSqKadi,
      ehbaAreaSqFt: sqKadiToSqFt(ehbaAreaSqKadi),
      ehcdAreaSqKadi,
      ehcdAreaSqFt: sqKadiToSqFt(ehcdAreaSqKadi),
      percentOfWhole,
      totalPerimeterKadi,
      uniqueVertices,
      focusCenter,
      colors: def.colors,
      baseElevation: def.baseElevation,
    };
  });

  const twoBlockSummary: ZoneSummary[] = [
    {
      id: 'block-ehba',
      name: 'Rectangle EHBA (Road Side)',
      description:
        version === 'v1'
          ? 'Tilted road AB · Mutual Road + 6 shares (Sonu → Sold Out)'
          : 'Tilted road AB · Expanded Sonu & Naveen (+608.7 sq ft each)',
      areaSqKadi: EHBA_AREA_KADI,
      areaSqFt: sqKadiToSqFt(EHBA_AREA_KADI),
      percentOfWhole: (EHBA_AREA_KADI / WHOLE_LAND_AREA_SQ_KADI) * 100,
    },
    {
      id: 'block-ehcd',
      name: 'Rectangle EHCD (Inner Side)',
      description:
        version === 'v1'
          ? 'Straight north DC · Plot DEFG + 6 shares (Sonu → Sold Out)'
          : 'Straight north DC · 2 active halves (Ravi left, Awadhesh right)',
      areaSqKadi: EHCD_AREA_KADI,
      areaSqFt: sqKadiToSqFt(EHCD_AREA_KADI),
      percentOfWhole: (EHCD_AREA_KADI / WHOLE_LAND_AREA_SQ_KADI) * 100,
    },
  ];

  return {
    version,
    badge,
    title,
    summary,
    points: pointsMap,
    regions,
    regionById: Object.fromEntries(regions.map((r) => [r.id, r])),
    surfaceRegions: regions.filter((r) => r.id !== 'whole-land'),
    twoBlockSummary,
  };
}

export const SURVEY_PLANS: Record<PlanVersion, SurveyPlanData> = {
  v1: compilePlan(
    'v1',
    'V1 · Locked',
    'V1 — Equal-Area Split (Locked)',
    '4 equal shares (Sonu, Naveen, Ravi, Awadhesh) + Binod (½) + Sold Out (1½)',
    V1_POINTS,
    V1_RAW_REGIONS,
  ),
  v2: compilePlan(
    'v2',
    'V2 · Road Swap',
    'V2 — 60% Road-Swap Plan',
    'Sonu & Naveen road-only (+608.72 sq ft); Ravi & Awadhesh split EHCD; DEFG, Binod & Sold Out locked',
    V2_POINTS,
    V2_RAW_REGIONS,
  ),
};

// Default V1 aliases for structural props & backward compatibility
export const SURVEY_POINTS = SURVEY_PLANS.v1.points;
export const COMPUTED_REGIONS = SURVEY_PLANS.v1.regions;
export const REGION_BY_ID = SURVEY_PLANS.v1.regionById;
export const SURFACE_REGIONS = SURVEY_PLANS.v1.surfaceRegions;
export const TWO_BLOCK_SUMMARY = SURVEY_PLANS.v1.twoBlockSummary;
