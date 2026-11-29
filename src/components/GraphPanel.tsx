import { useMemo, useRef } from 'react';
import type { Data, Layout, PlotlyHTMLElement } from 'plotly.js';
import { useApp, useGraphActions, download } from '../state/AppContext';
import { useExperiment } from '../state/experiment';
import { PlotlyChart, loadPlotly } from '../plotting/PlotlyChart';
import { axisLabel, axisOptions, axisValues, needsProbe, type AxisOption } from '../plotting/axes';
import { ProbeFields } from './ProbeFields';
import { lttbIndices } from '../plotting/downsample';
import { EXPORT_SIZE, LINE, figAxis, figLayout } from '../plotting/figureStyle';
import { CURVE_COLORS } from '../plotting/colors';
import { STATUS_LABEL, isIncluded, type CycleResult } from '../analysis/engine';
import { QC_LABEL } from '../analysis/pointOutliers';
import { buildPlotWorkbook } from '../export/plotWorkbook';
import type { GraphConfig } from '../types';
import { useOpenRun } from './common';
import { MAX_END_LABELS, endLabelAnnotations, type LabelSeries } from './RunGraphControls';

const DISPLAY_LIMIT = 4000;
const EXCLUDED_COLOR = '#9AA6B5';

/** The graph as currently shown: runs of the chosen file(s), with its axes and options. */
export function useCurrentGraph(): GraphConfig {
  const { active } = useGraphActions();
  const ex = useExperiment();
  const names = ex.graphFiles.map((e) => e.file.name);
  return {
    ...active,
    title: ex.main ? `${ex.title} – ${names.length > 3 ? `${names.slice(0, 3).join(', ')} +${names.length - 3}` : names.join(', ')}` : active.title,
    cycleIds: ex.graphRuns.map((r) => r.cycle.cycleId),
  };
}

