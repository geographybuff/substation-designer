import { describe, expect, it } from 'vitest';
import { conductorCost } from '../src/engine/costs';
import { reviewDesign } from '../src/engine/review';
import { clearanceClassFor, setSiteAltitude } from '../src/engine/site';
import { phaseSpacingOf, STRAIN, strainConductorWeightNm, strainLayout, strainLayoutIn, strainMaxSpan, strainMinHeight, strainMinSpan, strainSagRatio, strainSpan } from '../src/engine/strainBus';
import type { Conductor, Design } from '../src/engine/types';
import { getLevel } from '../src/levels';
import { SOLUTIONS } from '../src/levels/solutions';

const L9 = 'l9-over-the-easement';
const line = (pts: Array<[number, number]>, kv = 69): Conductor => ({ id: 'X', kv, elevation: 'high', size: 'pipe2', construction: 'strain', points: pts.map(([x, y]) => ({ x, y })) });

describe('strain bus layout (§4.12)', () => {
  it('stands a dead-end structure 1 m in from each end at equipment, with a slack tap to the end', () => {
    const lay = strainLayout(line([[0, 0], [24, 0]]), () => 'port');
    expect(lay.structures.map((s) => [s.kind, s.at.x])).toEqual([
      ['dead-end', STRAIN.setbackM],
      ['dead-end', 24 - STRAIN.setbackM],
    ]);
    expect(lay.spans).toHaveLength(1);
    expect(lay.spans[0]!.length).toBeCloseTo(24 - 2 * STRAIN.setbackM);
    expect(lay.drops).toHaveLength(2);
  });

  it('puts an angle structure at every corner and a structure right at a free end', () => {
    const lay = strainLayout(line([[0, 0], [20, 0], [20, 15]]), () => 'free');
    expect(lay.structures.map((s) => s.kind)).toEqual(['dead-end', 'angle', 'dead-end']);
    expect(lay.structures[0]!.at).toEqual({ x: 0, y: 0 });
    expect(lay.spans.map((s) => s.length)).toEqual([20, 15]);
    expect(lay.drops).toHaveLength(0);
  });

  it('spaces phases and clearances 50 % wider than rigid bus (§4.9)', () => {
    expect(phaseSpacingOf({ kv: 69, construction: 'strain' })).toBeCloseTo(1.5 * clearanceClassFor(69).rigidBusPhaseSpacingM);
    expect(phaseSpacingOf({ kv: 69 })).toBeCloseTo(clearanceClassFor(69).rigidBusPhaseSpacingM);
    expect(strainMinHeight(69)).toBeCloseTo(1.5 * clearanceClassFor(69).groundClearanceM + STRAIN.sagMarginM);
  });

  it('strings every span at the tension per metre of the §4.12.2.9 example, so sag is a fixed fraction of span', () => {
    // 8896 N (2000 lb) on 60.96 m (200 ft): about 146 N per metre of span.
    expect(STRAIN.tensionPerSpanNm).toBeCloseTo(8896 / 60.96, 6);
    // The example itself: 795 kcmil ACSR (16.0 N/m) sags wL²/8T = 0.84 m, 1.37 % of the span.
    expect((16.0 * 60.96 ** 2) / (8 * 8896)).toBeCloseTo(0.836, 2);
    expect(strainSpan(115, 60.96).tensionN).toBeCloseTo(8896, 6);
    for (const kv of [12.47, 69, 115]) {
      for (const L of [5, 20, 60]) {
        const s = strainSpan(kv, L);
        expect(s.tensionN, `${kv} kV ${L} m`).toBeCloseTo(STRAIN.tensionPerSpanNm * L, 6);
        expect(s.sagM / L, `${kv} kV ${L} m`).toBeCloseTo(strainSagRatio(kv), 9);
        // The parabola for that tension.
        expect(s.sagM).toBeCloseTo((strainConductorWeightNm(kv) * L * L) / (8 * s.tensionN), 9);
      }
    }
    // Heavier conductor, more sag.
    expect(strainSagRatio(115)).toBeGreaterThan(strainSagRatio(69));
    expect(strainSagRatio(69)).toBeGreaterThan(strainSagRatio(12.47));
  });

  it('caps spans by the 13,350 N tension limit, the same for every voltage, and checks ground clearance on its own', () => {
    expect(strainMaxSpan()).toBeCloseTo(STRAIN.maxTensionN / STRAIN.tensionPerSpanNm, 6);
    for (const kv of [12.47, 69, 115]) {
      expect(strainSpan(kv, strainMaxSpan() - 0.5).tensionOk).toBe(true);
      expect(strainSpan(kv, strainMaxSpan() + 0.5).tensionOk).toBe(false);
      // At the game's heights the tension limit is reached before a span sags into the ground clearance.
      expect(strainSpan(kv, strainMaxSpan()).clearanceOk, `${kv} kV`).toBe(true);
      expect(busHeightOf(kv) - strainSpan(kv, strainMaxSpan()).sagM).toBeGreaterThanOrEqual(strainMinHeight(kv));
    }
  });
});

