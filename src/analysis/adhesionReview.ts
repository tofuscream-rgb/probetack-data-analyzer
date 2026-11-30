import type { PeelRun } from '../state/peel';
import type { LapShearRun } from '../state/lapShear';
import type { RunCondition } from './runCompare';
import { gChangePct, tareCount, tareLabelText, type TareCount } from './tareLabels';

export interface AnalysisRow {
  id: string;
  fileId: string;
  path: string;
  name: string;
  number: number;
  cond: RunCondition;
  gel: string | null;
  primary: number;
  peakN: number;
  normalized: number;
  workMJ: number;
  incomplete: boolean;
  note: string;
  /** 90° Peel: CV of the force in the steady-state window, in % (stick–slip screening). */
  cvPct?: number;
  /** 90° Peel initiation: F_pre,max (N), its travel (mm), G_pre (J/m²) and F_pre,max / F̄_ss (–). */
  preForceN?: number;
  preTravelMm?: number;
  gPreJm2?: number;
  preRatio?: number;
  /** 90° Peel tare check (uncorrected trace) and whether this run is tare corrected. */
  tareResidualGf?: number;
  tareResidualJm2?: number;
  tareResidualPct?: number;
  tareCorrected?: boolean;
  /** G_peel of the uncorrected trace, the change by the correction (%; NaN = not checked), the run's labels and its group count. */
  tareGMeasuredJm2?: number;
  tareChangePct?: number;
  tareLabel?: string;
  tareCount?: TareCount | null;
}

export const groupKey = ({ cond: c, gel }: AnalysisRow) => JSON.stringify([
  c.substrate.trim().toLowerCase(), c.chargeRatio, c.concentration, c.hold, gel?.trim().toLowerCase() || null,
]);

export function conditionTitle({ cond: c, gel }: AnalysisRow) {
  return [
    c.substrate === '—' ? 'Substrate unknown' : c.substrate.trim(),
    c.chargeRatio === '—' ? 'Charge ratio unknown' : `CR ${c.chargeRatio}`,
    c.concentration === '—' ? 'Concentration unknown' : `${c.concentration} M${c.concentrationDefault ? ' (assumed)' : ''}`,
    gel?.trim() || null,
    c.hold === '—' ? null : `${c.hold} s dwell`,
  ].filter(Boolean).join(' · ');
}

/**
 * Condition groups of Lap Shear and 90° Peel runs. These tests usually have only one or two
 * runs per file and few repeats, too few for a modified Z-score, so runs are not scored:
 * every valid run is included unless the user leaves it out (In average).
 */
export function reviewGroups(rows: AnalysisRow[]) {
  const grouped = new Map<string, AnalysisRow[]>();
  for (const row of rows) {
    const key = groupKey(row);
    const list = grouped.get(key) ?? [];
    list.push(row);
    grouped.set(key, list);
  }
  return [...grouped].sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([key, list]) => ({
    key, title: conditionTitle(list[0]),
    runs: list.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }) || a.number - b.number)
      .map((row) => ({ row, automatic: Number.isFinite(row.primary) })),
  }));
}

export function includedRuns(rows: AnalysisRow[], inclusion: Record<string, boolean>): Set<string> {
  return new Set(rows.filter((row) => Number.isFinite(row.primary) && (inclusion[row.id] ?? true)).map((row) => row.id));
}

export function lapShearAnalysisRow(r: LapShearRun, gel: string | null): AnalysisRow {
  return {
    id: r.id, fileId: r.file.fileId, path: r.file.path, name: r.file.name, number: r.cycle.cycleNumber,
    cond: r.cond, // no dwell for lap shear and 90° peel: a Wait before the run is a pause, not a dwell
    gel,
    primary: r.result.peak?.forceN ?? NaN,
    peakN: r.result.peak?.forceN ?? NaN,
    normalized: r.result.strengthKPa,
    workMJ: r.result.work.toFailureMJ ?? r.result.work.fullMJ,
    incomplete: r.result.ok && r.result.work.toFailureMJ === null,
    note: [r.result.error, ...r.result.warnings].filter(Boolean).join(' · '),
  };
}

export function peelAnalysisRow(r: PeelRun, gel: string | null): AnalysisRow {
  return {
    id: r.id, fileId: r.file.fileId, path: r.file.path, name: r.file.name, number: r.cycle.cycleNumber,
    cond: r.cond, // no dwell for lap shear and 90° peel: a Wait before the run is a pause, not a dwell
    gel,
    primary: r.result.plateau.meanN,
    peakN: r.result.peak?.forceN ?? NaN,
    normalized: r.result.toughnessJm2,
    workMJ: r.result.work.toDetachMJ ?? r.result.work.fullMJ,
    cvPct: r.result.plateau.cv * 100,
    preForceN: r.result.initiationPeak?.forceN ?? NaN,
    preTravelMm: r.result.initiationPeak?.dispMm ?? NaN,
    gPreJm2: r.result.initiation.gPreJm2,
    preRatio: r.result.initiation.ratio,
    tareResidualGf: r.result.tare?.offsetGf ?? NaN,
    tareResidualJm2: r.result.tare?.residualJm2 ?? NaN,
    tareResidualPct: r.result.tare?.residualPctPlateau ?? NaN,
    tareCorrected: r.result.tare?.applied === true,
    tareGMeasuredJm2: r.result.tare?.gMeasuredJm2 ?? r.result.toughnessJm2,
    tareChangePct: gChangePct(r.result.tare, r.result.toughnessJm2),
    tareLabel: tareLabelText(r.result.tare),
    tareCount: tareCount(r.result.tare),
    incomplete: r.result.ok && r.result.work.toDetachMJ === null,
    note: [r.result.error, ...r.result.warnings, r.result.tare?.valid && !r.result.tare.applied ? `Tare offset not corrected: ${r.result.tare.offsetGf.toFixed(2)} gf (${tareLabelText(r.result.tare)})` : ''].filter(Boolean).join(' · '),
  };
}
