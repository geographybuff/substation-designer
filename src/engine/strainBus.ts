/**
 * Strain bus (§4.12): stranded conductor pulled taut between dead-end structures on
 * suspension insulator strings. Spans are straight from structure to structure, so a
 * structure stands at every corner (an angle structure) and near every end; the
 * connection from the end structure down to equipment or to another bus is a slack tap
 * (§4.12.1.9). Because the conductors swing, Table 4-7 phase spacing, metal-to-metal
 * and ground clearances are increased by 50 % (§4.9, §4.12.2). Tension is held at or
 * below 13,350 N (3000 lb) (§4.12.1.7). Every span is strung with the same tension per
 * metre of span as the bulletin's worked example (8896 N on a 60.96 m span, §4.12.2.9),
 * so every span has the same sag ratio for its conductor, and longer spans are pulled
 * proportionally tighter until the tension limit caps the span.
 *
 * Pure: shared by the checks, costs, plan view and 3D view.
 */
import { busHeight } from './catalog';
import { segments } from './geometry';
import { itemPorts } from './items';
import { clearanceClassFor } from './site';
import { STRAIN_BUS_INSULATOR_EFFECT_EXAMPLE } from '../data/bulletin/rigidBus';
import type { Citation } from '../data/bulletin/types';
import type { Conductor, Design, LevelDef, Rect, Vec2 } from './types';

export const STRAIN_CITES = {
  bus: { page: [176, 184], section: '4.12' },
  clearance: { page: 156, section: '4.9' },
  tension: { page: 177, section: '4.12.1.7' },
  structures: { page: 177, section: '4.12.1.2' },
  taps: { page: 177, section: '4.12.1.9' },
} satisfies Record<string, Citation>;

export const STRAIN = {
  /** §4.9 / §4.12.2: increase Table 4-7 spacing and clearances by at least 50 % for non-rigid conductors. */
  clearanceFactor: 1.5,
  /** §4.12.1.7: usual maximum tension per conductor (N). */
  maxTensionN: 13_350,
  /**
   * Stringing tension per metre of span (N/m), from the §4.12.2.9 example: 8896 N (2000 lb) on a
   * 60.96 m (200 ft) span of 795 kcmil ACSR. Tension proportional to span gives every span the same
   * sag ratio, w / (8 k).
   */
  tensionPerSpanNm: STRAIN_BUS_INSULATOR_EFFECT_EXAMPLE.inputs.tensionN / STRAIN_BUS_INSULATOR_EFFECT_EXAMPLE.inputs.spanM,
  /** Distance from a bus end at equipment (or another bus) back to its dead-end structure (m). */
  setbackM: 1.0,
  /** Margin kept between the lowest point of the sag and the required ground clearance (m). */
  sagMarginM: 0.3,
} as const;

/** Dead-end insulator string length (m): longer for higher voltage. */
export const strainStringLength = (kv: number) => 0.45 + 0.011 * kv;

/**
 * Shortest span worth stringing (m): both insulator strings plus 2 m of conductor between them.
 * Anything shorter is no span at all, only hardware; build it as rigid bus or a jumper.
 */
export const strainMinSpan = (kv: number) => 2 * strainStringLength(kv) + 2;

/** How each bus is built in a project: the player's choice where there is one, else left to the 3D view. */
export function busConstructionOf(c: Conductor, level: Pick<LevelDef, 'features'>): 'auto' | 'rigid' | 'strain' {
  if (!level.features.busChoice) return 'auto';
  return c.construction ?? 'rigid';
}

export const isStrain = (c: Conductor, level?: Pick<LevelDef, 'features'>) => c.construction === 'strain' && (!level || !!level.features.busChoice);

/** The stranded conductor the game strings for each voltage class (§4.10.3). */
export function strainConductorName(kv: number): string {
  return kv <= 38 ? '336.4 kcmil ACSR' : kv <= 72.5 ? '795 kcmil AAC' : '795 kcmil ACSR';
}

/** Continuous ampacity of that conductor (A), typical published values at 75 °C conductor, 40 °C ambient. */
export function strainConductorAmpacityA(kv: number): number {
  return kv <= 38 ? 530 : kv <= 72.5 ? 900 : 900;
}

