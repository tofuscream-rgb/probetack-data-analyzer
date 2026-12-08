/** Shared data types. Raw measurement arrays are never mutated after parsing. */

export const APP_VERSION = '1.19.0';
/** Bump whenever a calculation, scoring rule or default changes results. */
export const ALGORITHM_VERSION = '1.4.0'; // 1.3.0: 90° peel post-detachment tare check and optional correction; 1.4.0: tare tiers, secondary-peak window, large-offset and pre-tare checks
/** 2: per-run overrides (runOverrides) replace excludedCycles; older projects are migrated on load. */
export const PROJECT_SCHEMA_VERSION = 7; // 3: forceSign, distance displacement; 4: files kept per test, 90° peel; 6: peel tare check/correction, run fingerprints, duplicate runs; 7: tare tiers, confirmation and offset source
export const GF_TO_N = 0.00980665;
export const DEFAULT_CONCENTRATION_M = 2.1;

export type Severity = 'info' | 'warning' | 'error';

export interface ParseIssue {
  severity: Severity;
  message: string;
  line?: number;
}

/** One numerical table (<DATA> ... <END DATA>) with its column headers. */
export interface DataTable {
  columns: string[];
  /** Column-major numeric data; columns[i] -> values[i]. */
  values: Float64Array[];
  rowCount: number;
  malformedRows: number;
}

/** One operation block: <INFO> + <Operation> + parameters + <DATA>. */
export interface OperationBlock {
  index: number;
  type: string; // e.g. "Wait", "Move Relative"
  info: Record<string, string>;
  params: Record<string, string>;
  data: DataTable | null;
  startLine: number;
}

export interface ParsedFile {
  fileId: string;
  path: string;
  name: string;
  sha256: string;
  sizeBytes: number;
  header: Record<string, string>;
  blocks: OperationBlock[];
  issues: ParseIssue[];
  unrecognizedSections: string[];
  status: 'ok' | 'warning' | 'error';
}

export type MetaSource = 'path' | 'filename' | 'file' | 'default' | 'user' | 'unknown';

export interface MetaField<T> {
  value: T | null;
  source: MetaSource;
  /** Substrate only: the name read from the folder/file (or typed) when `value` is its group's label. */
  original?: string;
}

export interface ExperimentMeta {
  chargeRatio: MetaField<number>;
  concentrationM: MetaField<number>;
  gel: MetaField<string>;
  substrate: MetaField<string>;
  nominalHoldS: MetaField<number>;
  repeat: MetaField<number>;
  baseName: string;
  notes: string[];
}

/** A movement cycle: a Move block paired with the hold (Wait) that preceded it. */
export interface Cycle {
  cycleId: string;
  fileId: string;
  cycleNumber: number;
  moveBlockIndex: number;
  holdBlockIndex: number | null;
  operation: string;
  holdTimeS: number | null;
  amplitudeMm: number | null;
  velocityMmS: number | null;
  stageAxis: string | null;
  date: string | null;
  time: string | null;
  timestamp: string | null;
  time_s: Float64Array;
  z_mm: Float64Array;
  force_gf: Float64Array;
  extra: Record<string, Float64Array>;
  holdTime_s: Float64Array | null;
  holdForce_gf: Float64Array | null;
  /** Force reading (gf) removed by a <Zero Load> step between the hold and this movement; null if none. */
  zeroedGf?: number | null;
  /** Mean Fz (gf) of the stationary block (e.g. a Wait) right before a <Zero Load>: the force that was tared out. */
  preTareGf?: number | null;
  /** SHA-256 of the run block's numeric rows plus its INFO Date and Time (duplicate-run detection). */
  fingerprint?: string;
  /**
   * True when the file's load cell reports Fz with the opposite sign (compression negative, the adhesion
   * pull positive) and the forces of this run were multiplied by −1 to match the other files.
   */
  forceInverted?: boolean;
  issues: ParseIssue[];
}

export type PeakMetric = 'min' | 'max' | 'absmax' | 'baselineMin';
export type ForceUnit = 'gf' | 'N';
/** 'positive': forces are displayed and exported with inverted sign, so adhesion is positive. */
export type ForceSign = 'positive' | 'recorded';
export type DisplacementMode = 'signed' | 'distance' | 'inverted';
export type BaselineMode = 'none' | 'holdMean' | 'moveInterval';
export type QCClass = 'green' | 'yellow' | 'orange' | 'red';
export type ExclusionRule = 'keepAll' | 'excludeRed' | 'excludeYellowUp';
export type GroupKey =
  | 'chargeRatio'
  | 'concentrationM'
  | 'gel'
  | 'substrate'
  | 'holdTimeS'
  | 'amplitudeMm'
  | 'velocityMmS';

