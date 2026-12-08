import { describe, expect, it } from 'vitest';
import { analyzePeel } from '../src/analysis/peel';
import { tareGroupNote, tareLabels } from '../src/analysis/tareLabels';
import { defaultPeel } from '../src/state/defaults';
import { migrateState } from '../src/storage/project';
import { GF_TO_N, type PeelRunMeta, type PeelSettings, type TareCorrection } from '../src/types';

const tareDefaults = defaultPeel().settings.tareCheck;
const settings = (tare: Partial<PeelSettings['tareCheck']> = {}): PeelSettings => ({ ...defaultPeel().settings, tareCheck: { ...tareDefaults, ...tare } });
const meta = (patch: Partial<PeelRunMeta> = {}): PeelRunMeta => ({ lengthMm: 50, widthMm: 10, thicknessMm: 1, angleDeg: 90, failureMode: 'unspecified', manualDetachMm: null, ...patch });
const on = (confirmedByUser = false): TareCorrection => ({ applied: true, residualGf: NaN, driftGf: NaN, preTareGf: null, windowFromMm: NaN, windowToMm: NaN, confirmedByUser });

/**
 * Synthetic 90° peel at 0.1 mm per sample, pulled in −z (tensile force recorded negative): ramp to a
 * flat 200 gf plateau up to 50 mm, released to 0 by 51 mm (detachment), then `tailMm` of offset window
 * after the 1.5 mm start offset (the stage stops at 51 + 1.5 + tailMm). A tare offset adds `offsetGf`
 * (tensile) to the whole trace; `bump` adds a small secondary peak after detachment; `driftGf` makes
 * the offset window drift linearly by twice that amount (so second half − first half ≈ driftGf).
 */
function peelRun(offsetGf: number, tailMm: number | null, opt: { bump?: { atMm: number; gf: number }; driftGf?: number; preTareGf?: number } = {}) {
  const endMm = tailMm === null ? 51 : 51 + 1.5 + tailMm;
  const F: number[] = [];
  for (let i = 0; i <= Math.round(endMm * 10); i++) {
    const d = i * 0.1;
    let t = d < 2 ? 100 * d : d < 50 ? 200 : d < 51 ? 200 * (51 - d) : 0;
    if (opt.bump && Math.abs(d - opt.bump.atMm) < 0.3) t += opt.bump.gf * (1 - Math.abs(d - opt.bump.atMm) / 0.3);
    if (opt.driftGf && d > 52.5) t += (2 * opt.driftGf * (d - 52.5)) / (endMm - 52.5);
    F.push(-(t + offsetGf));
  }
  return { time_s: F.map((_, i) => i * 0.02), z_mm: F.map((_, i) => -i * 0.1), force_gf: F, amplitudeMm: -65, preTareGf: opt.preTareGf ?? null };
}
const gShift = (gf: number) => ((gf * GF_TO_N) / 10) * 1000; // J/m² at w = 10 mm, 90°

