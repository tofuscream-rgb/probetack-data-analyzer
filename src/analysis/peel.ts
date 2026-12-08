/**
 * 90° peel analysis of one Mach-1 run (a hydrogel strip peeled from a substrate
 * on a sliding stage, so the peel angle stays at 90°).
 *
 * Reported, following ASTM D6862 / ISO 8510-1 and common hydrogel practice:
 *   - peak force (and the initiation peak before the steady state),
 *   - average (plateau) peel force F̄ over a stated steady-state window, with its
 *     SD, CV, minimum and maximum,
 *   - peel strength F̄ / w (N/mm and N/m),
 *   - peel energy G = F̄ / w · (1 − cos θ) (J/m²; = F̄ / w at 90°), the energy release
 *     rate of a steady peel of an inextensible strip (Rivlin 1944; Kendall 1975 without
 *     the elastic term), shown before 1.10 as "apparent interfacial toughness Γ",
 *   - work (area under force–displacement), work to detachment and work per
 *     peeled area W / (w · peeled length), an energy-based check of Γ,
 *   - peeled length, peel rate, failure mode.
 *
 * The force–displacement processing (valid points, |z − z₀|, loading direction,
 * baseline, peak, envelope integration, end-of-peeling detection) is shared with
 * the lap-shear analysis. Raw data are never modified; nothing throws.
 */
import type { TareOffsetSource, TareTier } from '../types';
import type { Cycle, LapShearSettings, PeelRunMeta, PeelSettings } from '../types';
import { GF_TO_N } from '../types';
import { analyzeLapShear, describe, type LapShearResult, type RunInput } from './lapShear';
import { median } from './stats';
import { sourceText } from './references';

export interface PeelResult {
  ok: boolean;
  error: string | null;
  missing: string[];
  warnings: string[];
  /** Shared force–displacement analysis (series, peak, work, baseline, quality). */
  curve: LapShearResult;
  dims: { lengthMm: number; widthMm: number; thicknessMm: number; angleDeg: number };
  peak: { forceGf: number; forceN: number; dispMm: number; timeS: number; perWidthNm: number } | null;
  /** F_pre,max: largest loading force for 0 ≤ travel < start of the steady-state window, and its travel. */
  initiationPeak: { forceN: number; dispMm: number } | null;
  /**
   * Initiation metrics from F_pre,max: apparent peak energy G_pre = F_pre,max / w × (1 − cos θ) (J/m²)
   * and the peak/steady ratio F_pre,max / F̄_ss (–). NaN when there is no point before the window.
   */
  initiation: { gPreJm2: number; ratio: number };
  /** End of peeling (complete detachment). */
  detach: { dispMm: number | null; source: 'auto' | 'manual' | 'none'; note: string };
  /** Peeled length used for the automatic window and the work per peeled area. */
  peeledLengthMm: number;
  window: { fromMm: number; toMm: number; source: 'auto' | 'custom'; n: number; note: string };
  plateau: { meanGf: number; meanN: number; medianN: number; sdN: number; cv: number; minN: number; maxN: number };
  /** F̄ / w. */
  peelStrengthNmm: number;
  peelStrengthNm: number;
  /** Γ = F̄ / w · (1 − cos θ). */
  toughnessJm2: number;
  work: { fullMJ: number; toDetachMJ: number | null; selectedMJ: number; selectedFromMm: number; selectedToMm: number; perPeeledAreaJm2: number };
  peelRateMmS: number;
  /** Post-detachment tare check of the uncorrected trace (null when the check is switched off). */
  tare: TareResult | null;
}