export interface PointOutlierSettings {
  halfWindow: number;
  /** Minimum robust scale in gf. 0 = use the force resolution estimated from each cycle. */
  scaleFloorGf: number;
  zHalf: number;
  yellow: number;
  orange: number;
  red: number;
}

export interface CycleOutlierSettings {
  modZYellow: number;
  modZOrange: number;
  modZRed: number;
  minGroupSize: number;
  weakFraction: number;
  noPeakSteps: number;
  completeFraction: number;
  repeatDiffFraction: number;
  startOffsetMm: number;
  compareBy: GroupKey[];
}

/** Runs whose QC class is listed here are excluded from processed results unless kept manually. */
export interface RunExclusionSettings {
  excludeClasses: QCClass[];
}

export interface AnalysisSettings {
  peakMetric: PeakMetric;
  forceUnit: ForceUnit;
  forceSign: ForceSign;
  displacementMode: DisplacementMode;
  baselineMode: BaselineMode;
  baselineHoldLastS: number;
  baselineInterval: [number, number];
  point: PointOutlierSettings;
  cycle: CycleOutlierSettings;
  runExclusion: RunExclusionSettings;
  /** Advanced: automatic exclusion of individual points inside a run. */
  exclusionRule: ExclusionRule;
  /**
   * Probe and gel layer for the nominal stress–strain curve (Creton & Ciccotti 2016):
   * σN = F / Amax with Amax = π (d / 2)² of a flat probe, ε = Δh / h₀. 0 = not entered.
   */
  probe: { diameterMm: number; thicknessMm: number };
}

export interface MetaOverride {
  chargeRatio?: number | null;
  concentrationM?: number | null;
  gel?: string | null;
  substrate?: string | null;
  nominalHoldS?: number | null;
  repeat?: number | null;
}

export interface ManualExclusion {
  reason: string;
  at: string;
}

/** A manual decision about one run; it always wins over the automatic rule. */
export interface RunOverride {
  action: 'include' | 'exclude';
  reason: string;
  at: string;
}

export type RunStatus = 'included' | 'excludedAuto' | 'excludedManual' | 'keptManual';

export type AxisVar = string;

export interface GraphConfig {
  id: string;
  title: string;
  x: AxisVar;
  y: AxisVar;
  cycleIds: string[];
  hidden: string[];
  /** Marks each run's minimum force (▼). */
  showMarkers: boolean;
  /** Draw excluded runs as thin grey dashed lines (otherwise they are hidden). */
  showExcluded: boolean;
  /** Run drawn bold while the others fade (click a curve); null = none. */
  highlight?: string | null;
  /** How curves are named: legend box (default), labels beside the curve ends, or none. */
  labels?: 'legend' | 'curve' | 'none';
}

export type ViewMode = 'raw' | 'flagged' | 'processed' | 'compare';
export type MainTab = 'graph' | 'analysis' | 'metrics' | 'compare' | 'settings' | 'files';

/** Exclusion of a whole Repeat (file) or test session, with the reason. */
export interface DatasetExclusion {
  reason: string;
  at: string;
}

/** Tack metrics tab: gel thickness per Repeat and exclusions (whole Repeats or sessions only). */
export interface TackMetricsState {
  /** Gel thickness h₀ (mm) by fileId; missing = not entered (strains skipped). */
  h0: Record<string, number>;
  excludedRepeats: Record<string, DatasetExclusion>;
  /** Keyed by session (recording date of the file). */
  excludedSessions: Record<string, DatasetExclusion>;
  /** Before 1.18: single runs left out in Tack metrics. Moved to the shared runOverrides when a project loads; always empty now. */
  excludedRuns: Record<string, DatasetExclusion>;
  /** Failure mode and observations entered by the user for each run (by cycleId); never inferred from the curve. */
  observations: Record<string, TackObservation>;
  /** Custom area-under-curve limits δ1, δ2 (mm from the tensile onset); null = not set. */
  area: { fromMm: number | null; toMm: number | null };
}

/** Failure mode: where the separation runs (ISO 10365 patterns), recorded by the user. */
export type FailureMode = 'unspecified' | 'adhesive' | 'cohesive' | 'mixed' | 'other';
export type TackMorphology = 'unspecified' | 'none' | 'cavitation' | 'fibrillation' | 'cavitation+fibrillation' | 'other';