describe('90° peel tare offset: tiers, guards and confirmation', () => {
  it('a flat 3 mm tail at +10 gf is "full" and is corrected by 10 gf', () => {
    const raw = analyzePeel(peelRun(10, 3), meta(), settings());
    const t = raw.tare!;
    expect(t.tier).toBe('full');
    expect(t.windowLengthMm).toBeCloseTo(3, 1);
    expect(t.offsetGf).toBeCloseTo(10, 6);
    expect(t.offsetSource).toBe('post-detach');
    expect(t.autoEligible).toBe(true);
    expect(t.needsConfirmation).toBe(false);
    expect(t.gMeasuredJm2).toBe(raw.toughnessJm2);
    const c = analyzePeel(peelRun(10, 3), meta({ tareCorrection: on() }), settings());
    expect(c.tare!.applied).toBe(true);
    expect(c.plateau.meanGf).toBeCloseTo(200, 6);
    expect(raw.toughnessJm2 - c.toughnessJm2).toBeCloseTo(gShift(10), 6);
    expect(c.tare!.gMeasuredJm2).toBeCloseTo(raw.toughnessJm2, 9);
  });

  it('a 1.5 mm tail is "short": not applied until the user confirms it', () => {
    const raw = analyzePeel(peelRun(10, 1.5), meta(), settings());
    expect(raw.tare!.tier).toBe('short');
    expect(raw.tare!.autoEligible).toBe(false);
    expect(raw.tare!.needsConfirmation).toBe(true);
    const batch = analyzePeel(peelRun(10, 1.5), meta({ tareCorrection: on(false) }), settings());
    expect(batch.tare!.applied).toBe(false);
    expect(batch.toughnessJm2).toBe(raw.toughnessJm2);
    const confirmed = analyzePeel(peelRun(10, 1.5), meta({ tareCorrection: on(true) }), settings());
    expect(confirmed.tare!.applied).toBe(true);
    expect(confirmed.tare!.confirmedByUser).toBe(true);
    expect(raw.toughnessJm2 - confirmed.toughnessJm2).toBeCloseTo(gShift(10), 6);
  });

  it('a 0.4 mm tail, or none, is "not checked" and G stays as measured', () => {
    for (const tail of [0.4, null]) {
      const raw = analyzePeel(peelRun(10, tail), meta(), settings());
      expect(raw.tare!.tier).toBe('not_checked');
      expect(raw.tare!.valid).toBe(false);
      expect(raw.tare!.offsetSource).toBe('none');
      const tried = analyzePeel(peelRun(10, tail), meta({ tareCorrection: on(true) }), settings());
      expect(tried.tare!.applied).toBe(false);
      expect(tried.toughnessJm2).toBe(raw.toughnessJm2);
    }
  });

  it('a 0.8 mm flat tail at +17.5 gf is "very_short": needs confirmation, subtracted only when confirmed', () => {
    const raw = analyzePeel(peelRun(17.5, 0.8), meta(), settings());
    const t = raw.tare!;
    expect(t.tier).toBe('very_short');
    expect(t.windowLengthMm).toBeCloseTo(0.8, 6);
    expect(t.nWindow).toBeGreaterThanOrEqual(5);
    expect(t.offsetGf).toBeCloseTo(17.5, 6);
    expect(t.valid).toBe(true);
    expect(t.autoEligible).toBe(false);
    expect(t.needsConfirmation).toBe(true);
    expect(t.reason).toContain('very short tail (0.80 mm); check the peel curve before correcting');
    // Correct all flagged (no confirmation): not applied.
    const batch = analyzePeel(peelRun(17.5, 0.8), meta({ tareCorrection: on(false) }), settings());
    expect(batch.tare!.applied).toBe(false);
    expect(batch.toughnessJm2).toBe(raw.toughnessJm2);
    // Apply correction on the run: subtracted.
    const c = analyzePeel(peelRun(17.5, 0.8), meta({ tareCorrection: on(true) }), settings());
    expect(c.tare!.applied).toBe(true);
    expect(c.plateau.meanGf).toBeCloseTo(raw.plateau.meanGf - 17.5, 6);
    expect(raw.toughnessJm2 - c.toughnessJm2).toBeCloseTo(gShift(17.5), 6);
    // After a small secondary peak, the very short tail starts once the peak has decayed.
    const bumped = analyzePeel(peelRun(17.5, 0.8, { bump: { atMm: 52.2, gf: 25 } }), meta(), settings()).tare!;
    expect(bumped.secondaryPeak).not.toBeNull();
    expect(bumped.offsetGf).toBeCloseTo(17.5, 6);
    expect(['very_short', 'short']).toContain(bumped.tier);
    // Under 0.5 mm, or fewer than 5 points: not checked.
    expect(analyzePeel(peelRun(17.5, 0.4), meta(), settings()).tare!.tier).toBe('not_checked');
  });

  it('starts the window after a secondary peak has decayed, and the offset is right', () => {
    const r = analyzePeel(peelRun(10, 4, { bump: { atMm: 52.6, gf: 25 } }), meta(), settings());
    const t = r.tare!;
    expect(t.secondaryPeak).not.toBeNull();
    expect(t.secondaryPeak!.dispMm).toBeCloseTo(52.6, 1);
    expect(t.windowFromMm).toBeGreaterThan(52.6);
    expect(t.offsetGf).toBeCloseTo(10, 6);
    expect(t.tier).toBe('full');
    expect(t.windowFromMm).toBeLessThan(53.2); // right after the bump has decayed
    // Without the search the detected detachment lies after the bump and the window starts 1.5 mm later,
    // which would leave too little tail on runs stopped soon after detachment.
    const blind = analyzePeel(peelRun(10, 4, { bump: { atMm: 52.6, gf: 25 } }), meta(), settings({ secondaryPeakSearchMm: 0 })).tare!;
    expect(blind.secondaryPeak).toBeNull();
    expect(blind.windowFromMm - t.windowFromMm).toBeGreaterThan(1.4);
    // A bump inside the default window start would bias the offset if it were averaged in.
    const late = analyzePeel(peelRun(10, 4, { bump: { atMm: 53.0, gf: 25 } }), meta(), settings()).tare!;
    expect(late.offsetGf).toBeCloseTo(10, 6);
  });

  it('a drifting tail (5 gf drift) is "drifting" and not corrected automatically', () => {
    const t = analyzePeel(peelRun(10, 4, { driftGf: 5 }), meta(), settings()).tare!;
    expect(t.tier).toBe('drifting');
    expect(Math.abs(t.driftGf)).toBeGreaterThan(4);
    expect(t.autoEligible).toBe(false);
    expect(t.needsConfirmation).toBe(true);
    expect(analyzePeel(peelRun(10, 4, { driftGf: 5 }), meta({ tareCorrection: on(false) }), settings()).tare!.applied).toBe(false);
  });

  it('an offset of 60 % of the plateau is "large offset - review"', () => {
    // Plateau as measured = 200 + 300 = 500 gf; offset 300 gf = 60 %.
    const t = analyzePeel(peelRun(300, 3), meta(), settings()).tare!;
    expect(t.offsetGf).toBeCloseTo(300, 6);
    expect(t.residualPctPlateau).toBeCloseTo(60, 6);
    expect(t.largeOffset).toBe(true);
    expect(t.tier).toBe('full');
    expect(t.autoEligible).toBe(false);
    expect(t.needsConfirmation).toBe(true);
    expect(analyzePeel(peelRun(300, 3), meta({ tareCorrection: on(false) }), settings()).tare!.applied).toBe(false);
    expect(analyzePeel(peelRun(300, 3), meta({ tareCorrection: on(true) }), settings()).tare!.applied).toBe(true);
  });

  it('an offset of +1.5 gf is "within tolerance" and never subtracted', () => {
    const raw = analyzePeel(peelRun(1.5, 3), meta(), settings());
    expect(raw.tare!.withinTolerance).toBe(true);
    expect(raw.tare!.tier).toBe('full');
    expect(raw.tare!.valid).toBe(false);
    const tried = analyzePeel(peelRun(1.5, 3), meta({ tareCorrection: on(true) }), settings());
    expect(tried.tare!.applied).toBe(false);
    expect(tried.toughnessJm2).toBe(raw.toughnessJm2);
  });

  it('cross-checks the force tared out before Zero load: a match keeps the batch correction, a mismatch blocks it', () => {
    // Pulling is recorded negative, so the expected tensile offset is the recorded pre-tare Fz.
    const match = analyzePeel(peelRun(22.4, 3, { preTareGf: 22.9 }), meta(), settings()).tare!;
    expect(match.preTareCheck).toBe('match');
    expect(match.autoEligible).toBe(true);
    const mismatch = analyzePeel(peelRun(22, 3, { preTareGf: 5 }), meta(), settings()).tare!;
    expect(mismatch.preTareCheck).toBe('mismatch');
    expect(mismatch.autoEligible).toBe(false);
    expect(mismatch.needsConfirmation).toBe(true);
    expect(analyzePeel(peelRun(22, 3, { preTareGf: 5 }), meta({ tareCorrection: on(false) }), settings()).tare!.applied).toBe(false);
  });

  it('with allowPreTareOffset, a run without a tail is corrected with the pre-tare offset', () => {
    const off = analyzePeel(peelRun(15, null, { preTareGf: 15 }), meta(), settings()).tare!;
    expect(off.tier).toBe('not_checked');
    expect(off.valid).toBe(false); // off by default
    const raw = analyzePeel(peelRun(15, null, { preTareGf: 15 }), meta(), settings({ allowPreTareOffset: true }));
    expect(raw.tare!.offsetSource).toBe('pre-tare');
    expect(raw.tare!.offsetGf).toBeCloseTo(15, 9);
    expect(raw.tare!.needsConfirmation).toBe(true);
    const c = analyzePeel(peelRun(15, null, { preTareGf: 15 }), meta({ tareCorrection: on(true) }), settings({ allowPreTareOffset: true }));
    expect(c.tare!.applied).toBe(true);
    expect(c.tare!.offsetSource).toBe('pre-tare');
    expect(raw.toughnessJm2 - c.toughnessJm2).toBeCloseTo(gShift(15), 6);
  });

  it('older projects get the new settings and their corrections become tier "full", confirmed by the user', () => {
    const s = migrateState({ schemaVersion: 6, peel: { settings: { tareCheck: { thresholdGf: 3 } }, runs: { 'f#c1': { tareCorrection: { applied: true, residualGf: 22.4, driftGf: 0.1, preTareGf: 22.9, windowFromMm: 55, windowToMm: 60 } } } } } as never);
    expect(s.peel.settings.tareCheck).toEqual({ ...tareDefaults, thresholdGf: 3 });
    const t = s.peel.runs['f#c1'].tareCorrection!;
    expect(t).toMatchObject({ applied: true, tier: 'full', offsetSource: 'post-detach', confirmedByUser: true, residualGf: 22.4 });
  });

  it('labels each run the same way in the app and the exports', () => {
    const txt = (r: ReturnType<typeof analyzePeel>) => tareLabels(r.tare).map((l) => l.text);
    expect(txt(analyzePeel(peelRun(10, 3), meta({ tareCorrection: on() }), settings()))).toEqual(['Offset: full tail', 'corrected']);
    expect(txt(analyzePeel(peelRun(10, 1.5), meta(), settings()))).toEqual(['Offset: short tail']);
    expect(txt(analyzePeel(peelRun(10, 0.4), meta(), settings()))).toEqual(['Offset: not checked']);
    expect(txt(analyzePeel(peelRun(10, 0.8), meta(), settings()))).toEqual(['Offset: very short tail']);
    expect(txt(analyzePeel(peelRun(1.5, 3), meta(), settings()))).toEqual(['Offset: full tail', 'within tolerance']);
    expect(txt(analyzePeel(peelRun(10, 4, { driftGf: 5 }), meta(), settings()))).toEqual(['Offset: full tail', 'drifting']);
    expect(txt(analyzePeel(peelRun(300, 3), meta(), settings()))).toEqual(['Offset: full tail', 'large offset - review']);
    expect(txt(analyzePeel(peelRun(22.4, 3, { preTareGf: 22.9 }), meta(), settings()))).toEqual(['Offset: full tail', 'pre-tare match']);
    expect(txt(analyzePeel(peelRun(22, 3, { preTareGf: 5 }), meta(), settings()))).toEqual(['Offset: full tail', 'pre-tare mismatch']);
    expect(txt(analyzePeel(peelRun(15, null, { preTareGf: 15 }), meta(), settings({ allowPreTareOffset: true })))).toEqual(['Offset: pre-tare']);
    // Group counts; a group never checked says so.
    const t = (tail: number | null, off = 10, m = meta()) => analyzePeel(peelRun(off, tail), m, settings()).tare;
    expect(tareGroupNote([t(3, 10, meta({ tareCorrection: on() })), t(3, 1.5), t(0.4)])).toBe('1 corrected · 1 within tolerance · 1 not checked');
    expect(tareGroupNote([t(0.4), t(null)])).toMatch(/^all runs not checked/);
  });

  it('keeps the detachment of the uncorrected trace, so a dip after a large initiation peak is not taken for detachment', () => {
    // Like PET_dec_1, 15:19: initiation spike of 34 gf at 0.8 mm, dip to −1.5 gf, a low 10–11 gf plateau
    // (offset 4.5 gf included) until detachment at 48.8 mm, then a flat 4.5 gf tail to 63 mm.
    const F: number[] = [];
    for (let i = 0; i <= 630; i++) {
      const d = i * 0.1;
      const t = d < 0.8 ? 34 * (d / 0.8) : d < 1.9 ? 34 - (35.5 * (d - 0.8)) / 1.1 : d < 6 ? -1.5 + (12 * (d - 1.9)) / 4.1 : d < 48 ? 10.5 : d < 49 ? 10.5 - 6 * (d - 48) : 4.5;
      F.push(-t);
    }
    const run = { time_s: F.map((_, i) => i * 0.02), z_mm: F.map((_, i) => -i * 0.1), force_gf: F, amplitudeMm: -65 };
    const m = meta({ widthMm: 20 });
    const raw = analyzePeel(run, m, settings());
    expect(raw.tare!.offsetGf).toBeCloseTo(4.5, 1);
    const c = analyzePeel(run, meta({ widthMm: 20, tareCorrection: on() }), settings());
    expect(c.tare!.applied).toBe(true);
    expect(c.detach.dispMm).toBeCloseTo(raw.tare!.detachMm!, 6); // not ~2 mm after the spike
    expect(c.window.toMm).toBeGreaterThan(30);
    expect(c.plateau.meanGf).toBeLessThan(raw.plateau.meanGf); // subtracting a positive offset lowers F̄ss …
    expect(c.toughnessJm2).toBeLessThan(raw.toughnessJm2); // … and G_peel
    expect(c.plateau.meanGf).toBeCloseTo(6, 0);
  });

  it('never puts detachment before the gel length is peeled (50 mm strip)', () => {
    // A 3 mm dip to 0 at 30 mm (e.g. the strip slipping) followed by more peeling to 50 mm, then a flat 4 gf tail.
    const F: number[] = [];
    for (let i = 0; i <= 560; i++) {
      const d = i * 0.1;
      const t = d < 2 ? 100 * d : d >= 30 && d < 33 ? 0 : d < 50 ? 200 : d < 51 ? 200 * (51 - d) : 0;
      F.push(-(t + 4));
    }
    const run = { time_s: F.map((_, i) => i * 0.02), z_mm: F.map((_, i) => -i * 0.1), force_gf: F, amplitudeMm: -65 };
    const r = analyzePeel(run, meta(), settings());
    expect(r.detach.dispMm).toBeGreaterThanOrEqual(50); // not at 30 mm
    expect(r.window.toMm).toBeGreaterThan(30);
    expect(r.tare!.detachMm).toBeGreaterThanOrEqual(50);
    expect(r.tare!.offsetGf).toBeCloseTo(4, 6);
    // With a 25 mm gel the same dip (at 30 mm) would be accepted as detachment.
    expect(analyzePeel(run, meta({ lengthMm: 25 }), settings()).detach.dispMm).toBeCloseTo(30, 0);
    // A stage stopped before the strip was peeled: not checked, and why.
    const short = { ...run, force_gf: F.slice(0, 450), time_s: run.time_s.slice(0, 450), z_mm: run.z_mm.slice(0, 450) };
    const t = analyzePeel(short, meta(), settings()).tare!;
    expect(t.tier).toBe('not_checked');
    expect(t.reason).toMatch(/before the 50 mm strip was peeled/);
  });
});