export interface TareResult {
  /** 'flagged' = possible tare offset; 'ok' = back to zero; 'cannotCheck' = no valid residual. */
  status: 'ok' | 'flagged' | 'cannotCheck';
  /** Why the run could not be checked (or '' ). */
  reason: string;
  /** Mean tensile force in the residual window (gf, tensile sign). */
  residualGf: number;
  /** Residual normalised like G_peel: residual × (gf→N) / w × (1 − cos θ), J/m². */
  residualJm2: number;
  /** Residual as % of the uncorrected steady-state plateau force. */
  residualPctPlateau: number;
  /** Mean of the second half of the window minus mean of the first half (gf). */
  driftGf: number;
  windowFromMm: number;
  windowToMm: number;
  nWindow: number;
  /** Where the window starts from: the detected (or typed) detachment, or where the force settles at the end. */
  detachFrom: 'detected' | 'settled' | 'none';
  detachMm: number | null;
  /** Mean Fz of the stationary block before <Zero Load> (as recorded), and the residual it predicts (tensile sign). */
  preTareGf: number | null;
  expectedGf: number | null;
  /** |expected − measured| > threshold. */
  mismatch: boolean;
  /** An offset can be subtracted (from after detachment, or before Zero load when that is allowed). */
  valid: boolean;
  /** The correction is applied to this result. */
  applied: boolean;
  /** How much flat force there is after detachment (window length and drift). */
  tier: TareTier;
  /** Length of the offset window (mm); 0 when there is no data after detachment. */
  windowLengthMm: number;
  /** A small secondary peak within secondaryPeakSearchMm after detachment; the window starts once it has decayed. */
  secondaryPeak: { dispMm: number; forceGf: number } | null;
  /** |offset| ≤ thresholdGf: kept as information, never subtracted. */
  withinTolerance: boolean;
  /** |offset| > largeOffsetFraction × plateau force: never corrected without review. */
  largeOffset: boolean;
  /** Agreement of the offset with the force tared out before Zero load (null when there is no pre-tare). */
  preTareCheck: 'match' | 'mismatch' | null;
  /** Where the offset that would be subtracted comes from. */
  offsetSource: TareOffsetSource;
  /** The offset that is (or would be) subtracted (gf, tensile sign). */
  offsetGf: number;
  /** Correctable by "Correct all flagged": full tier, outside tolerance, not large, no pre-tare mismatch. */
  autoEligible: boolean;
  /** Correctable only after the user confirms it run by run (short, drifting, large offset, pre-tare mismatch or pre-tare offset). */
  needsConfirmation: boolean;
  /** The correction was switched on run by run by the user. */
  confirmedByUser: boolean;
  /** G_peel of the uncorrected trace (J/m²), whatever the correction. */
  gMeasuredJm2: number;
}

const rad = (deg: number) => (deg * Math.PI) / 180;

/** Settings for the shared curve analysis: detachment plays the role of lap-shear failure. */
function curveSettings(s: PeelSettings): LapShearSettings {
  return {
    integration: s.integration.mode === 'window' ? { ...s.integration, mode: 'full' } : s.integration,
    baseline: s.baseline,
    failure: s.detach,
    direction: s.direction,
    gapFactor: s.gapFactor,
    defaults: { lengthMm: s.defaults.lengthMm, widthMm: s.defaults.widthMm, thicknessMm: s.defaults.thicknessMm },
  };
}

/**
 * Peel analysis with the post-detachment tare check. The check always looks at the uncorrected
 * trace. The offset is subtracted from the whole tensile-force trace (and every result — plateau,
 * G_peel, CV, work, … — recomputed) when the run's correction is on and the run is eligible: either
 * for the batch correction (full tail that passes every check) or confirmed by the user run by run.
 */
export function analyzePeel(run: RunInput & { preTareGf?: number | null }, meta: PeelRunMeta, s: PeelSettings): PeelResult {
  const raw = analyzePeelCore(run, meta, s);
  const tc = s.tareCheck;
  if (!tc?.enabled || !raw.ok) return raw;
  const tare = checkTare(raw, run.preTareGf ?? null, tc);
  const tcm = meta.tareCorrection;
  const confirmed = tcm?.confirmedByUser === true;
  const apply = tcm?.applied === true && tare.valid && (tare.autoEligible || (tare.needsConfirmation && confirmed));
  if (!apply) return { ...raw, tare: { ...tare, confirmedByUser: confirmed && tcm?.applied === true } };
  // F_tensile' = F_tensile − r, and F_tensile = sign × Fz, so Fz' = Fz − sign × r.
  const sign = raw.curve.loadingSign;
  const force = Float64Array.from(run.force_gf, (v) => v - sign * tare.offsetGf);
  // The detachment found on the uncorrected trace (where the offset window starts) is kept: on the shifted
  // trace a dip after a large initiation peak can fall under the detection threshold and be taken for
  // detachment, which would move the steady-state window onto the initiation peak.
  const corrected = analyzePeelCore({ ...run, force_gf: force }, meta, { ...s, direction: sign < 0 ? 'negative' : 'positive' }, tare.detachMm);
  const what = tare.offsetSource === 'pre-tare' ? 'force tared out before Zero load' : 'offset after detachment';
  return {
    ...corrected,
    warnings: [...corrected.warnings, `Tare corrected (${what}): ${tare.offsetGf.toFixed(2)} gf subtracted from the whole tensile force trace.`],
    tare: { ...tare, applied: true, confirmedByUser: confirmed },
  };
}

const meanOf = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

/** Shortest tail (mm) and fewest points that can give a "very_short" offset, corrected only after confirmation. */
export const VERY_SHORT_TAIL_MM = 0.5;
export const VERY_SHORT_TAIL_POINTS = 5;