export interface TackObservation {
  /** Failure mode (stored under the key `locus` so saved projects keep loading). */
  locus: FailureMode;
  morphology: TackMorphology;
  /** Free text: what was seen. */
  note: string;
  /** Optional: displacement (mm) at which fibrils were first seen. */
  fibrilOnsetMm: number | null;
  /** Optional: largest fibril extension seen (mm). */
  fibrilMaxMm: number | null;
}

/** Step 2 of the sidebar: which experiment (charge ratio + concentration + substrate) and which TXT files are viewed. */
/**
 * Compare charge ratios tab: which data sets are compared. A data set is one
 * substrate × charge ratio × concentration. null = default (see the tab).
 */
export interface CompareSelection {
  /** Substrate names in lower case ("ss" and "SS" are the same). */
  substrates: string[] | null;
  /** Gel keys in lower case, "—" = unspecified; absent or null = all. */
  gels?: string[] | null;
  chargeRatios: string[] | null;
  concentrations: string[] | null;
  holdTimes: string[] | null;
  /** Bar-chart panels: one gel with its charge ratios (default), or one charge ratio with its gels side by side. */
  panelBy?: 'gel' | 'chargeRatio';
  /** Compared quantity: peak adhesion force (default), W_adh per probe area (J/m²) or W_adh (mJ). */
  metric?: 'peak' | 'wJm2' | 'workMJ';
  /** Data set keys unticked in the list of matched sets. */
  hiddenSets: string[];
  /** Order of charge ratios inside each substrate panel. */
  order: 'desc' | 'asc';
  which: 'processed' | 'raw';
}

export interface ExperimentSelection {
  /** "Choose your experiment" choices (null = all). */
  chargeRatio: string | null;
  concentrationM: string | null;
  substrate: string | null;
  gel?: string | null;
  /** Dwell (holding) time in s. */
  hold?: string | null;
  /** The main TXT file to view. */
  fileId: string | null;
  /** Overlay additional TXT files of the same experiment. */
  overlay: boolean;
  overlayFileIds: string[];
}

/** Which experimental method the interface shows. Each method has its own imported files. */
export type ExperimentMode = 'tack' | 'lapShear' | 'peel';
export const EXPERIMENT_MODES: ExperimentMode[] = ['tack', 'lapShear', 'peel'];

/* ---------------------------------------------------------------- Lap shear */

/** Bonded-joint geometry of one lap-shear run. Thickness is recorded but does not enter τ = F / (L × W). */
export interface LapShearDims {
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
}

/** Observed by the user on the specimen; never inferred from the curve. */
export type PeelMorphology = 'unspecified' | 'no-fibrils' | 'transient-fibrils' | 'persistent-fibrils' | 'cavitation' | 'cavitation+fibrillation' | 'other';

export interface LapShearRunMeta extends LapShearDims {
  failureMode: FailureMode;
  observation?: string;
  /** Failure displacement picked by the user (mm); overrides the automatic criterion. */
  manualFailureMm: number | null;
}

/** 'window' = the steady-state window (90° peel only). */
export type IntegrationMode = 'full' | 'toPeak' | 'custom' | 'window';

export interface LapShearSettings {
  integration: { mode: IntegrationMode; fromMm: number; toMm: number };
  /** Zero-force baseline from the first valid points, only when they pass the unloaded-region checks. */
  baseline: { enabled: boolean; points: number; maxSpreadGf: number };
  /**
   * Complete failure: loading force below `fraction` × peak for `consecutive` valid points after the peak.
   * `minDispMm`: not before this displacement (90° peel: the strip cannot detach before its bonded length is peeled).
   */
  failure: { auto: boolean; fraction: number; consecutive: number; minDispMm?: number };
  /** Sign of the loading force: detected from the data, or set by the user. */
  direction: 'auto' | 'negative' | 'positive';
  /** A time step longer than this multiple of the median step is a measurement gap and is not integrated across. */
  gapFactor: number;
  /** Dimensions given to runs that were never edited. */
  defaults: LapShearDims;
}

export type RunTab = 'graph' | 'analysis' | 'results' | 'compare' | 'settings' | 'files';
export const RUN_TABS: RunTab[] = ['graph', 'analysis', 'results', 'compare', 'settings', 'files'];