export function useTackPlot() {
  const { project } = useApp();
  const ex = useExperiment();
  const graph = useCurrentGraph();
  const s = project.settings;
  const pos = s.forceSign === 'positive';
  const multi = ex.graphFiles.length > 1;
  const probeAxes = needsProbe(graph.x) || needsProbe(graph.y);
  const probeMissing = (graph.x === 'strain' || graph.y === 'strain' ? !(s.probe.thicknessMm > 0) : false) || ([graph.x, graph.y].some((a) => a.startsWith('stress_')) ? !(s.probe.diameterMm > 0) : false);

  const extraCols = useMemo(() => [...new Set(ex.graphRuns.flatMap((r) => Object.keys(r.cycle.extra)))], [ex.graphRuns]);
  const options = axisOptions(s, extraCols);
  const curves = ex.graphRuns;
  const nExcluded = curves.filter((r) => !isIncluded(r)).length;
  const isDrawn = (r: CycleResult) => !graph.hidden.includes(r.cycle.cycleId) && (isIncluded(r) || graph.showExcluded);
  // A colour per run, also when several files are drawn (the legend and labels name the file).
  const colorOf = (r: CycleResult) => CURVE_COLORS[Math.max(0, curves.indexOf(r)) % CURVE_COLORS.length];
  const nameOf = (r: CycleResult) => `${r.file.name} – Run ${r.cycle.cycleNumber}`;

  const drawnIds = curves.filter(isDrawn).map((r) => r.cycle.cycleId);
  const highlight = graph.highlight && drawnIds.includes(graph.highlight) ? graph.highlight : null;
  const labels = graph.labels ?? 'legend';

  const { data, layout } = useMemo(() => {
    const traces: Data[] = [];
    const labelSeries: LabelSeries[] = [];
    for (const r of curves) {
      if (!isDrawn(r)) continue;
      const excluded = !isIncluded(r);
      const color = excluded ? EXCLUDED_COLOR : colorOf(r);
      const xs = axisValues(r, graph.x, s);
      const ys = axisValues(r, graph.y, s);
      if (!xs || !ys) continue;
      const name = nameOf(r) + (excluded ? ' (outlier, left out)' : '');
      const idx = xs.length > DISPLAY_LIMIT ? lttbIndices(xs, ys, DISPLAY_LIMIT) : Array.from(xs, (_, i) => i);
      const meta = r.cycle.cycleId;
      const dim = highlight !== null && highlight !== meta;
      const width = highlight === meta ? LINE.bold : dim || excluded ? LINE.faded : LINE.normal;
      if (!excluded) labelSeries.push({ id: meta, name: nameOf(r), color, x: idx.map((i) => xs[i]), y: idx.map((i) => (r.include[i] ? ys[i] : NaN)) });
      traces.push({
        type: 'scatter',
        mode: 'lines',
        x: idx.map((i) => xs[i]),
        // Points removed by the (advanced) point rule or by hand stay gaps; by default this is the raw curve.
        y: idx.map((i) => (r.include[i] ? ys[i] : null)),
        customdata: idx,
        meta,
        legendgroup: meta,
        connectgaps: false,
        name,
        line: excluded ? { color, width, dash: 'dash' } : { color, width },
        opacity: dim ? 0.25 : 1,
        hovertemplate: `${name}<br>x = %{x:.4f}<br>y = %{y:.4f}<br>point %{customdata}<extra></extra>`,
      } as unknown as Data);
      if (graph.showMarkers) {
        let iMin = -1;
        for (let i = 0; i < r.cycle.force_gf.length; i++) {
          if (!r.include[i]) continue;
          if (iMin < 0 || r.cycle.force_gf[i] < r.cycle.force_gf[iMin]) iMin = i;
        }
        if (iMin >= 0) {
          traces.push({
            type: 'scatter',
            mode: 'markers',
            x: [xs[iMin]],
            y: [ys[iMin]],
            customdata: [iMin],
            meta,
            legendgroup: meta,
            showlegend: false,
            marker: { symbol: pos ? 'triangle-up' : 'triangle-down', size: excluded ? 8 : 11, color, line: { color: '#18263A', width: 1 } },
            opacity: dim ? 0.25 : 1,
            hovertemplate: `${name}<br>${pos ? 'Peak adhesion force' : 'Minimum force'}: y = %{y:.4f}, x = %{x:.4f}<br>point %{customdata}<extra></extra>`,
          } as unknown as Data);
        }
      }
    }
    const ends = labels === 'curve' ? endLabelAnnotations(labelSeries) : null;
    const lay: Partial<Layout> = {
      ...figLayout({ margin: { l: 90, r: ends && !ends.tooMany ? ends.marginRight : 16, t: 46, b: 78 } }),
      annotations: ends ? ends.annotations : [],
      title: { text: `<b>${graph.title}</b>`, font: { size: 18, color: '#000' }, x: 0.01, xanchor: 'left' },
      paper_bgcolor: '#ffffff',
      plot_bgcolor: '#ffffff',
      xaxis: figAxis(axisLabel(graph.x, s)),
      yaxis: figAxis(axisLabel(graph.y, s)),
      showlegend: labels === 'legend' || Boolean(ends?.tooMany),
      legend: { orientation: 'v', x: 1.01, y: 1, font: { size: 14, color: '#000' }, bgcolor: 'rgba(255,255,255,0.85)' },
      dragmode: 'zoom',
      hovermode: 'closest',
      uirevision: `${graph.x}|${graph.y}|${ex.main?.file.fileId}`,
    };
    return { data: traces, layout: lay };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curves, graph.hidden, graph.showExcluded, graph.showMarkers, graph.x, graph.y, graph.title, s, multi, highlight, labels]);
  return { ex, graph, s, pos, multi, probeAxes, probeMissing, options, curves, nExcluded, isDrawn, colorOf, nameOf, data, layout, highlight, labels, drawnIds };
}