/**
 * Tare offset after detachment.
 *  1. Detachment: the detected (or typed) one; when none was found — a constant offset can keep the
 *     force above the detection threshold — where the force settles for good at the end.
 *  2. Window: from detachment + windowOffsetMm to the end of travel; when a small secondary peak (loose
 *     strip, last fibril) lies within secondaryPeakSearchMm after detachment, from the first point after
 *     it that is within thresholdGf of the later level.
 *  3. Tier: "not_checked" (window < 0.5 mm, fewer than 5 points, or no data), "very_short" (0.5 mm to
 *     shortWindowMm, at least 5 points; only after confirmation), "short" (< minWindowMm), "drifting"
 *     (|drift| > maxDriftGf), else "full".
 *  4. Guards: within tolerance (|offset| ≤ thresholdGf, never subtracted), large offset (> fraction of
 *     the plateau: review), pre-tare match or mismatch (a mismatch blocks the batch correction).
 *  5. With allowPreTareOffset, an unchecked run with a pre-tare reading may use it as the offset.
 */
export function checkTare(r: PeelResult, preTareGf: number | null, tc: PeelSettings['tareCheck']): TareResult {
  const { dispMm, loadGf } = r.curve.series;
  const ip = r.curve.peak?.index ?? -1;
  const valid: number[] = [];
  for (let i = Math.max(0, ip); i < dispMm.length; i++) if (Number.isFinite(dispMm[i]) && Number.isFinite(loadGf[i])) valid.push(i);
  let maxDisp = -Infinity;
  for (const i of valid) maxDisp = Math.max(maxDisp, dispMm[i]);
  const w = r.dims.widthMm;
  const factor = 1 - Math.cos(rad(r.dims.angleDeg));
  const toJm2 = (gf: number) => ((gf * GF_TO_N) / w) * 1000 * factor;
  const plateauGf = r.plateau.meanGf;
  const expectedGf = preTareGf !== null ? -r.curve.loadingSign * preTareGf : null;
  const shortMm = tc.shortWindowMm ?? 1;
  const largeFrac = tc.largeOffsetFraction ?? 0.5;
  const base: TareResult = {
    status: 'cannotCheck', reason: '', residualGf: NaN, residualJm2: NaN, residualPctPlateau: NaN, driftGf: NaN,
    windowFromMm: NaN, windowToMm: NaN, nWindow: 0, detachFrom: 'none', detachMm: null, preTareGf, expectedGf, mismatch: false, valid: false, applied: false,
    tier: 'not_checked', windowLengthMm: 0, secondaryPeak: null, withinTolerance: false, largeOffset: false, preTareCheck: null,
    offsetSource: 'none', offsetGf: NaN, autoEligible: false, needsConfirmation: false, confirmedByUser: false, gMeasuredJm2: r.toughnessJm2,
  };
  // Runs without a usable tail: optionally corrected with the pre-tare reading (confirmation needed).
  const unchecked = (t: TareResult): TareResult => {
    if (!tc.allowPreTareOffset || expectedGf === null) return t;
    const large = Number.isFinite(plateauGf) && Math.abs(expectedGf) > largeFrac * Math.abs(plateauGf);
    const within = Math.abs(expectedGf) <= tc.thresholdGf;
    return {
      ...t, offsetSource: 'pre-tare', offsetGf: expectedGf, withinTolerance: within, largeOffset: large,
      valid: !within, needsConfirmation: !within, status: within ? 'ok' : 'flagged',
      reason: within ? 'Offset from the pre-tare reading is within tolerance.' : `${t.reason} Offset from the force tared out before Zero load can be used.`,
    };
  };
  if (ip < 0 || valid.length < 3) return unchecked({ ...base, reason: 'Cannot check: no peak or too few points.' });

  const searchMm = tc.secondaryPeakSearchMm ?? 2;
  // The strip is bonded over the gel length: detachment cannot come before that length is peeled.
  const minDetach = r.dims.lengthMm > 0 && Number.isFinite(r.dims.lengthMm) ? r.dims.lengthMm : -Infinity;
  /**
   * Walk back from index k (into `valid`) over points within ±band of the tail level, and over short
   * bumps above it (secondary peaks) that settle back to the level within searchMm; the plateau itself
   * never returns to the level that close, so the walk stops at the end of the final drop.
   */
  const settleBack = (start: number, level: number, band: number, walkFlat: boolean): number => {
    const flat = (k: number) => Math.abs(loadGf[valid[k]] - level) <= band;
    let k = start;
    for (;;) {
      if (walkFlat) while (k > 0 && flat(k - 1) && valid[k - 1] > ip && dispMm[valid[k - 1]] >= minDetach) k--;
      let m = k - 1;
      while (m > 0 && !flat(m) && loadGf[valid[m]] > level && dispMm[valid[k]] - dispMm[valid[m]] <= searchMm) m--;
      if (m > 0 && m < k - 1 && flat(m) && valid[m] > ip && dispMm[valid[m]] >= minDetach) { k = m; walkFlat = true; continue; }
      return k;
    }
  };

  let detachMm: number | null = r.detach.dispMm;
  let detachFrom: TareResult['detachFrom'] = detachMm !== null ? 'detected' : 'none';
  if (detachMm !== null) {
    // The detector needs many consecutive low points, so a secondary peak can push it past the bump;
    // step back to the end of the final drop (only over bumps that settle back to the tail level).
    const k0 = valid.findIndex((i) => dispMm[i] >= detachMm!);
    const tailVals = valid.slice(k0).map((i) => loadGf[i]);
    if (k0 > 0 && tailVals.length >= 2) {
      const k = settleBack(k0, median(tailVals.slice(Math.floor(tailVals.length / 2))), tc.thresholdGf, false);
      if (k < k0) detachMm = dispMm[valid[k]];
    }
  } else {
    // Settled level: median over the last minimum-window length of travel; detachment = start of the
    // final stretch within ±band of it (band: twice the threshold, or 5% of the peak height).
    const tail = valid.filter((i) => dispMm[i] >= maxDisp - Math.max(tc.minWindowMm, 0.5)).map((i) => loadGf[i]);
    const level = median(tail);
    const band = Math.max(2 * tc.thresholdGf, 0.05 * Math.abs(r.curve.peak!.forceGf - level));
    const k = settleBack(valid.length - 1, level, band, true);
    if (valid[k] > ip) { detachMm = dispMm[valid[k]]; detachFrom = 'settled'; }
  }
  if (detachMm !== null && detachMm < minDetach) {
    // A detachment before the bonded length is peeled (typed by hand, or the force settling early) is moved to it.
    const first = valid.find((i) => dispMm[i] >= minDetach);
    detachMm = first !== undefined ? dispMm[first] : null;
  }
  if (detachMm === null) return unchecked({ ...base, reason: Number.isFinite(minDetach) && maxDisp < minDetach ? `Not checked: the stage stopped at ${maxDisp.toFixed(1)} mm, before the ${minDetach} mm strip was peeled.` : 'Not checked: no detachment found.' });

  // ---- window start: after a small secondary peak, else detachment + offset -------------------
  const after = valid.filter((i) => dispMm[i] > detachMm!);
  const searchTo = detachMm + searchMm;
  const inSearch = after.filter((i) => dispMm[i] <= searchTo);
  let from = detachMm + tc.windowOffsetMm;
  let secondaryPeak: TareResult['secondaryPeak'] = null;
  if (inSearch.length >= 3) {
    let j = inSearch[0];
    for (const i of inSearch) if (loadGf[i] > loadGf[j]) j = i;
    // A bump still rising at the end of the search range: follow it to its top.
    for (let k = after.indexOf(j) + 1; k < after.length && loadGf[after[k]] > loadGf[j]; k++) j = after[k];
    const later = after.filter((i) => i > j);
    if (later.length >= 2) {
      // Later level: median of the second half of the points after the bump.
      const level = median(later.slice(Math.floor(later.length / 2)).map((i) => loadGf[i]));
      // A bump: a dip of more than the threshold before it, and above the later level by more than the threshold.
      const dip = Math.min(...inSearch.filter((i) => i < j).map((i) => loadGf[i]));
      if (loadGf[j] - level > tc.thresholdGf && Number.isFinite(dip) && loadGf[j] - dip > tc.thresholdGf) {
        const decayed = later.find((i) => Math.abs(loadGf[i] - level) <= tc.thresholdGf);
        secondaryPeak = { dispMm: dispMm[j], forceGf: loadGf[j] };
        from = decayed !== undefined ? dispMm[decayed] : maxDisp;
      }
    }
  }
  const to = maxDisp;
  const win = valid.filter((i) => dispMm[i] >= from && dispMm[i] <= to);
  const lengthMm = win.length ? Math.max(0, to - from) : 0;
  const placed: TareResult = { ...base, windowFromMm: from, windowToMm: to, nWindow: win.length, windowLengthMm: lengthMm, detachFrom, detachMm, secondaryPeak };
  // A tail shorter than shortWindowMm can still be used, after confirmation, from 0.5 mm with at least 5 points.
  const veryShort = !(lengthMm >= shortMm && win.length >= 4) && lengthMm >= VERY_SHORT_TAIL_MM && win.length >= VERY_SHORT_TAIL_POINTS;
  if (!(lengthMm >= shortMm && win.length >= 4) && !veryShort) {
    return unchecked({ ...placed, reason: win.length ? `Not checked: only ${lengthMm.toFixed(2)} mm (${win.length} points) of data after detachment (at least ${VERY_SHORT_TAIL_MM} mm and ${VERY_SHORT_TAIL_POINTS} points needed).` : 'Not checked: no data after detachment (the stage stopped at detachment).' });
  }

  const vals = win.map((i) => loadGf[i]);
  const offsetGf = meanOf(vals);
  const half = Math.floor(vals.length / 2);
  const driftGf = meanOf(vals.slice(half)) - meanOf(vals.slice(0, half));
  const tier: TareTier = veryShort ? 'very_short' : lengthMm < tc.minWindowMm ? 'short' : Math.abs(driftGf) > tc.maxDriftGf ? 'drifting' : 'full';
  const withinTolerance = Math.abs(offsetGf) <= tc.thresholdGf;
  // Large offset, or (without a detected detachment) a level close to the peel force: the strip may still be attached.
  const largeOffset = Number.isFinite(plateauGf) && Math.abs(offsetGf) > largeFrac * Math.abs(plateauGf);
  const preTareCheck = expectedGf === null ? null : Math.abs(expectedGf - offsetGf) <= tc.thresholdGf ? 'match' : 'mismatch';
  const autoEligible = !withinTolerance && tier === 'full' && !largeOffset && preTareCheck !== 'mismatch';
  const needsConfirmation = !withinTolerance && !autoEligible;
  const reasons = [
    tier === 'very_short' ? `very short tail (${lengthMm.toFixed(2)} mm); check the peel curve before correcting` : null,
    tier === 'short' ? `short tail (${lengthMm.toFixed(2)} mm)` : null,
    tier === 'drifting' ? `force drifting by ${driftGf.toFixed(2)} gf` : null,
    largeOffset ? `large offset (${((offsetGf / plateauGf) * 100).toFixed(0)} % of the plateau${detachFrom === 'settled' ? '; the strip may not have detached' : ''})` : null,
    preTareCheck === 'mismatch' ? `pre-tare mismatch (expected ${expectedGf!.toFixed(2)} gf)` : null,
  ].filter(Boolean);
  return {
    ...placed,
    residualGf: offsetGf,
    driftGf,
    residualJm2: toJm2(offsetGf),
    residualPctPlateau: (offsetGf / plateauGf) * 100,
    mismatch: preTareCheck === 'mismatch',
    tier, withinTolerance, largeOffset, preTareCheck,
    offsetSource: 'post-detach', offsetGf,
    autoEligible, needsConfirmation,
    valid: !withinTolerance,
    status: withinTolerance ? 'ok' : 'flagged',
    reason: withinTolerance ? 'Within tolerance' : needsConfirmation ? `Possible tare offset; review before correcting: ${reasons.join(', ')}.` : 'Possible tare offset',
  };
}