/** Weight of the stranded conductor by voltage class (N/m): 336.4 kcmil ACSR, 795 kcmil AAC, 795 kcmil ACSR. */
export function strainConductorWeightNm(kv: number): number {
  return kv <= 38 ? 6.76 : kv <= 72.5 ? 10.9 : 15.97;
}

/** Centre-to-centre phase spacing of a bus (m): Table 4-7 rigid spacing, +50 % for strain bus. */
export function phaseSpacingOf(c: Pick<Conductor, 'kv' | 'construction'>): number {
  const sp = clearanceClassFor(c.kv).rigidBusPhaseSpacingM;
  return c.construction === 'strain' ? sp * STRAIN.clearanceFactor : sp;
}

/** Factor on Table 4-7 clearances for this bus. */
export const clearanceFactorOf = (c: Pick<Conductor, 'construction'>) => (c.construction === 'strain' ? STRAIN.clearanceFactor : 1);

/** Attachment height of a strain bus: strung at high-bus height over the yard (m). */
export const strainAttachHeight = (kv: number) => busHeight(kv, 'high');

/** Lowest point a strain span may sag to: ground clearance +50 %, plus a margin (m). */
export const strainMinHeight = (kv: number) => clearanceClassFor(kv).groundClearanceM * STRAIN.clearanceFactor + STRAIN.sagMarginM;

export interface StrainSpanCalc {
  length: number;
  tensionN: number;
  sagM: number;
  /** Within the §4.12.1.7 tension limit. */
  tensionOk: boolean;
  /** The lowest point keeps the ground clearance (+50 %). */
  clearanceOk: boolean;
  ok: boolean;
}

/** Sag as a fraction of span for a voltage class's strain conductor: w / (8 k). */
export const strainSagRatio = (kv: number) => strainConductorWeightNm(kv) / (8 * STRAIN.tensionPerSpanNm);

/** Longest span the tension limit allows (m): the same for every voltage class. */
export const strainMaxSpan = () => STRAIN.maxTensionN / STRAIN.tensionPerSpanNm;

/** Tension and sag of one span: tension k·L, and the parabolic approximation of the catenary, sag = wL² / 8T. */
export function strainSpan(kv: number, length: number): StrainSpanCalc {
  const tensionN = STRAIN.tensionPerSpanNm * length;
  const sagM = strainSagRatio(kv) * length;
  const tensionOk = tensionN <= STRAIN.maxTensionN + 1e-6;
  const clearanceOk = strainAttachHeight(kv) - sagM >= strainMinHeight(kv) - 1e-6;
  return { length, tensionN, sagM, tensionOk, clearanceOk, ok: tensionOk && clearanceOk };
}

export type StrainAnchor = 'port' | 'bus' | 'free';

export interface StrainStructure {
  at: Vec2;
  /** Unit direction of the run through the structure (the bisector at a corner). */
  along: Vec2;
  kind: 'dead-end' | 'angle';
  /** Footprint on the ground: legs outside the outer phases. */
  rect: Rect;
}

export interface StrainLayout {
  structures: StrainStructure[];
  spans: Array<StrainSpanCalc & { a: Vec2; b: Vec2 }>;
  /** Slack taps from an end structure to the bus end (equipment terminal or another bus). */
  drops: Array<{ from: Vec2; to: Vec2; anchor: StrainAnchor }>;
  attachHeight: number;
  /** Height of the lowest point of any span (m). */
  lowestHeight: number;
}

