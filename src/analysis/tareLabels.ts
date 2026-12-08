/**
 * Labels of the 90° peel tare check, shared by the run list, tables, CSV and Excel export, so a run
 * reads the same everywhere.
 */
import type { TareResult } from './peel';
import type { LapShearResult } from './lapShear';

export type TareTone = 'neutral' | 'ok' | 'amber' | 'blue';
export interface TareLabel { text: string; tone: TareTone; title?: string }

/** "Offset: full tail" etc., then "within tolerance", "drifting", "large offset - review", "pre-tare match/mismatch", "corrected". */
export function tareLabels(t: TareResult | null): TareLabel[] {
  if (!t) return [];
  const out: TareLabel[] = [];
  const len = Number.isFinite(t.windowLengthMm) && t.windowLengthMm > 0 ? `${t.windowLengthMm.toFixed(1)} mm after detachment` : 'no usable data after detachment';
  if (t.offsetSource === 'pre-tare') out.push({ text: 'Offset: pre-tare', tone: 'amber', title: 'No usable tail; the force tared out before Zero load is used as the offset' });
  else if (t.tier === 'full' || t.tier === 'drifting') out.push({ text: 'Offset: full tail', tone: 'neutral', title: len });
  else if (t.tier === 'short') out.push({ text: 'Offset: short tail', tone: 'amber', title: len });
  else if (t.tier === 'very_short') out.push({ text: 'Offset: very short tail', tone: 'amber', title: `${len}; check the peel curve before correcting` });
  else out.push({ text: 'Offset: not checked', tone: 'neutral', title: t.reason });
  if (t.withinTolerance) out.push({ text: 'within tolerance', tone: 'ok', title: `|offset| ≤ threshold: ${t.offsetGf.toFixed(2)} gf, not subtracted` });
  if (t.tier === 'drifting') out.push({ text: 'drifting', tone: 'amber', title: `Drift ${t.driftGf.toFixed(2)} gf between the two halves of the window` });
  if (t.largeOffset && !t.withinTolerance) out.push({ text: 'large offset - review', tone: 'amber', title: `Offset ${t.offsetGf.toFixed(2)} gf${Number.isFinite(t.residualPctPlateau) ? ` = ${Math.abs(t.residualPctPlateau).toFixed(0)} % of the plateau` : ''}; a strip that never detached looks like this too` });
  if (t.preTareCheck === 'match') out.push({ text: 'pre-tare match', tone: 'ok', title: `Expected ${t.expectedGf?.toFixed(2)} gf from the force tared out before Zero load` });
  if (t.preTareCheck === 'mismatch') out.push({ text: 'pre-tare mismatch', tone: 'amber', title: `Expected ${t.expectedGf?.toFixed(2)} gf from the force tared out before Zero load; blocks the automatic correction` });
  if (t.applied) out.push({ text: 'corrected', tone: 'blue', title: `${t.offsetGf.toFixed(2)} gf subtracted from the whole trace${t.confirmedByUser ? ' (confirmed run by run)' : ''}` });
  return out;
}

/** The labels as one line of text (tables, CSV, Excel). */
export const tareLabelText = (t: TareResult | null): string => (t ? tareLabels(t).map((l) => l.text).join(', ') : 'check off');

/** One run's place in the group counts. */
export type TareCount = 'corrected' | 'within' | 'not_checked' | 'not_corrected';
export function tareCount(t: TareResult | null | undefined): TareCount | null {
  if (!t) return null;
  if (t.applied) return 'corrected';
  if (t.withinTolerance) return 'within';
  if (!t.valid) return 'not_checked';
  return 'not_corrected';
}

/** Change of G_peel by the correction (%); 0 for checked, uncorrected runs; NaN when the run was not checked. */
export function gChangePct(t: TareResult | null | undefined, gUsedJm2: number): number {
  if (!t || tareCount(t) === 'not_checked') return NaN;
  if (!t.applied) return 0;
  return ((gUsedJm2 - t.gMeasuredJm2) / t.gMeasuredJm2) * 100;
}

/**
 * Per group: "2 corrected · 1 within tolerance · 1 not checked"; a group whose runs were all not
 * checked says so instead of showing a 0 % change.
 */
export function tareGroupNote(list: (TareResult | null | undefined)[]): string {
  return tareGroupText(list.map(tareCount));
}

/** The group note from the runs' counts (see tareGroupNote). */
export function tareGroupText(list: (TareCount | null)[]): string {
  const counts = list.filter((c): c is TareCount => c !== null);
  if (!counts.length) return 'tare check off';
  const n = (k: TareCount) => counts.filter((c) => c === k).length;
  if (n('not_checked') === counts.length) return `all runs not checked (no usable data after detachment; G as measured)`;
  return [
    `${n('corrected')} corrected`,
    `${n('within')} within tolerance`,
    `${n('not_checked')} not checked`,
    n('not_corrected') ? `${n('not_corrected')} offset not corrected` : null,
  ].filter(Boolean).join(' · ');
}

/**
 * Offset window (shaded) and offset level (dashed) of a run's tare check on its plot. A pre-tare offset
 * has no window: its level is drawn from detachment (or the end of the curve) to the end of travel.
 */
export function tareOverlay(t: TareResult, curve: LapShearResult): { fromMm: number; toMm: number; levelGf: number } | null {
  if (!Number.isFinite(t.offsetGf)) return null;
  if (t.nWindow > 0) return { fromMm: t.windowFromMm, toMm: t.windowToMm, levelGf: t.offsetGf };
  const d = curve.series.dispMm;
  let end = NaN;
  for (let i = d.length - 1; i >= 0; i--) if (Number.isFinite(d[i])) { end = d[i]; break; }
  return { fromMm: t.detachMm ?? end, toMm: end, levelGf: t.offsetGf };
}