/** `keepDetachMm`: detachment of the uncorrected trace, kept when the tare-corrected trace is analysed. */
function analyzePeelCore(run: RunInput, meta: PeelRunMeta, s: PeelSettings, keepDetachMm: number | null = null): PeelResult {
  const curve = analyzeLapShear(
    run,
    { lengthMm: meta.lengthMm, widthMm: meta.widthMm, thicknessMm: meta.thicknessMm, failureMode: meta.failureMode, manualFailureMm: meta.manualDetachMm ?? keepDetachMm },
    // The strip is bonded over the gel length: it cannot detach before that length has been peeled.
    { ...curveSettings(s), failure: { ...s.detach, minDispMm: meta.lengthMm > 0 && Number.isFinite(meta.lengthMm) ? meta.lengthMm : undefined } },
  );
  const dims = { lengthMm: meta.lengthMm, widthMm: meta.widthMm, thicknessMm: meta.thicknessMm, angleDeg: meta.angleDeg };
  const warnings = curve.warnings.map((w) => w.replace('Overlap length', 'Gel length').replace('Overlap width', 'Gel width'));
  const w = meta.widthMm > 0 && Number.isFinite(meta.widthMm) ? meta.widthMm : NaN;
  const angleOk = Number.isFinite(meta.angleDeg) && meta.angleDeg > 0 && meta.angleDeg <= 180;
  if (!angleOk) warnings.push('Peel angle must be between 0 and 180°.');
  const nan = { meanGf: NaN, meanN: NaN, medianN: NaN, sdN: NaN, cv: NaN, minN: NaN, maxN: NaN };
  const base: PeelResult = {
    ok: curve.ok,
    error: curve.error,
    missing: curve.missing,
    warnings,
    curve,
    dims,
    peak: null,
    initiationPeak: null,
    initiation: { gPreJm2: NaN, ratio: NaN },
    detach: { dispMm: null, source: 'none', note: '' },
    peeledLengthMm: NaN,
    window: { fromMm: NaN, toMm: NaN, source: s.plateau.mode, n: 0, note: '' },
    plateau: nan,
    peelStrengthNmm: NaN,
    peelStrengthNm: NaN,
    toughnessJm2: NaN,
    tare: null,
    work: { fullMJ: NaN, toDetachMJ: null, selectedMJ: NaN, selectedFromMm: NaN, selectedToMm: NaN, perPeeledAreaJm2: NaN },
    peelRateMmS: NaN,
  };
  if (!curve.ok || !curve.peak) return base;

  const { dispMm, loadGf } = curve.series;
  const time = run.time_s;
  let maxDisp = 0;
  for (let i = 0; i < dispMm.length; i++) if (Number.isFinite(dispMm[i]) && Number.isFinite(loadGf[i])) maxDisp = Math.max(maxDisp, dispMm[i]);
  const kept = meta.manualDetachMm === null && keepDetachMm !== null && curve.failure.dispMm !== null;
  const detach = {
    dispMm: curve.failure.dispMm,
    source: kept ? ('auto' as const) : curve.failure.source,
    note: kept
      ? `Detachment of the uncorrected trace (${curve.failure.dispMm!.toFixed(2)} mm), kept after the tare correction.`
      : curve.failure.note.replace('Complete failure', 'Detachment').replace('Failure displacement', 'Detachment').replace('failure point', 'detachment point'),
  };
  const peeled = detach.dispMm ?? maxDisp;

  // ---- steady-state window ---------------------------------------------------------------
  let from: number;
  let to: number;
  let note: string;
  if (s.plateau.mode === 'custom') {
    from = Math.min(s.plateau.fromMm, s.plateau.toMm);
    to = Math.max(s.plateau.fromMm, s.plateau.toMm);
    note = `Custom window ${from}–${to} mm.`;
  } else {
    from = s.plateau.startFrac * peeled;
    to = s.plateau.endFrac * peeled;
    note = `Automatic window: ${(s.plateau.startFrac * 100).toFixed(0)}–${(s.plateau.endFrac * 100).toFixed(0)}% of the peeled length (${peeled.toFixed(2)} mm${detach.dispMm === null ? ', end of recording because no detachment was found' : ''}), so the initiation and the final release are excluded.`;
  }
  const inWin: number[] = [];
  for (let i = 0; i < dispMm.length; i++) if (Number.isFinite(loadGf[i]) && dispMm[i] >= from && dispMm[i] <= to) inWin.push(loadGf[i] * GF_TO_N);
  if (inWin.length < 5) warnings.push(`Only ${inWin.length} point(s) in the steady-state window ${from.toFixed(2)}–${to.toFixed(2)} mm; the plateau force is not reliable.`);
  const d = describe(inWin);
  const plateau = inWin.length
    ? { meanGf: d.mean / GF_TO_N, meanN: d.mean, medianN: median(inWin), sdN: d.sd, cv: d.sd / Math.abs(d.mean), minN: Math.min(...inWin), maxN: Math.max(...inWin) }
    : nan;

  // ---- initiation: F_pre,max, the largest loading force for 0 ≤ travel < window start --------------
  // The window start is the one used for the steady-state mean (custom fromMm or the fraction-based start).
  let init: PeelResult['initiationPeak'] = null;
  for (let i = 0; i < dispMm.length; i++) {
    if (!Number.isFinite(loadGf[i]) || !(dispMm[i] >= 0 && dispMm[i] < from)) continue;
    const f = loadGf[i] * GF_TO_N;
    if (!init || f > init.forceN) init = { forceN: f, dispMm: dispMm[i] }; // ties keep the first travel
  }

  // ---- peel rate over the window (least-squares slope of δ vs t) -----------------------------
  let sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0;
  for (let i = 0; i < dispMm.length; i++) {
    if (!Number.isFinite(dispMm[i]) || !Number.isFinite(time[i]) || dispMm[i] < from || dispMm[i] > to) continue;
    sx += time[i]; sy += dispMm[i]; sxx += time[i] * time[i]; sxy += time[i] * dispMm[i]; n++;
  }
  const rate = n > 2 ? (n * sxy - sx * sy) / (n * sxx - sx * sx) : NaN;

  const factor = angleOk ? 1 - Math.cos(rad(meta.angleDeg)) : NaN;
  const strengthNmm = plateau.meanN / w;
  const toDetach = curve.work.toFailureMJ;
  // Work in the steady-state window: the same integration, limited to the window.
  const sel = s.integration.mode === 'window'
    ? analyzeLapShear(
        run,
        { lengthMm: meta.lengthMm, widthMm: meta.widthMm, thicknessMm: meta.thicknessMm, failureMode: meta.failureMode, manualFailureMm: meta.manualDetachMm },
        { ...curveSettings(s), integration: { mode: 'custom', fromMm: from, toMm: to } },
      ).work
    : curve.work;
  return {
    ...base,
    warnings,
    peak: { ...curve.peak, perWidthNm: (curve.peak.forceN / w) * 1000 },
    initiationPeak: init,
    initiation: {
      gPreJm2: init ? (init.forceN / w) * 1000 * factor : NaN, // N/mm × 1000 = N/m = J/m²
      ratio: init && plateau.meanN > 0 ? init.forceN / plateau.meanN : NaN,
    },
    detach,
    peeledLengthMm: peeled,
    window: { fromMm: from, toMm: to, source: s.plateau.mode, n: inWin.length, note },
    plateau,
    peelStrengthNmm: strengthNmm,
    peelStrengthNm: strengthNmm * 1000,
    toughnessJm2: strengthNmm * 1000 * factor,
    work: {
      fullMJ: curve.work.fullMJ,
      toDetachMJ: toDetach,
      selectedMJ: sel.selectedMJ,
      selectedFromMm: sel.selectedFromMm,
      selectedToMm: sel.selectedToMm,
      // W / (w × peeled length): mJ / mm² × 1000 = J/m²
      perPeeledAreaJm2: (((toDetach ?? curve.work.fullMJ) / (w * peeled)) * 1000),
    },
    peelRateMmS: rate,
  };
}