/** Graph options of the Lap Shear and 90° Peel graphs. */
export interface RunGraphView {
  /** Always displacement (force vs time was removed in 1.7); kept for saved projects. */
  x: 'disp' | 'time';
  /** y axis: force (gf, N), stress = force / bonded area (kPa, MPa) or force per width (N/m, peel). */
  unit: 'gf' | 'N' | 'kPa' | 'MPa' | 'N/m';
  peakLabels: boolean;
  /** Area under the curve (lap shear: integration interval; peel: steady-state window). */
  shade: 'none' | 'highlight' | 'all';
  /** Run drawn bold while the others fade; null = all equal. */
  highlight: string | null;
  showRaw: boolean;
  /** Curve identification: legend box, label next to each curve, or none. */
  labels: 'legend' | 'curve' | 'none';
  /** Graph title ('' = none). */
  title: string;
  /** Names the user gave to curves (by run id); empty = automatic label. */
  names: Record<string, string>;
  /** Axis titles typed by the user ('' = automatic). The y title is cleared when the y quantity changes. */
  xTitle: string;
  yTitle: string;
  /** Custom area-under-curve limits δ1, δ2 (mm); null = not set. Additional tool, does not change the results. */
  area: { fromMm: number | null; toMm: number | null };
  /** Draw runs left out of the average (Data analysis) as grey dashed curves; false = hide them. Absent = true. */
  showExcluded?: boolean;
}

/** Compare charge ratios tab of Lap Shear and 90° Peel: which data sets and which property. */
export interface RunCompareSelection {
  substrates: string[] | null;
  /** Gel keys in lower case, "—" = unspecified; absent or null = all. */
  gels?: string[] | null;
  /** Bar-chart panels: one gel with its charge ratios (default), or one charge ratio with its gels side by side. */
  panelBy?: 'gel' | 'chargeRatio';
  /** 'processed' (default): runs included after review; 'raw': all valid runs. */
  which?: 'processed' | 'raw';
  chargeRatios: string[] | null;
  concentrations: string[] | null;
  holdTimes: string[] | null;
  hiddenSets: string[];
  order: 'desc' | 'asc';
  /** Property compared (key of the mode's property list). */
  metric: string;
}

export interface LapShearState {
  /** Manual inclusion choices for condition summaries, keyed by run ID. */
  analysisInclusion?: Record<string, boolean>;
  /** Experiment shown in the sidebar, graph and results. */
  pick: ExperimentPick;
  settings: LapShearSettings;
  /** Per-run dimensions, failure mode and manual failure point, keyed by cycleId. */
  runs: Record<string, LapShearRunMeta>;
  /** Runs shown on the graph and in the results (cycleIds). null = all valid runs. */
  selected: string[] | null;
  /** File whose runs are listed first in the sidebar. */
  fileId: string | null;
  view: RunGraphView;
  tab: RunTab;
  compare: RunCompareSelection;
  /** Lap-shear files the user unticked (by fileId). */
  disabledFiles: string[];
}

/* ---------------------------------------------------------------- 90° peel */

/** Gel strip of one peel run. Width enters peel strength and toughness; length is the bonded length. */
export interface PeelRunMeta {
  lengthMm: number;
  widthMm: number;
  thicknessMm: number;
  /** Peel angle (°); Γ = F/w · (1 − cos θ), = F/w at 90°. */
  angleDeg: number;
  failureMode: FailureMode;
  peelMorphology?: PeelMorphology;
  observation?: string;
  fibrilZoneMm?: number | null;
  maxFibrilMm?: number | null;
  /** Detachment (end of peeling) picked by hand (mm); overrides the automatic criterion. */
  manualDetachMm: number | null;
  /**
   * True when the dimensions were set for this run (sidebar Apply or a width typed in Peel metrics).
   * Otherwise the run follows the default dimensions in Settings, also after they change.
   */
  ownDims?: boolean;
  /**
   * Post-detachment tare correction of this run. When `applied`, the residual force is subtracted
   * from the whole tensile-force trace before every calculation. The other fields record the check
   * at the time it was applied (gf and mm). Absent = not corrected (projects before 1.19).
   */
  tareCorrection?: TareCorrection;
}

export interface TareCorrection {
  applied: boolean;
  /** Offset (gf, tensile sign) at the time the correction was switched on. */
  residualGf: number;
  driftGf: number;
  preTareGf: number | null;
  windowFromMm: number;
  windowToMm: number;
  /** Tier of the check when the correction was switched on (schema 7; older corrections count as "full"). */
  tier?: TareTier;
  /** Where the subtracted offset comes from. */
  offsetSource?: TareOffsetSource;
  /** Switched on run by run by the user (needed for short, drifting, large or mismatching offsets). */
  confirmedByUser?: boolean;
}

/** How much flat force there is after detachment: see the Methods panel. */
export type TareTier = 'full' | 'short' | 'very_short' | 'not_checked' | 'drifting';
export type TareOffsetSource = 'post-detach' | 'pre-tare' | 'none';