function unit(dx: number, dy: number): Vec2 {
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

/** Footprint of a structure across a run: legs 0.75 m outside the outer phases, 0.8 m deep. */
function structureRect(at: Vec2, along: Vec2, halfWidth: number, angle: boolean): Rect {
  const across = { x: -along.y, y: along.x };
  const hw = halfWidth;
  const hd = angle ? halfWidth : 0.4;
  const xs = [at.x + across.x * hw + along.x * hd, at.x - across.x * hw + along.x * hd, at.x + across.x * hw - along.x * hd, at.x - across.x * hw - along.x * hd];
  const ys = [at.y + across.y * hw + along.y * hd, at.y - across.y * hw + along.y * hd, at.y + across.y * hw - along.y * hd, at.y - across.y * hw - along.y * hd];
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/**
 * Where the dead-end structures of a strain bus stand and how its spans hang.
 * `anchorAt` says what each end of the bus lands on.
 */
export function strainLayout(c: Pick<Conductor, 'points' | 'kv'>, anchorAt: (p: Vec2) => StrainAnchor): StrainLayout {
  const pts = c.points;
  const n = pts.length;
  const halfWidth = phaseSpacingOf({ kv: c.kv, construction: 'strain' }) + 0.75;
  const structures: StrainStructure[] = [];
  const drops: StrainLayout['drops'] = [];
  const attachHeight = strainAttachHeight(c.kv);
  if (n < 2) return { structures, spans: [], drops, attachHeight, lowestHeight: attachHeight };
  const endStructure = (i: 0 | 1) => {
    const p = i === 0 ? pts[0]! : pts[n - 1]!;
    const q = i === 0 ? pts[1]! : pts[n - 2]!;
    const seg = Math.hypot(q.x - p.x, q.y - p.y);
    const along = unit(q.x - p.x, q.y - p.y);
    const anchor = anchorAt(p);
    // At equipment or another bus the structure stands back and a slack tap drops to the end.
    const back = anchor === 'free' ? 0 : Math.min(STRAIN.setbackM, seg / 3);
    const at = { x: p.x + along.x * back, y: p.y + along.y * back };
    if (back > 0) drops.push({ from: at, to: p, anchor });
    return { at, along, kind: 'dead-end' as const, rect: structureRect(at, along, halfWidth, false) };
  };
  structures.push(endStructure(0));
  for (let i = 1; i < n - 1; i++) {
    const a = unit(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
    const b = unit(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.y - pts[i]!.y);
    if (Math.abs(a.x * b.y - a.y * b.x) < 1e-6) continue;
    structures.push({ at: pts[i]!, along: unit(a.x + b.x, a.y + b.y), kind: 'angle', rect: structureRect(pts[i]!, unit(a.x + b.x, a.y + b.y), halfWidth, true) });
  }
  structures.push(endStructure(1));
  const spans: StrainLayout['spans'] = [];
  for (let i = 0; i + 1 < structures.length; i++) {
    const a = structures[i]!.at;
    const b = structures[i + 1]!.at;
    spans.push({ ...strainSpan(c.kv, Math.hypot(b.x - a.x, b.y - a.y)), a, b });
  }
  const lowestHeight = attachHeight - Math.max(0, ...spans.map((s) => s.sagM));
  return { structures, spans, drops, attachHeight, lowestHeight };
}

/** What each end of a bus lands on, in a design: an equipment terminal, another bus, or nothing. */
export function strainAnchors(design: Design, self: Pick<Conductor, 'id'>): (p: Vec2) => StrainAnchor {
  const near = (a: Vec2, b: Vec2) => Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6;
  const ports = design.items.flatMap((it) => itemPorts(it).map((p) => p.pos));
  return (p) => {
    if (ports.some((q) => near(p, q))) return 'port';
    for (const o of design.conductors) {
      if (o.id === self.id) continue;
      for (const [a, b] of segments(o.points)) {
        const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
        const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2)) : 0;
        if (Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y) < 1e-6) return 'bus';
      }
    }
    return 'free';
  };
}

/** Strain layout of a bus in a design. */
export function strainLayoutIn(design: Design, c: Conductor): StrainLayout {
  return strainLayout(c, strainAnchors(design, c));
}

/** Height that bounds a bus from below for clearance checks: the bus height, or a strain bus's lowest sag. */
export function lowestBusHeight(design: Design, c: Conductor): number {
  return c.construction === 'strain' ? strainLayoutIn(design, c).lowestHeight : busHeight(c.kv, c.elevation);
}

/** Game cost of a strain bus: stringing per metre plus each dead-end or angle structure with its insulator strings. */
export function strainCost(layout: StrainLayout, length: number, voltageFactor: number): number {
  const structures = layout.structures.reduce((s, st) => s + (st.kind === 'angle' ? 8_000 : 6_000), 0);
  return Math.round((45 * length + structures + 400 * layout.drops.length) * voltageFactor);
}