export function analyzePeelCycle(c: Cycle, meta: PeelRunMeta, s: PeelSettings): PeelResult {
  return analyzePeel({ time_s: c.time_s, z_mm: c.z_mm, force_gf: c.force_gf, amplitudeMm: c.amplitudeMm, preTareGf: c.preTareGf ?? null }, meta, s);
}

/** Results of a run, with the names shown in the app, in Excel and in Compare (keys are stored in projects and never change). */
export const PEEL_PROPERTIES: { key: string; label: string; unit: string; digits: number; get: (r: PeelResult) => number }[] = [
  { key: 'plateauN', label: 'Average peel force (steady state)', unit: 'N', digits: 4, get: (r) => r.plateau.meanN },
  { key: 'toughness', label: 'Peel energy G_peel', unit: 'J/m²', digits: 2, get: (r) => r.toughnessJm2 },
  { key: 'cv', label: 'Steady-state force variation (CV)', unit: '%', digits: 1, get: (r) => r.plateau.cv * 100 },
  { key: 'preSS', label: 'Pre-peak force F_pre,max', unit: 'N', digits: 4, get: (r) => r.initiationPeak?.forceN ?? NaN },
  { key: 'preTravel', label: 'Travel at F_pre,max', unit: 'mm', digits: 2, get: (r) => r.initiationPeak?.dispMm ?? NaN },
  { key: 'gPre', label: 'Peak energy G_pre', unit: 'J/m²', digits: 2, get: (r) => r.initiation.gPreJm2 },
  { key: 'preRatio', label: 'Peak/steady ratio F_pre,max/F̄_ss', unit: '–', digits: 3, get: (r) => r.initiation.ratio },
  { key: 'rate', label: 'Peel rate', unit: 'mm/s', digits: 3, get: (r) => r.peelRateMmS },
];

