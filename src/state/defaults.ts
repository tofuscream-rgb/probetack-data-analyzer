import type { AnalysisSettings, CompareSelection, ExperimentSelection, GraphConfig, LapShearState, PeelState, ProjectState } from '../types';
import { PROJECT_SCHEMA_VERSION } from '../types';

export function defaultSettings(): AnalysisSettings {
  return {
    peakMetric: 'min', // current glass datasets: adhesion appears as a negative peak
    forceUnit: 'gf',
    forceSign: 'positive', // display only: adhesion (recorded negative) is shown as a positive force
    displacementMode: 'distance', // |z − z₀|: every run starts at 0 and increases
    baselineMode: 'none', // never assumed automatically
    baselineHoldLastS: 0.5,
    baselineInterval: [0, 0.1],
    point: { halfWindow: 5, scaleFloorGf: 0, zHalf: 5, yellow: 0.3, orange: 0.6, red: 0.8 },
    cycle: {
      modZYellow: 2.5,
      modZOrange: 3.5,
      modZRed: 5,
      minGroupSize: 4,
      weakFraction: 0.25,
      noPeakSteps: 3,
      completeFraction: 0.95,
      repeatDiffFraction: 0.3,
      startOffsetMm: 1.0,
      compareBy: ['chargeRatio', 'concentrationM', 'substrate', 'holdTimeS'],
    },
    // Flags are warnings for review: no colour leaves a run out of the statistics by default.
    runExclusion: { excludeClasses: [] },
    exclusionRule: 'keepAll', // advanced: point-level exclusion inside a run
    probe: { diameterMm: 5.5, thicknessMm: 0 }, // probe diameter 5.5 mm by default; gel thickness entered by the user
  };
}

export function newGraph(n: number, cycleIds: string[] = []): GraphConfig {
  return {
    id: `g${Date.now().toString(36)}${n}`,
    title: `Graph ${n}`,
    x: 'disp_mm',
    y: 'force',
    cycleIds,
    hidden: [],
    showMarkers: true,
    showExcluded: true,
  };
}

export function defaultExperiment(): ExperimentSelection {
  return { chargeRatio: null, concentrationM: null, substrate: null, fileId: null, overlay: false, overlayFileIds: [] };
}

export function defaultCompare(): CompareSelection {
  return { substrates: null, chargeRatios: null, concentrations: null, holdTimes: null, hiddenSets: [], order: 'desc', which: 'processed' };
}

export function defaultLapShear(): LapShearState {
  return {
    pick: { chargeRatio: null, concentration: null, substrate: null, gel: null, hold: null },
    settings: {
      integration: { mode: 'full', fromMm: 0, toMm: 5 },
      baseline: { enabled: false, points: 30, maxSpreadGf: 2 },
      failure: { auto: true, fraction: 0.05, consecutive: 20 },
      direction: 'auto',
      gapFactor: 5,
      defaults: { lengthMm: 25, widthMm: 10, thicknessMm: 1 },
    },
    runs: {},
    selected: null,
    fileId: null,
    view: { x: 'disp', unit: 'kPa', peakLabels: true, shade: 'none', highlight: null, showRaw: false, labels: 'legend', title: '', names: {}, xTitle: '', yTitle: '', area: { fromMm: null, toMm: null } },
    tab: 'graph',
    compare: { substrates: null, chargeRatios: null, concentrations: null, holdTimes: null, hiddenSets: [], order: 'desc', metric: 'tauKPa' },
    disabledFiles: [],
  };
}

export function defaultPeel(): PeelState {
  return {
    settings: {
      plateau: { mode: 'auto', startFrac: 0.2, endFrac: 0.8, fromMm: 10, toMm: 40 },
      integration: { mode: 'full', fromMm: 0, toMm: 10 },
      baseline: { enabled: false, points: 30, maxSpreadGf: 2 },
      detach: { auto: true, fraction: 0.05, consecutive: 20 },
      direction: 'auto',
      gapFactor: 5,
      defaults: { lengthMm: 50, widthMm: 20, thicknessMm: 1, angleDeg: 90 },
      tareCheck: { enabled: true, thresholdGf: 2, windowOffsetMm: 1.5, minWindowMm: 2, maxDriftGf: 2, shortWindowMm: 1, secondaryPeakSearchMm: 2, largeOffsetFraction: 0.5, allowPreTareOffset: false },
    },
    runs: {},
    selected: null,
    fileId: null,
    view: { x: 'disp', unit: 'N/m', peakLabels: true, shade: 'none', highlight: null, showRaw: false, labels: 'legend', title: '', names: {}, xTitle: '', yTitle: '', area: { fromMm: null, toMm: null } },
    tab: 'graph',
    compare: { substrates: null, chargeRatios: null, concentrations: null, holdTimes: null, hiddenSets: [], order: 'desc', metric: 'toughness' },
    disabledFiles: [],
    pick: { chargeRatio: null, concentration: null, substrate: null, gel: null, hold: null },
  };
}

export function defaultProject(): ProjectState {
  const g = newGraph(1);
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    name: 'Hydrogel_Analysis_Project',
    settings: defaultSettings(),
    overrides: {},
    runOverrides: {},
    disabledFiles: [],
    excludedPoints: {},
    graphs: [g],
    activeGraphId: g.id,
    view: 'raw',
    mainTab: 'graph',
    mode: 'tack',
    lapShear: defaultLapShear(),
    peel: defaultPeel(),
    experiment: defaultExperiment(),
    compare: defaultCompare(),
    selection: [],
    groupBy: ['chargeRatio', 'concentrationM', 'substrate', 'holdTimeS'],
    tackMetrics: { h0: {}, excludedRepeats: {}, excludedSessions: {}, excludedRuns: {}, observations: {}, area: { fromMm: null, toMm: null } },
  };
}
