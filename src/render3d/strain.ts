/**
 * Strain bus in 3D (§4.12): H-frame dead-end structures (angle structures at corners)
 * with suspension insulator strings, three stranded phases hanging in catenaries with
 * the sag the engine computed for each span (engine/strainBus.ts), and slack taps from
 * the end structures down to equipment terminals or to the bus they land on (§4.12.1.9).
 * Rigid runs that end on a strain bus get slack taps up to it as well.
 */
import type { SceneModel } from '../engine/scene';
import { strainStringLength, type StrainLayout } from '../engine/strainBus';
import type { Vec2 } from '../engine/types';
import type { PartBatch } from './batch';
import { hang, pairTerminals, strandRadius, type PortRef } from './conductors';
import { column, girder } from './models/common';
import type { Parts } from './parts';

type SC = SceneModel['conductors'][number];
type P3 = { x: number; y: number; z: number };

const unit = (dx: number, dy: number): Vec2 => {
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
};

const stringLength = strainStringLength;

function insulatorString(p: Parts, a: P3, b: P3): void {
  p.cyl('steelDark', a.x, a.y, a.z, b.x, b.y, b.z, 0.018, 4);
  const len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  const n = Math.max(2, Math.round(len / (p.hi ? 0.14 : 0.3)));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const c = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    const ux = (b.x - a.x) / len;
    const uy = (b.y - a.y) / len;
    const uz = (b.z - a.z) / len;
    p.cyl('porcelain', c.x - ux * 0.015, c.y - uy * 0.015, c.z - uz * 0.015, c.x + ux * 0.015, c.y + uy * 0.015, c.z + uz * 0.015, 0.11, p.hi ? 10 : 6);
  }
}

/** Where each phase of a span is held: at the end of the insulator string from a structure. */
function spanEnds(lay: StrainLayout, i: number, sp: number, h: number, ins: number): { a: P3[]; b: P3[]; d: Vec2; n: Vec2 } {
  const s = lay.spans[i]!;
  const d = unit(s.b.x - s.a.x, s.b.y - s.a.y);
  const n = { x: -d.y, y: d.x };
  const at = (q: Vec2, sign: number, k: number): P3 => ({ x: q.x + sign * d.x * ins + n.x * k * sp, y: h, z: q.y + sign * d.y * ins + n.y * k * sp });
  return { a: [-1, 0, 1].map((k) => at(s.a, 1, k)), b: [-1, 0, 1].map((k) => at(s.b, -1, k)), d, n };
}