/** Post-detachment tare check of 90° peel runs (see the Methods panel). */
export interface TareCheckSettings {
  enabled: boolean;
  /** |residual| above this (gf) flags a possible tare offset; also the allowed difference from −preTare. */
  thresholdGf: number;
  /** The residual window starts this far (mm) after the detachment point. */
  windowOffsetMm: number;
  /** A residual window shorter than this (mm) cannot be checked. */
  minWindowMm: number;
  /** |mean(second half) − mean(first half)| above this (gf) = force still drifting (tier "drifting"). */
  maxDriftGf: number;
  /** A window at least this long (mm) but shorter than minWindowMm is a "short" tail: corrected only when confirmed. */
  shortWindowMm: number;
  /** A small secondary peak within this distance (mm) after detachment moves the window start past it. */
  secondaryPeakSearchMm: number;
  /** |offset| above this fraction of the plateau force is never corrected without review. */
  largeOffsetFraction: number;
  /** Runs without a usable tail may be corrected with the force tared out before Zero load (off until validated). */
  allowPreTareOffset: boolean;
}

export interface PeelSettings {
  /** Steady-state (plateau) window used for the average peel force. */
  plateau: { mode: 'auto' | 'custom'; startFrac: number; endFrac: number; fromMm: number; toMm: number };
  integration: { mode: IntegrationMode; fromMm: number; toMm: number };
  baseline: { enabled: boolean; points: number; maxSpreadGf: number };
  /** Detachment: force below `fraction` × peak for `consecutive` points after the peak. */
  detach: { auto: boolean; fraction: number; consecutive: number };
  direction: 'auto' | 'negative' | 'positive';
  gapFactor: number;
  defaults: { lengthMm: number; widthMm: number; thicknessMm: number; angleDeg: number };
  tareCheck: TareCheckSettings;
}

export interface PeelState {
  /** Manual inclusion choices for condition summaries, keyed by run ID. */
  analysisInclusion?: Record<string, boolean>;
  settings: PeelSettings;
  runs: Record<string, PeelRunMeta>;
  selected: string[] | null;
  fileId: string | null;
  view: RunGraphView;
  tab: RunTab;
  compare: RunCompareSelection;
  disabledFiles: string[];
  /** "Choose your experiment": charge ratio, concentration and substrate shown (null = all). */
  pick: ExperimentPick;
}

/** Dropdown choice of an experiment (values as in RunCondition; substrate in lower case; null = all). */
/** "Choose your experiment" choices; null = all. Values are those of RunCondition (substrate and gel in lower case). */
export interface ExperimentPick {
  chargeRatio: string | null;
  concentration: string | null;
  substrate: string | null;
  gel: string | null;
  /** Dwell (holding) time in s. */
  hold: string | null;
}

export interface ProjectState {
  schemaVersion: number;
  /**
   * Runs of a file that were not imported because the same run was already loaded from another file
   * (fileId → run numbers in the file). They stay out after reloading the project or session.
   */
  duplicateRuns?: Record<string, number[]>;
  /**
   * Files the user chose to keep in a test although their data look like another test's
   * (file SHA-256 → that test). They are not offered for moving again while they stay there.
   */
  keptInTest?: Record<string, ExperimentMode>;
  name: string;
  settings: AnalysisSettings;
  overrides: Record<string, MetaOverride>;
  /** Keyed by cycleId. */
  runOverrides: Record<string, RunOverride>;
  /** Probe-tack files the user deselected: kept in the file list but left out of every calculation. */
  disabledFiles: string[];
  /** Legacy (schema 1): manual run exclusions. Converted to runOverrides by migrateState. */
  excludedCycles?: Record<string, ManualExclusion>;
  excludedPoints: Record<string, Record<string, ManualExclusion>>;
  graphs: GraphConfig[];
  activeGraphId: string;
  /** Legacy: graph view of version 1.x; no longer shown. */
  view: ViewMode;
  mainTab: MainTab;
  mode: ExperimentMode;
  lapShear: LapShearState;
  peel: PeelState;
  experiment: ExperimentSelection;
  compare: CompareSelection;
  selection: string[];
  groupBy: GroupKey[];
  tackMetrics: TackMetricsState;
}

export interface SourceFileRecord {
  fileId: string;
  path: string;
  name: string;
  sha256: string;
  sizeBytes: number;
  /** Test the file was imported for (missing in projects saved before files were kept per test). */
  mode?: ExperimentMode;
  /** Fingerprint of each run of the file, in run order (schema 6; recomputed from the data for older projects). */
  runFingerprints?: string[];
}