export function GraphPanel() {
  const { update, ui, setUi } = useApp();
  const openRun = useOpenRun();
  const plotEl = useRef<PlotlyHTMLElement | null>(null);
  const { ex, graph, s, pos, multi, probeAxes, probeMissing, options, curves, nExcluded, colorOf, nameOf, data, layout, highlight, labels, isDrawn, drawnIds } = useTackPlot();
  const toggleHighlight = (id: string) => setGraph({ highlight: highlight === id ? null : id });

  const setGraph = (patch: Partial<GraphConfig>) =>
    update((p) => ({ ...p, graphs: p.graphs.map((g) => (g.id === graph.id ? { ...g, ...patch } : g)) }));
  const setHidden = (ids: string[], hide: boolean) =>
    setGraph({ hidden: hide ? [...new Set([...graph.hidden, ...ids])] : graph.hidden.filter((x) => !ids.includes(x)) });

  const fileName = graph.title.replace(/[^\w.-]+/g, '_').slice(0, 80);
  const exportImage = async (format: 'png' | 'svg', scale: number) => {
    if (!plotEl.current) return;
    const Plotly = await loadPlotly();
    await Plotly.downloadImage(plotEl.current, { format, filename: fileName, ...EXPORT_SIZE, scale } as never);
  };
  const resetZoom = async () => {
    if (!plotEl.current) return;
    const Plotly = await loadPlotly();
    await Plotly.relayout(plotEl.current, { 'xaxis.autorange': true, 'yaxis.autorange': true });
  };
  const exportGraphData = () => {
    download(buildPlotWorkbook(graph.title, data, layout), 'probe_tack_graph.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };

  if (!ex.main) {
    return (
      <div className="empty-plot">
        <p>No experiment to show yet.</p>
        <p>{ex.hasData ? 'No files match the chosen experiment. Set a dropdown in step 2 back to “All”.' : 'Open your experiment folder in step 1 on the left, then choose the experiment in step 2 and the files to draw in step 3.'}</p>
      </div>
    );
  }

  return (
    <section className="graph-panel" aria-label="Graph">
      <div className="graph-toolbar">
        <label>
          Y
          <select value={sameAsForce(graph.y, s.forceUnit)} onChange={(e) => setGraph({ y: e.target.value })}>
            <AxisOptionList options={options} />
          </select>
        </label>
        <label>
          X
          <select value={sameAsForce(graph.x, s.forceUnit)} onChange={(e) => setGraph({ x: e.target.value })}>
            <AxisOptionList options={options} />
          </select>
        </label>
        <button className="link" onClick={() => setGraph({ x: graph.y, y: graph.x })} title="Swap X and Y">Swap axes</button>
        <button
          className={`small ${graph.x === 'strain' && graph.y.startsWith('stress_') ? 'on' : ''}`}
          onClick={() => setGraph({ x: 'strain', y: 'stress_kPa' })}
          title="Nominal stress σN = F / Amax vs nominal strain ε = Δh / h₀ (Creton & Ciccotti 2016)"
        >
          Stress–strain
        </button>
        <button className="small" onClick={() => setGraph({ x: 'disp_mm', y: 'force' })} title="Force vs displacement">Force–displacement</button>
        <label className="check" title={pos ? "Mark each run's peak adhesion force (▲)" : "Mark each run's minimum force (▼)"}>
          <input type="checkbox" checked={graph.showMarkers} onChange={(e) => setGraph({ showMarkers: e.target.checked })} /> {pos ? 'Peak marker' : 'Min marker'}
        </label>
        <label className="check" title="Draw runs that are left out of the averages as thin grey dashed lines">
          <input type="checkbox" checked={graph.showExcluded} onChange={(e) => setGraph({ showExcluded: e.target.checked })} /> Show runs left out of the average
        </label>
        <label title="How curves are named">
          Curve labels
          <select value={labels} onChange={(e) => setGraph({ labels: e.target.value as GraphConfig['labels'] })}>
            <option value="legend">Legend box</option>
            <option value="curve">Labels beside the curves</option>
            <option value="none">None</option>
          </select>
        </label>
        <label title="The highlighted run is drawn bold and the others fade. You can also click a curve; click it again to clear.">
          Highlight
          <select value={highlight ?? ''} onChange={(e) => setGraph({ highlight: e.target.value || null })}>
            <option value="">None (all equal)</option>
            {curves.filter(isDrawn).map((r) => <option key={r.cycle.cycleId} value={r.cycle.cycleId}>{nameOf(r)}</option>)}
          </select>
        </label>
        <button className="link" onClick={resetZoom} title="Drag on the graph to zoom, scroll to zoom; double-click also resets">Reset zoom</button>
        <div className="export-group" role="group" aria-label="Export graph">
          <span>Save graph</span>
          <button className="small" onClick={() => exportImage('png', 4)} title="High-resolution PNG (4×)">PNG</button>
          <button className="small" onClick={() => exportImage('svg', 1)} title="Vector graphic for papers">SVG</button>
          <button className="small" onClick={exportGraphData} title="Plotted data with an editable Excel chart">XLSX</button>
        </div>
      </div>
      {probeAxes && (
        <div className="graph-toolbar integration-bar probe-bar">
          <ProbeFields />
          <span className="view-help">
            σN = F / Amax, Amax = π (d/2)² of the flat probe · ε = Δh / h₀, Δh = displacement of each run from its start (Creton &amp; Ciccotti 2016, eq. 9).
          </span>
        </div>
      )}
      {probeAxes && probeMissing && (
        <p className="note warn axis-unavailable">
          Nothing to draw yet:{' '}
          {[
            (graph.x === 'strain' || graph.y === 'strain') && !(s.probe.thicknessMm > 0) ? 'the strain ε = Δh / h₀ needs the gel thickness h₀' : null,
            [graph.x, graph.y].some((a) => a.startsWith('stress_')) && !(s.probe.diameterMm > 0) ? 'the stress σN = F / Amax needs the probe diameter d' : null,
          ].filter(Boolean).join(', and ') + '.'} Enter it in the field above (it is saved with the project). The force–displacement curve needs neither.
        </p>
      )}
      <p className="view-help">
        Drag to zoom.{' '}
        {labels === 'curve' && drawnIds.length > MAX_END_LABELS ? `More than ${MAX_END_LABELS} curves: the legend box is shown instead of labels beside the curves. ` : ''}
        {nExcluded > 0 ? `${nExcluded} of ${curves.length} run(s) are outliers left out of the averages${graph.showExcluded ? ' (grey dashed)' : ' and hidden'}.` : ''}
        {!multi && ex.files.length > 1 ? ' Tick more files under “Runs on the graph” on the left to compare them.' : ''}
      </p>

      <details className="curve-panel" open>
        <summary>Curves on this graph <small>— tick to show or hide, click a name to highlight. Hiding a curve only changes the graph; to leave a run out of the averages, use <em>In average</em> in Data analysis (↗).</small></summary>
      <div className="curve-list" aria-label="Show or hide curves on this graph">
        {ex.graphFiles.map((e) => {
          const ids = e.runs.map((r) => r.cycle.cycleId);
          const shown = ids.filter((id) => !graph.hidden.includes(id)).length;
          return (
            <div key={e.file.fileId} className="curve-file">
              <label className="check-row cf-head">
                <input
                  type="checkbox"
                  checked={shown === ids.length}
                  ref={(el) => { if (el) el.indeterminate = shown > 0 && shown < ids.length; }}
                  onChange={() => setHidden(ids, shown === ids.length)}
                />
                <strong title={e.file.path}>{e.file.name}</strong>
              </label>
              {e.runs.map((r) => {
                const hidden = graph.hidden.includes(r.cycle.cycleId);
                return (
                  <span key={r.cycle.cycleId} className={`curve ${hidden ? 'off' : ''} ${isIncluded(r) ? '' : 'excluded'} ${ui.focusId === r.cycle.cycleId ? 'focus' : ''}`}>
                    <input type="checkbox" checked={!hidden} aria-label={`Show ${nameOf(r)}`} onChange={() => setHidden([r.cycle.cycleId], !hidden)} />
                    <span className={`swatch ${isIncluded(r) ? '' : 'dashed'}`} style={isIncluded(r) ? { background: colorOf(r) } : undefined} />
                    <button className={`link curve-name ${highlight === r.cycle.cycleId ? 'on' : ''}`} aria-pressed={highlight === r.cycle.cycleId} disabled={hidden} onClick={() => toggleHighlight(r.cycle.cycleId)} title={`Highlight this run (click again to clear). ${QC_LABEL[r.qc]}. ${STATUS_LABEL[r.status]}.`}>
                      Run {r.cycle.cycleNumber}
                    </button>
                    <span className={`qc-dot ${r.qc}`} title={QC_LABEL[r.qc]} />
                    <button className="link open-run" onClick={() => openRun(r.cycle.cycleId)} title="Open in Data analysis" aria-label={`Open ${nameOf(r)} in Data analysis`}>↗</button>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      </details>
      <PlotlyChart
        data={data}
        layout={layout}
        onClick={(e) => { const m = e.points[0]?.data.meta; if (typeof m === 'string') { toggleHighlight(m); setUi({ focusId: m }); } }}
        onLegendClick={(m) => { if (typeof m !== 'string') return true; toggleHighlight(m); return false; }}
        onReady={(el) => (plotEl.current = el)}
        config={{ toImageButtonOptions: { format: 'png', filename: fileName, scale: 3 } }}
      />

    </section>
  );
}

/** Axis variables of the graph; other recorded columns (z, Fx, Fy, Tx, …) are listed apart. */
function AxisOptionList({ options }: { options: AxisOption[] }) {
  const item = (o: AxisOption) => (
    <option key={o.id} value={o.id} title={o.description}>{o.label}</option>
  );
  const recorded = options.filter((o) => o.recorded);
  return (
    <>
      {options.filter((o) => !o.recorded).map(item)}
      {recorded.length > 0 && <optgroup label="Other columns in the file (not used by the analysis)">{recorded.map(item)}</optgroup>}
    </>
  );
}

/** A graph saved with the force in the analysis unit listed separately ("force_gf") shows as the force option. */
const sameAsForce = (id: string, unit: string) => (id === (unit === 'N' ? 'force_N' : 'force_gf') ? 'force' : id);