export function buildStrainBuses(p: Parts, batch: PartBatch, model: SceneModel, ports: readonly PortRef[]): void {
  const strains = model.conductors.filter((c): c is SC & { strain: StrainLayout } => c.form === 'strain' && !!c.strain);
  if (!strains.length) return;
  const near = (a: Vec2, b: Vec2) => Math.abs(a.x - b.x) < 1e-3 && Math.abs(a.y - b.y) < 1e-3;
  const r = (kv: number) => strandRadius(kv) * 1.15;

  for (const c of strains) {
    const lay = c.strain;
    const sp = c.phaseSpacing;
    const h = lay.attachHeight;
    const ins = stringLength(c.kv);
    p.use(batch, c.id);
    // Structures: two legs outside the outer phases and a crossbeam above the conductors.
    for (const st of lay.structures) {
      const across = { x: -st.along.y, y: st.along.x };
      const half = sp + 0.75;
      const top = h + 0.9;
      const A = { x: st.at.x + across.x * half, y: st.at.y + across.y * half };
      const B = { x: st.at.x - across.x * half, y: st.at.y - across.y * half };
      column(p, A.x, A.y, top, 0.24);
      column(p, B.x, B.y, top, 0.24);
      girder(p, A.x, A.y, B.x, B.y, top, 0.35, 0.25);
    }
    // Spans: each phase hangs from string to string with the computed sag.
    lay.spans.forEach((s, i) => {
      const { a, b, n } = spanEnds(lay, i, sp, h, ins);
      const beamY = h + 0.6;
      for (let k = 0; k < 3; k++) {
        const off = (k - 1) * sp;
        insulatorString(p, { x: s.a.x + n.x * off, y: beamY, z: s.a.y + n.y * off }, a[k]!);
        insulatorString(p, { x: s.b.x + n.x * off, y: beamY, z: s.b.y + n.y * off }, b[k]!);
        hang(p, a[k]!, b[k]!, s.sagM, r(c.kv), 18);
      }
    });
    // Slack taps from the end structures to what the bus lands on.
    for (const drop of lay.drops) {
      const i = near(drop.from, lay.spans[0]?.a ?? drop.from) ? 0 : lay.spans.length - 1;
      if (i < 0 || !lay.spans[i]) continue;
      const ends = spanEnds(lay, i, sp, h, ins);
      const from = i === 0 ? ends.a : ends.b;
      const { n } = ends;
      const phase = [-1, 0, 1].map((k) => ({ x: drop.to.x + n.x * k * sp, y: drop.to.y + n.y * k * sp }));
      let to: P3[] | null = null;
      if (drop.anchor === 'port') {
        const port = ports.find((q) => near(q.pos, drop.to) && q.terminals?.length) ?? ports.find((q) => near(q.pos, drop.to));
        if (port) to = pairTerminals(phase, h, port);
      } else {
        const other = model.conductors.find((o) => o.id !== c.id && onRun(o.points, drop.to));
        if (other) to = phasesOn(other, drop.to, n);
      }
      if (!to) continue;
      for (let k = 0; k < 3; k++) {
        const len = Math.hypot(to[k]!.x - from[k]!.x, to[k]!.y - from[k]!.y, to[k]!.z - from[k]!.z);
        hang(p, from[k]!, to[k]!, 0.06 * len + 0.08, strandRadius(c.kv), 8);
      }
    }
  }

  // Rigid runs that end on a strain bus: slack taps up to its sagging phases.
  for (const o of model.conductors) {
    if (o.form === 'strain' || o.points.length < 2) continue;
    for (const end of [0, 1] as const) {
      const pt = end === 0 ? o.points[0]! : o.points[o.points.length - 1]!;
      const host = strains.find((c) => onRun(c.points, pt));
      if (!host) continue;
      const lay = host.strain;
      const si = lay.spans.findIndex((s) => onSeg(pt, s.a, s.b));
      if (si < 0) continue;
      const s = lay.spans[si]!;
      const t = Math.hypot(pt.x - s.a.x, pt.y - s.a.y) / (s.length || 1);
      const { n } = spanEnds(lay, si, host.phaseSpacing, lay.attachHeight, stringLength(host.kv));
      const y = lay.attachHeight - 4 * s.sagM * t * (1 - t);
      const up = [-1, 0, 1].map((k) => ({ x: pt.x + n.x * k * host.phaseSpacing, y, z: pt.y + n.y * k * host.phaseSpacing }));
      const down = phasesOn(o, pt, n);
      p.use(batch, o.id);
      for (let k = 0; k < 3; k++) hang(p, up[k]!, down[k]!, 0.12, strandRadius(o.kv), 6);
    }
  }
}

function onSeg(p: Vec2, a: Vec2, b: Vec2): boolean {
  const len2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len2)) : 0;
  return Math.hypot(a.x + t * (b.x - a.x) - p.x, a.y + t * (b.y - a.y) - p.y) < 1e-3;
}

function onRun(points: readonly Vec2[], p: Vec2): boolean {
  for (let i = 0; i + 1 < points.length; i++) if (onSeg(p, points[i]!, points[i + 1]!)) return true;
  return false;
}

/** The three phases of a bus at point p (its height), ordered to pair with phases spread along `axis`. */
function phasesOn(o: SC, p: Vec2, axis: Vec2): P3[] {
  let d = { x: 1, y: 0 };
  for (let i = 0; i + 1 < o.points.length; i++) {
    if (onSeg(p, o.points[i]!, o.points[i + 1]!)) {
      d = unit(o.points[i + 1]!.x - o.points[i]!.x, o.points[i + 1]!.y - o.points[i]!.y);
      break;
    }
  }
  const n = { x: -d.y, y: d.x };
  const h = o.form === 'strain' && o.strain ? o.strain.attachHeight : o.height;
  const pts = [-1, 0, 1].map((k) => ({ x: p.x + n.x * k * o.phaseSpacing, y: h, z: p.y + n.y * k * o.phaseSpacing }));
  // Pair in order along the other bus's phase axis; if the axes are perpendicular, keep the bus's own order.
  const proj = (q: P3) => (q.x - p.x) * axis.x + (q.z - p.y) * axis.y;
  return Math.abs(n.x * axis.x + n.y * axis.y) > 0.3 ? pts.sort((a, b) => proj(a) - proj(b)) : pts;
}