function busHeightOf(kv: number) {
  return strainLayout(line([[0, 0], [10, 0]], kv), () => 'free').attachHeight;
}

describe('Over the Easement', () => {
  const level = getLevel(L9)!;
  const sol = () => SOLUTIONS[L9]!();
  const findings = (d: Design) => reviewDesign(d, level).findings.map((f) => f.checkId);
  const h1 = (d: Design) => d.conductors.find((c) => c.id === 'H1')!;

  it('lets strain bus span the easement, but not rigid bus', () => {
    setSiteAltitude(level.site.altitudeM);
    expect(findings(sol())).not.toContain('site.nobuild');
    const rigid = sol();
    h1(rigid).construction = 'rigid';
    expect(findings(rigid)).toContain('site.nobuild');
    const r = reviewDesign(rigid, level);
    expect(r.objectives.find((o) => o.objective.kind === 'strain_span')!.met).toBe(false);
  });

  it('keeps the dead-end structures out of the easement and off equipment', () => {
    // End the strain bus inside the easement: its structure would stand there.
    const d = sol();
    const c = h1(d);
    c.points = [c.points[0]!, { x: 15, y: 18 }];
    d.conductors.push({ id: 'HX', kv: 69, elevation: 'low', size: 'pipe2', points: [{ x: 15, y: 18 }, { x: 27, y: 18 }] });
    expect(findings(d)).toContain('strain.structure');
    // Put equipment where the far structure stands.
    const d2 = sol();
    const st = strainLayoutIn(d2, h1(d2)).structures[1]!;
    d2.items.push({ id: 'ZZ', kind: 'mast', x: st.rect.x - 0.2, y: st.rect.y + st.rect.h - 0.6, rot: 0, kv: 0, props: { heightM: 15 } });
    const r2 = reviewDesign(d2, level);
    const f = r2.findings.find((x) => x.checkId === 'strain.structure');
    expect(f?.itemIds).toEqual(['ZZ']);
  });

  it('makes strain bus everywhere fail: spans too short to string, and over budget', () => {
    const all = sol();
    all.conductors = all.conductors.map((c) => ({ ...c, construction: 'strain' as const, elevation: 'high' as const }));
    const r = reviewDesign(all, level);
    expect(r.findings.map((f) => f.checkId)).toContain('strain.short');
    expect(r.cost.total).toBeGreaterThan(level.budget);
    expect(r.passed).toBe(false);
  });

  it('prices strain bus by its structures: dearer than rigid for a short run, cheaper than high rigid for a long one', () => {
    const rigidHigh = (L: number): Conductor => ({ id: 'R', kv: 69, elevation: 'high', size: 'pipe2', points: [{ x: 0, y: 0 }, { x: L, y: 0 }] });
    const strain = (L: number): Conductor => ({ ...rigidHigh(L), id: 'S', construction: 'strain' });
    expect(conductorCost(strain(6))).toBeGreaterThan(conductorCost(rigidHigh(6)));
    expect(conductorCost(strain(60))).toBeLessThan(conductorCost(rigidHigh(60)));
  });

  it('needs a span long enough for both insulator strings', () => {
    expect(strainMinSpan(12.47)).toBeGreaterThan(3);
    expect(strainMinSpan(69)).toBeGreaterThan(strainMinSpan(12.47));
  });
});
