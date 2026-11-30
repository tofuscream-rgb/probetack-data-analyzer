import type { TareResult } from '../../analysis/peel';
import { tareLabels } from '../../analysis/tareLabels';
import { fmt } from '../common';
import type { PeelRun } from '../../state/peel';

/** The run's tare labels as small badges ("Offset: full tail", "within tolerance", "large offset - review", …). */
export function TareBadge({ t }: { t: TareResult | null; applied?: boolean }) {
  if (!t) return null;
  return <>{tareLabels(t).map((l) => <span key={l.text} className={`tare-badge tone-${l.tone}`} title={l.title}>{l.text}</span>)}</>;
}

/**
 * Tare-check section of a peel run's details: the offset, window and checks, and the correction.
 * Runs that pass every check have a plain toggle; short, drifting, large or mismatching offsets and
 * pre-tare offsets are amber and need "Apply correction" for this run.
 */
export function TarePanel({ run, onToggle }: { run: PeelRun; onToggle: (on: boolean) => void }) {
  const t = run.result.tare;
  if (!t) return <><h4>Tare check</h4><p className="note">The tare check is switched off (Settings).</p></>;
  const applied = t.applied;
  const review = t.needsConfirmation && !t.withinTolerance;
  return (
    <section className={`tare-panel ${review ? 'review' : ''}`}>
      <h4>Tare offset after detachment</h4>
      <p className="tare-labels"><TareBadge t={t} /></p>
      <p className={`note ${review ? 'warn' : ''}`}>
        {t.withinTolerance ? `The force returned to within ${fmt(Math.abs(t.offsetGf), 2)} gf of zero: within tolerance, nothing is subtracted.`
          : t.valid ? (review ? t.reason : `Possible tare offset: the force did not return to zero after detachment (${fmt(t.offsetGf, 2)} gf).`)
          : `${t.reason} G_peel is reported as measured.`}
      </p>
      {t.valid && (t.autoEligible
        ? <label className="check-row"><input type="checkbox" checked={applied} onChange={(e) => onToggle(e.target.checked)} /> Correct for tare offset ({fmt(t.offsetGf, 2)} gf)</label>
        : (
          <div className="tare-confirm">
            {applied
              ? <><span>Correction applied ({fmt(t.offsetGf, 2)} gf, confirmed for this run).</span> <button className="small" onClick={() => onToggle(false)}>Undo</button></>
              : <><span>Not corrected automatically. Check the curve, then:</span> <button className="small primary" onClick={() => onToggle(true)}>Apply correction ({fmt(t.offsetGf, 2)} gf)</button></>}
          </div>
        ))}
      <dl className="meta-grid">
        <dt>Offset</dt><dd>{fmt(t.offsetGf, 2)} gf{t.offsetSource === 'pre-tare' ? ' (from the force tared out before Zero load)' : ''}{Number.isFinite(t.residualJm2) ? ` (${fmt(t.residualJm2, 2)} J/m², ${fmt(t.residualPctPlateau, 1)} % of the plateau)` : ''}</dd>
        <dt>Window</dt><dd>{t.nWindow > 0 ? `${fmt(t.windowFromMm, 2)}–${fmt(t.windowToMm, 2)} mm, ${fmt(t.windowLengthMm, 2)} mm long (${t.nWindow} points)` : '—'}</dd>
        <dt>Drift</dt><dd>{fmt(t.driftGf, 2)} gf <small>(second half − first half of the window)</small></dd>
        <dt>Detachment</dt><dd>{t.detachMm === null ? 'not found' : `${fmt(t.detachMm, 2)} mm ${t.detachFrom === 'settled' ? '(where the force settles; no detachment detected)' : '(detected)'}`}</dd>
        {t.secondaryPeak && <><dt>Secondary peak</dt><dd>{fmt(t.secondaryPeak.forceGf, 2)} gf at {fmt(t.secondaryPeak.dispMm, 2)} mm; the window starts after it has decayed</dd></>}
        {t.preTareGf !== null && <>
          <dt>Before Zero load</dt>
          <dd>
            Fz = {fmt(t.preTareGf, 2)} gf tared out; expected offset {fmt(t.expectedGf, 2)} gf
            {t.preTareCheck && <> — <strong>{t.preTareCheck === 'match' ? 'pre-tare match' : 'pre-tare mismatch'}</strong></>}
          </dd>
        </>}
        <dt>G<sub>peel</sub></dt><dd>{fmt(t.gMeasuredJm2, 2)} J/m² as measured{applied ? `; ${fmt(run.result.toughnessJm2, 2)} J/m² corrected (${fmt(((run.result.toughnessJm2 - t.gMeasuredJm2) / t.gMeasuredJm2) * 100, 1)} %)` : ''}</dd>
      </dl>
    </section>
  );
}

/** Banner above the Peel tabs when runs did not return to zero after detachment. */
export function TareBanner({ runs, onCorrectAll, onUndoAll, onReview }: { runs: PeelRun[]; onCorrectAll: () => void; onUndoAll: () => void; onReview: () => void }) {
  const offset = runs.filter((r) => r.result.tare?.valid);
  const auto = offset.filter((r) => r.result.tare!.autoEligible && !r.result.tare!.applied);
  const review = offset.filter((r) => r.result.tare!.needsConfirmation && !r.result.tare!.applied);
  const corrected = runs.filter((r) => r.result.tare?.applied);
  if (!offset.length && !corrected.length) return null;
  return (
    <div className="tare-banner" role="status">
      <span>
        {offset.length > 0 && <><strong>{offset.length} run{offset.length === 1 ? '' : 's'} did not return to zero after detachment (possible tare offset).</strong> </>}
        {auto.length > 0 && <>{auto.length} can be corrected automatically (full tail, all checks passed). </>}
        {review.length > 0 && <span className="warn">{review.length} need{review.length === 1 ? 's' : ''} review run by run (short tail, drifting, large offset, pre-tare mismatch or pre-tare offset). </span>}
        {corrected.length > 0 && <>{corrected.length} run{corrected.length === 1 ? ' is' : 's are'} tare corrected.</>}
      </span>
      <button className="small" disabled={!auto.length} onClick={onCorrectAll} title="Only runs with a full tail that pass every check">Correct all flagged</button>
      <button className="small" disabled={!corrected.length} onClick={onUndoAll}>Undo all corrections</button>
      <button className="small" disabled={!offset.length} onClick={onReview}>Review</button>
    </div>
  );
}