/** Definitions of the peel results, shown under the Results table and in the Excel settings sheet. */
/** Equations of the peel results with their sources (refs empty = defined by this analyzer or not adhesion-specific). */
export const PEEL_EQUATIONS: { title: string; tex?: string; text: string; refs: string[]; note: string }[] = [
  {
    title: 'Average peel force F̄ (steady state)',
    tex: String.raw`\bar{F}_{ss} = \frac{1}{n}\sum_{i \in \text{window}} F_i`,
    text: 'Mean force inside the selected steady-state window, in N. Default window 20–80% of the peeled length; a custom displacement window can be entered and is preferred when the steady region is known.',
    refs: ['astmD6862', 'bartlett2023'],
    note: 'average peel force over the steady part of the peel, leaving out initiation and release (ASTM D6862; Bartlett et al. 2023). The 20–80% default window is defined by this analyzer.',
  },
  {
    title: 'Peel energy G_peel',
    tex: String.raw`G_{\text{peel}} = \frac{\bar{F}_{ss}}{w}\left(1 - \cos\theta\right),\qquad \theta = 90^{\circ}:\; G_{\text{peel}} = \frac{\bar{F}_{ss}}{w}`,
    text: 'w = gel width, θ = peel angle; in J/m² (N/m). Reported as measured peel energy, not automatically as intrinsic interfacial toughness.',
    refs: ['kendall1975', 'creton2016', 'bartlett2023'],
    note: 'energy balance of a steadily peeled strip with the elastic (stretching) term neglected (Kendall 1975; Creton & Ciccotti 2016; Bartlett et al. 2023).',
  },
  {
    title: 'Steady-state CV',
    tex: String.raw`\mathrm{CV} = \frac{s_F}{\bar{F}_{ss}}\times 100\%`,
    text: 's_F = sample SD of the force in the window. It describes force variation but does not by itself prove stick–slip.',
    refs: [],
    note: 'standard coefficient of variation; not adhesion-specific.',
  },
  {
    title: 'Post-detachment tare check and correction',
    tex: String.raw`F_{\text{res}} = \frac{1}{n}\sum_{i \in [\delta_{\text{det}} + \Delta,\ \delta_{\text{end}}]} F_i,\qquad G_{\text{corrected}} = G_{\text{raw}} - \frac{F_{\text{res}}\,(\text{gf}\rightarrow\text{N})}{w}\,(1-\cos\theta)`,
    text: 'The clamp is tightened before the test and presses on the single-axis load cell; Zero load tares this force out of the reading, but it is still there. Once peeling starts it is replaced by the strip tension, and after detachment it is released, so the reading settles at about minus the tared value instead of 0. Detachment is the automatic detachment point (end of the final drop; if a constant offset hides it, the start of the final settled stretch), never before the gel length (the bonded strip length, default 50 mm) has been peeled; the corrected trace keeps this detachment. F_res = mean tensile force in the window from detachment + Δ (default 1.5 mm) to the end of travel; if a small secondary peak (loose strip or last fibril) lies within 2 mm after detachment, the window starts at the first point after it within the tolerance of the later level. Tier: full tail (window ≥ 2 mm and drift ≤ 2 gf between its halves), short tail (1–2 mm), very short tail (0.5–1 mm with at least 5 points), drifting (long enough, drift > 2 gf) or not checked (< 0.5 mm, fewer than 5 points, or no data after detachment). |F_res| ≤ 2 gf is within tolerance and never subtracted. Only full tails outside the tolerance, with |F_res| ≤ 50 % of the plateau force and no pre-tare mismatch, can be corrected in one step (Correct all flagged); short, very short, drifting, large and mismatching offsets need Apply correction run by run (for a very short tail, check the peel curve first). When a stationary block (e.g. a Wait) precedes Zero load, the expected offset is minus its mean Fz (tensile sign); within 2 gf of F_res is a pre-tare match, otherwise a mismatch. Optionally (off by default) a run without a usable tail can be corrected with that expected offset. The correction subtracts the offset from the whole tensile-force trace before every calculation, so at 90° G_peel falls by F_res × 0.00980665 / w; G as measured and corrected, the tier, the offset source and whether the user confirmed it are listed in every table and export.',
    refs: [],
    note: 'instrument check defined by this analyzer (no literature source); 1 gf = 0.00980665 N.',
  },
  {
    title: 'Initiation: pre-peak force, its travel, peak energy and peak/steady ratio',
    tex: String.raw`F_{\text{pre,max}} = \max_{0 \le \delta < \delta_{\text{start}}} F(\delta),\quad \delta_{\text{pre}} = \arg\max_{0 \le \delta < \delta_{\text{start}}} F(\delta),\quad G_{\text{pre}} = \frac{F_{\text{pre,max}}}{w}\,(1-\cos\theta),\quad R = \frac{F_{\text{pre,max}}}{\bar{F}_{ss}}`,
    text: 'F = loading (tensile) force in N, δ = travel in mm, δ_start = start of the steady-state window used for F̄_ss (the custom start, or the fraction of the peeled length). δ_pre = travel at F_pre,max (the first point where it is reached, when several recorded points share the maximum because of the force resolution). G_pre in J/m² with the run’s own width w (m) and peel angle θ; at 90° it equals F_pre,max / w. R (dimensionless) compares the force before the window with the steady-state mean; R ≈ 1 means no overshoot. G_pre is an apparent initiation energy, not a steady-state fracture energy. F_pre,max is not automatically interpreted as the true crack-initiation force.',
    refs: ['kendall1975'],
    note: 'the energy form F/w × (1 − cos θ) is the peel energy of Kendall (1975), applied here to the pre-window maximum as an apparent quantity; the pre-window search, R and the use of the window start are defined by this analyzer.',
  },
  {
    title: 'Detachment and peeled length',
    tex: String.raw`F < f\,F_{\max}\ \text{for}\ N\ \text{consecutive points}\;\Rightarrow\;\text{detachment}`,
    text: 'Detachment = first point after the peak where the force stays below f = 5% of the peak for N = 20 points (both adjustable; a typed value overrides it). Peeled length = displacement at detachment (end of data if none); it sets the automatic window.',
    refs: [],
    note: 'defined by this analyzer.',
  },
  {
    title: 'Custom area under the curve (additional tool)',
    tex: String.raw`W_{\text{selected}} = \int_{\delta_1}^{\delta_2} F\,\mathrm{d}\delta`,
    text: 'Boundaries δ₁, δ₂ set on the Graph tab (draggable or typed); trapezoidal rule with the force interpolated at the exact boundaries; raw work in mJ only. It is not the peel energy G_peel and does not change any automatic result.',
    refs: [],
    note: 'numerical integration (trapezoidal rule), defined by this analyzer; the limits are chosen by you.',
  },
  {
    title: 'Peel rate',
    tex: String.raw`v_{\text{peel}} = \frac{\mathrm{d}\delta}{\mathrm{d}t}\ \text{(least-squares slope in the window)}`,
    text: 'Least-squares slope of displacement versus time inside the steady-state window (mm/s).',
    refs: [],
    note: 'defined by this analyzer.',
  },
];

/** Plain-text definitions with sources (Excel settings sheet), from PEEL_EQUATIONS. */
export const PEEL_DEFINITIONS: [term: string, definition: string, source: string][] = PEEL_EQUATIONS.map((e) => [
  e.title,
  e.text,
  e.refs.length ? `${e.note} ${sourceText(e.refs)}` : e.note.charAt(0).toUpperCase() + e.note.slice(1),
]);