import { usePeel } from '../../state/peel';
import { defaultPeel } from '../../state/defaults';
import type { PeelSettings as Settings } from '../../types';
import { Section } from '../common';
import { NumberField } from '../lapShear/NumberField';

export function PeelSettings() {
  const { ps, setSettings, set } = usePeel();
  const s = ps.settings;
  const sub = <K extends keyof Settings>(k: K, patch: Partial<Settings[K]>) => setSettings({ [k]: { ...(s[k] as object), ...patch } } as Partial<Settings>);
  return (
    <div className="settings-panel">
      <div className="settings-grid">
        <Section title="Steady-state window">
          <label className="field">
            <span>Window</span>
            <select value={s.plateau.mode} onChange={(e) => sub('plateau', { mode: e.target.value as 'auto' | 'custom' })}>
              <option value="auto">Fraction of each run's peeled length</option>
              <option value="custom">Custom displacement range</option>
            </select>
          </label>
          {s.plateau.mode === 'auto' ? (
            <div className="pair">
              <NumberField label="From (% of peeled length)" value={+(s.plateau.startFrac * 100).toFixed(4)} min={0} onCommit={(v) => v !== null && sub('plateau', { startFrac: Math.min(v, 100) / 100 })} />
              <NumberField label="To (% of peeled length)" value={+(s.plateau.endFrac * 100).toFixed(4)} min={0} onCommit={(v) => v !== null && sub('plateau', { endFrac: Math.min(v, 100) / 100 })} />
            </div>
          ) : (
            <div className="pair">
              <NumberField label="From (mm)" value={s.plateau.fromMm} min={0} onCommit={(v) => v !== null && sub('plateau', { fromMm: v })} />
              <NumberField label="To (mm)" value={s.plateau.toMm} min={0} onCommit={(v) => v !== null && sub('plateau', { toMm: v })} />
            </div>
          )}
          <p className="note">
            The average peel force is taken where peeling is steady, leaving out the initiation peak and the final release. Standards use a fixed length
            (ASTM D6862: disregard the first 25 mm and average at least 76 mm); for short gel strips a fraction of the peeled length (default 20–80%) keeps the
            same idea. State the window when you report results.
          </p>
        </Section>
        <Section title="Detachment (end of peeling)">
          <label className="check-row"><input type="checkbox" checked={s.detach.auto} onChange={(e) => sub('detach', { auto: e.target.checked })} /> Detect detachment automatically</label>
          <div className="pair">
            <NumberField label="Below this % of the peak" value={+(s.detach.fraction * 100).toFixed(4)} positive onCommit={(v) => v !== null && sub('detach', { fraction: v / 100 })} />
            <NumberField label="for this many consecutive points" value={s.detach.consecutive} positive onCommit={(v) => v !== null && sub('detach', { consecutive: Math.round(v) })} />
          </div>
          <p className="note">Sets the peeled length (for the automatic window and the work per peeled area). If no detachment is found, the end of the recording is used and the run says so.</p>
        </Section>
        <Section title="Data gaps">
          <NumberField label="Treat a time step longer than … × the median as a gap" value={s.gapFactor} positive onCommit={(v) => v !== null && setSettings({ gapFactor: v })} />
          <p className="note">Work-based peel outputs remain internal diagnostics rather than primary reported metrics.</p>
        </Section>
        <Section title="Force">
          <label className="check-row"><input type="checkbox" checked={s.baseline.enabled} onChange={(e) => sub('baseline', { enabled: e.target.checked })} /> Apply zero-force baseline correction</label>
          <div className="pair">
            <NumberField label="Points at the start" value={s.baseline.points} positive onCommit={(v) => v !== null && sub('baseline', { points: Math.round(v) })} />
            <NumberField label="Max. force spread allowed (gf)" value={s.baseline.maxSpreadGf} positive onCommit={(v) => v !== null && sub('baseline', { maxSpreadGf: v })} />
          </div>
          <label className="field">
            <span>Loading direction</span>
            <select value={s.direction} onChange={(e) => setSettings({ direction: e.target.value as Settings['direction'] })}>
              <option value="auto">Detect from the data (recommended)</option>
              <option value="negative">Negative recorded force is loading</option>
              <option value="positive">Positive recorded force is loading</option>
            </select>
          </label>
          <p className="note">Peel force is shown as a positive magnitude; the original signed values are kept and exported. 1 gf = 0.00980665 N.</p>
        </Section>
        <Section title="Tare check after detachment">
          <label className="check-row">
            <input type="checkbox" checked={s.tareCheck.enabled} onChange={(e) => sub('tareCheck', { enabled: e.target.checked })} /> Check that the force returns to zero after detachment
          </label>
          <div className="pair">
            <NumberField label="Tolerance: correct only if |offset| above (gf)" value={s.tareCheck.thresholdGf} min={0} onCommit={(v) => v !== null && sub('tareCheck', { thresholdGf: v })} />
            <NumberField label="Window starts after detachment (mm)" value={s.tareCheck.windowOffsetMm} min={0} onCommit={(v) => v !== null && sub('tareCheck', { windowOffsetMm: v })} />
            <NumberField label="Full tail: window at least (mm)" value={s.tareCheck.minWindowMm} min={0} onCommit={(v) => v !== null && sub('tareCheck', { minWindowMm: v })} />
            <NumberField label="Short tail: window at least (mm)" value={s.tareCheck.shortWindowMm} min={0} onCommit={(v) => v !== null && sub('tareCheck', { shortWindowMm: v })} />
            <NumberField label="Largest drift in the window (gf)" value={s.tareCheck.maxDriftGf} min={0} onCommit={(v) => v !== null && sub('tareCheck', { maxDriftGf: v })} />
            <NumberField label="Look for a secondary peak within (mm after detachment)" value={s.tareCheck.secondaryPeakSearchMm} min={0} onCommit={(v) => v !== null && sub('tareCheck', { secondaryPeakSearchMm: v })} />
            <NumberField label="Large offset: above this fraction of the plateau" value={s.tareCheck.largeOffsetFraction} min={0} onCommit={(v) => v !== null && sub('tareCheck', { largeOffsetFraction: v })} />
          </div>
          <label className="check-row">
            <input type="checkbox" checked={s.tareCheck.allowPreTareOffset} onChange={(e) => sub('tareCheck', { allowPreTareOffset: e.target.checked })} /> Allow the pre-tare offset for runs without a usable tail (off until validated; each run still needs <em>Apply correction</em>)
          </label>
          <p className="note">
            The clamp is tightened before the test and presses on the single-axis load cell. <em>Zero load</em> tares this force out of the reading,
            but the load is still physically there: once peeling starts it is replaced by the strip tension, and after the strip detaches it is
            released, so the reading settles at about minus the tared value instead of 0 (for example, a Wait block read +22.9 gf before Zero load and
            the force settled at +22.4 gf tensile after detachment). If this offset is constant during the peel, the whole curve is shifted and G<sub>peel</sub> is
            over- or underestimated by the same amount.
          </p>
          <p className="note">
            <strong>Window:</strong> from detachment + the start offset to the end of travel; if a small secondary peak (loose strip or a last fibril) follows
            within the search distance, from where it has decayed. <strong>Tiers:</strong> <em>full tail</em> (window ≥ full-tail length, drift within limits) can be
            corrected with <em>Correct all flagged</em>; <em>short tail</em> (≥ short-tail length), <em>very short tail</em> (0.5 mm to the short-tail length, at
            least 5 points; check the peel curve first) and <em>drifting</em> need <em>Apply correction</em> run by run; <em>not checked</em> (under 0.5 mm, fewer
            than 5 points, or no data after detachment) keeps G as measured. Offsets within the tolerance are never subtracted. An offset above the
            large-offset fraction of the plateau (a strip that never detached looks the same) and a disagreement with the force tared out before Zero load
            (<em>pre-tare mismatch</em>) also need review.
          </p>
        </Section>
        <Section title="Default gel dimensions">
          <div className="pair">
            <NumberField label="Gel length (mm)" value={s.defaults.lengthMm} positive onCommit={(v) => v !== null && sub('defaults', { lengthMm: v })} />
            <NumberField label="Gel width (mm)" value={s.defaults.widthMm} positive onCommit={(v) => v !== null && sub('defaults', { widthMm: v })} />
            <NumberField label="Gel thickness (mm)" value={s.defaults.thicknessMm} positive onCommit={(v) => v !== null && sub('defaults', { thicknessMm: v })} />
            <NumberField label="Peel angle (°)" value={s.defaults.angleDeg} positive onCommit={(v) => v !== null && sub('defaults', { angleDeg: v })} />
          </div>
          <p className="note">Default 50 × 20 mm (length × width). Every run follows these values unless you set its own dimensions (sidebar step 4, or the width in Peel metrics); changing them here updates all those runs.</p>
        </Section>
      </div>
      <button className="link" onClick={() => set({ settings: defaultPeel().settings })}>Reset 90° peel settings to defaults</button>
    </div>
  );
}
