# Mach-1 Analyzer

A browser-based tool for analysing Biomomentum Mach-1 mechanical test files (TXT exports from Mach-1 Motion). It supports two experimental methods, chosen with **Experiment type** at the top of the page:

- **Probe Tack**: imports whole experiment folders, separates every movement (run), extracts peak forces, screens for outliers and compares conditions.
- **Lap Shear**: peak load, apparent nominal lap-shear strength, mechanical work and work per bonded area for every run, with editable specimen dimensions and failure modes (see [Lap Shear analysis](#lap-shear-analysis)).
- **90° Peel**: average peel force (steady state), peel strength, peel energy, peak and initiation peak forces, area under the graph (work) and work per peeled area, with editable gel dimensions (see [90° peel analysis](#90-peel-analysis)).

**Files are sorted into their tests automatically.** One folder or ZIP can hold Probe Tack, Lap Shear and 90° Peel data together, whichever test is open when you import it: each file goes to its own test, and the import message says how many went where. A file is sorted by its content first: a Script block means 90° Peel; otherwise a test named in its folder or file name (e.g. `lap-shear 2026 Oct/`, `90 peel/`, `tack/`) decides; otherwise Wait (holding) blocks or moves faster than 1 mm/s mean Probe Tack, and slower pulls (lap shear typically runs at 5 mm/min) mean Lap Shear. Files without runs (e.g. notes) go to the test that is open. Files a saved project is waiting for go back to the test they were saved in. **Files in the wrong test** (for example 90° Peel data imported into Probe Tack before uploads were sorted, or kept there in an older project) are found by the same rules: a banner on every test says how many files look like another test's data, with **Move to …** (one click per target test), **Review** (each file with why it looks like that test, and a choice of test) and **Keep where they are** (saved with the project). The Files tab shows the test of each file's data and has a **Move to…** menu for any file. Re-uploading a file that is loaded in the wrong test is still refused as a duplicate, but the import summary offers to move the loaded copy. Moving changes nothing in the data; the file's runs are then analysed in the other test. Each test's files, ticks and settings are kept separately in autosave and in saved projects. Remove files with × (one file or folder) or *Remove all*; the files on your computer are never changed.

Both export Excel workbooks with editable charts and save projects.

**Website:** https://tofuscream-rgb.github.io/mach1-analyzer/

**Your data stay on your computer.** The website is a set of static files. Files you open are read by your own browser and are never uploaded. See [SECURITY.md](SECURITY.md) for exactly what that means and its limits.

No installation, account, Python or server is needed. Collaborators only need the link and a current browser (Chrome, Edge, Firefox or Safari).

---

## Using the website

The same three steps on the left and the same tabs (Graph, Data analysis, the test's metrics, Compare charge ratios, Settings, Files) are used in Probe Tack, Lap Shear and 90° Peel. A line above the tabs always shows the test, the chosen experiment, and how many runs are chosen, on the graph and included in the average.

**1. Open your experiments** (left side). Choose how to import, **folder** (recommended), **TXT file(s)** or a **ZIP file**, and click **Browse**. You can also drag a folder onto the page. Every TXT file found is listed, with its sub-folders kept. **Try it with example data** loads invented example files. After the import, a summary shows the usable files and runs and anything without usable data (details in the Files tab); **Add** imports more files without losing the current ones. Duplicates are never added: a file whose content is identical to one already imported (in any test, under any name or folder), or repeated within the same upload, is skipped with a warning such as “This data has already been imported”, or “Only 2 of 5 files were imported; the remaining 3 are duplicates”. Skipped duplicates are listed in the Files tab with the file they match. Projects and autosaved sessions saved before this check are cleaned the same way when opened: one copy of each identical file is loaded (the first in folder order) and the others are reported; save the project again to remove them from the file. Files with the same name but different data are imported normally. Under *Imported files — enable or disable* every imported file has a tick box, grouped by folder. Untick a file (or a whole folder) to leave it out of the graphs, averages, outlier checks, comparisons and Excel export, and tick it again to bring it back. Unticked files stay in the list, are marked in the Files tab, are listed in the Excel *Analysis Settings* sheet, and are remembered in saved projects.

**2. Choose your experiment.** The dropdowns are built from your folder names:

- **Charge ratio**, **Concentration (M)** and **Substrate** (spelling variants of one substrate are grouped without renaming anything: `SS.txt`, `ss v2`, `ss_nov_13`, `ss note` and `SS-reused gel` are one group, as are `PET` and `trial PET`, or `glass` and `glass-reused gel`. Each group is labelled with the name most of its files use (for example **ss**, or **plastic PET** for a folder of that name), and the group is used everywhere, including Compare charge ratios and Excel. Every file keeps its own name; its run details show it next to the group), plus **Gel** when a folder names a gel (e.g. `Gel A/`) and **Dwell time** when the files record one, each with **All** and the number of files and runs behind every value. Each list offers only what was measured with the choices above it, numbers are in numeric order (2 s before 10 s), a concentration not found in the folder names is marked *assumed* (2.1 M), and values that could not be read are *unknown* (a missing gel is *unspecified*).

**3. Runs on the graph.** Probe Tack lists the files of the chosen experiment, grouped by condition, sorted by dwell time (e.g. `1s.txt`, `1s-v2.txt`, `10s.txt`); click a name to show only that file or tick more files to compare them. Files that share a name show their folder. Lap Shear and 90° Peel list files and their single runs the same way. Hiding a curve only changes the graph; a run is left out of the averages only with *In average* in Data analysis.

The small ticks next to each file show its runs, coloured by flag. A hollow tick is a run left out of the average.

**3. Look at the results** in the tabs:

- **Graph**: adhesion force vs displacement for every run of the chosen file(s). Every run starts at displacement 0, and adhesion is shown as a positive force (both can be changed under Settings → Force and displacement). Change the axes and drag to zoom. **Curves on this graph** (above the plot) shows or hides single runs or whole files; click a run to draw it bold while the others fade (or click the curve, or use *Highlight*), and click again to clear. **Curve labels** gives a legend box, labels beside the curves, or none. ▲ marks each run's peak adhesion force. Runs left out of the average are drawn grey and dashed; untick **Show runs left out of the average** to hide them. **Save graph** as PNG, SVG or an Excel file with an editable chart. Click **Stress–strain** to plot the **nominal stress σN = F / Amax (kPa or MPa)** against the **nominal strain ε = (h − h₀) / h₀**, as in Creton & Ciccotti, *Fracture and adhesion of soft materials: a review*, Rep. Prog. Phys. 79, 046601 (2016), eq. 9. Enter the **probe diameter d** (Amax = π (d/2)², the contact area of the flat probe) and the **initial gel thickness h₀** above the graph or under Settings; nothing is assumed, and the curve is drawn only once both are entered. h − h₀ is the displacement of each run from its start (Settings → Relative displacement). **Force–displacement** switches back.
- **Data analysis**: one summary per condition (substrate × charge ratio × concentration × dwell time, and gel when named), so repeat files such as `1s.txt` and `1s-v2.txt` are combined. Each block gives mean ± sample SD (n) for **All valid runs** and **Included runs after review**, peak force in gf and N, and its source files. Each run is listed with its peak force, **modified Z-score** and flag (*Not scored* when the condition has too few runs), and outliers are highlighted with the reason. Flags are warnings for review; exclusion is only by whole file/session, chosen manually (Tack metrics). A single run can also be left out by hand: untick **In average**; **Reset** returns it to the default. Click a run to see its curve, all notes, metadata (and correct it, e.g. a missing concentration) and the point data.
- **Compare charge ratios**: choose which data sets to compare by ticking **Substrate**, **Gel**, **Charge ratio**, **Concentration** and **Dwell time** (several of each). Every ticked combination with data becomes one data set (one substrate × gel × charge ratio × concentration). Show the charge ratios within each gel, or the gels side by side; use included runs after review or all valid runs. **Compare** chooses the quantity: peak adhesion force, W_adh per probe area (J/m², needs the probe diameter) or W_adh (mJ), the same per-run values as in Data analysis. For example, Glass + 0.25 + 2.1/2.5/2.98 M gives three sets, and three substrates × four charge ratios gives twelve. Untick single sets in the list below the choices. The bar chart has one panel per substrate (dashed separators), charge ratios high → low or low → high, and one pastel bar per holding time with mean ± SD error bars; save it as PNG or SVG. Below it are a table of mean ± SD (n) and a chart of peak force vs holding time. Concentrations are never averaged together, and substrate names that differ only in capitals (`ss`, `SS`) are the same substrate. The selection is saved with the project.
- **Settings**: optionally, flag colours whose runs are left out of the averages (none by default), how outliers are detected, force unit, peak metric, displacement and baseline. **Advanced** holds single-point glitch screening.
- **Files** (small tab, top right): the import status of every file. Nothing is skipped silently.

**4. Export Excel** (top right; one dialog for all three tests). Choose the runs — **Chosen experiment**, **Runs on the graph** or **All enabled files**, each with its number of included runs — and tick the sheets you want: **Per Run**, **Per Repeat** (mean and SD across the included runs of a file), **Per Condition** (mean and SD across repeat means), **Compare Gels** and **Current Graph** (an editable Excel chart with its data). The summary sheets list one metric at a time, with charge ratio, concentration, substrate and dwell time in separate filterable columns, so the values of one metric for all conditions sit together (e.g. peak force at 1 s, 30 s and 60 s). **Compare Gels** covers every gel (charge ratio · concentration) on every substrate and dwell time in the export: a filterable table, a clustered bar chart per metric (each gel with its substrates side by side, all gels across the chart, SD error bars), and, when dwell times vary, a line chart per metric of each gel on each substrate vs dwell time. Choose *All enabled files* to compare everything at once. These sheets are the same in Probe Tack, Lap Shear and 90° Peel; 90° Peel also reports the steady-state force CV (%), the variation of the force in the steady-state window, used to screen for stick–slip. Unticked sheets are not in the workbook. Only runs included after review are exported. Closing the dialog returns focus to the Export button. **Save project** downloads a project file to continue later, and the page also autosaves in your browser. **Restore original data** clears all your manual In average choices and point exclusions.

### How folder and file names are read

| Example path | Read as |
|---|---|
| `0.25/Glass/60s-2.txt` | charge ratio 0.25, substrate Glass, hold 60 s, Repeat 2 |
| `0.25 (2.5M)/Glass/30s.txt` or `2.5 M/0.25/Glass/30s.txt` | concentration 2.5 M |
| `CR 0.75/Gel B/PTFE/1s-3.txt` | charge ratio 0.75, substrate PTFE, Repeat 3 |
| `After conference/ss/f1.05/1s_new.txt` | charge ratio 1.05 (one letter before a decimal number is allowed), substrate ss, hold 1 s |
| `f=0.5`, `f= 0.5`, `f: 0.5`, `F 0.50`, `f_0.5`, `CR=0.5`, `cr0.5`, `ratio_0.5`, `charge ratio 0.5`, `gel 1.05`, `0,5` (decimal comma) | charge ratio 0.5 (or 1.05), in a folder name, or in the file name when no folder gives one (`f= 0.5 glass.txt` → charge ratio 0.5, substrate glass). Unlabelled numbers in file names (`1s`, `60s-2`, `trial 70n`) are never read as a charge ratio. |
| `probe tack October/0.25 2.5M/glass/1s.txt` (gel, then substrate) or `after conference/stainless steel/0.75/1s.txt` (substrate, then gel) | both orders are read: charge ratio, concentration (2.1 M default if none), substrate. A substrate folder whose name is not a known material word is taken from its position next to the charge-ratio folder and marked “please check”; the top folder you picked for import is never used as the substrate. |
| `60s.txt` | Repeat 1. `60s-2.txt`, `60s-3.txt` are separate repeats (Repeat 2, Repeat 3), never merged. |
| `peel 2026 Oct/0.25 2.98M 90/glass.txt` | charge ratio 0.25, concentration 2.98 M, substrate glass (named in the file; a trailing number such as a peel angle in the folder name is ignored) |
| `0.5/PET-2.txt` | charge ratio 0.5, substrate PET, Repeat 2 |
| `PETv2.txt`, `PET v3.txt`, `PET_v4.txt`, `60s v2.txt` | versions: substrate PET (or hold 60 s), Repeat 2, 3, 4 |

In Lap Shear and 90° Peel the graph legend is built from these conditions (for example “0.25 · 2.98 M · glass”), with *Run k* when a file holds several runs and the file name only where two runs would otherwise get the same label.

Concentration must be written with a capital **M** or as **mol/L** (so “mm” and “min” are never mistaken for it). If no concentration is found, 2.1 M is assumed and clearly labelled as a default. Groups with different concentrations are never merged in statistics.

Holding time per run comes from the `Wait` duration recorded in the file. The file name is only a fallback.

---

## What the analysis does

### Parsing

Each Mach-1 operation is a block: `<INFO>` (date, time, instrument, load cell, calibration, filter settings) → operation tag (`<Wait>`, `<Move Relative>`, …) with its parameters → a tab-separated `<DATA>` table. A **run** is one movement block, paired with the `Wait` (hold) immediately before it. Each file is one **repeat** (`60s.txt` is Repeat 1, `60s-2.txt` is Repeat 2), and the runs inside it are numbered Run 1, Run 2, … Each run keeps its source file, sequence number, hold time, commanded amplitude and velocity, timestamp and original values. Unknown sections are kept and reported. Malformed rows and missing `<END DATA>` tags are counted and reported, never silently dropped.

### Per-run values

Minimum, maximum and absolute peak force; mean; SD (n − 1); number of points; time, z position and displacement at the minimum and maximum; optional baseline and baseline-corrected minimum. The main Excel export contains processed peak tensile force and work rather than point-level metrics.

- **Peak metric** (Settings): minimum (default; adhesion appears as negative force), maximum, maximum absolute, or baseline-corrected minimum.
- **Units:** gf or N, with 1 gf = 0.00980665 N. Calculations are always done in gf and converted for display. The load-cell calibration factor is applied by the instrument and is unrelated.
- **Force sign:** the instrument records pulling (adhesion) as negative force. By default the site multiplies displayed and exported forces by −1, so adhesion and the peak are positive (SDs stay positive). Calculations and flags use the recorded values, and the point-data sheets in Excel keep the recorded Fz. Choose *As recorded* under Settings to turn this off.
- **Relative displacement:** each run is zeroed at its own start (z₀ = first recorded z of that run), so runs that start at different stage heights all begin at 0. The default is the distance travelled, |z − z₀|, which counts up from 0; z − z₀ and z₀ − z are also available. This definition has **not** yet been checked against Mach-1 Analysis.
- **Baseline correction** is off by default and never chosen automatically. You can use the mean of the last N s of the preceding hold, or the mean of a time interval you type in under **Settings → Force and displacement**.
- **Nominal stress and strain** (graph and Excel graph data only): σN = F / Amax with Amax = π (d/2)², and ε = Δh / h₀, using the probe diameter d and gel thickness h₀ entered under Settings. They are a rescaling of force and displacement; the peak force results are unchanged.
- **No smoothing or extra low-pass filtering is applied.** The files report the instrument’s 3 Hz low-pass filter; whether exported values already include it has not been independently confirmed.

### Level A: point screening within a curve

This is a Hampel-type method with an isolation check:

1. rolling median over ±5 points; residual r = F − median
2. local robust scale s = max(1.4826 × median |r| in the window, floor). The default floor is the force resolution of the recording (≈0.5 gf in the sample data, where MAD is often exactly zero)
3. Hampel z = |r| / s
4. isolation = smallest distance of the point from the straight line through its neighbours at ±1 and ±2 points, divided by s
5. robust z = min(Hampel z, isolation); score = z² / (z² + 5²)

A point must stand out from the local median *and* from its immediate neighbours. Broad adhesion peaks and sharp detachment steps therefore score near zero, while isolated spikes score high. The score (0–1) is a **severity index for review, not a probability**. The defaults are green < 0.3 ≤ yellow < 0.6 ≤ orange < 0.8 ≤ red. Every flag shows why it was raised.

### Level B: run screening

Each run is compared only with runs under the same conditions (selectable; default charge ratio, concentration, substrate and hold time).

- **Modified Z-score** of the peak, 0.6745 (x − median) / MAD (Iglewicz & Hoaglin 1993; NIST/SEMATECH e-Handbook §1.3.5.17). |Z| ≥ 2.5 is yellow (the median ± 2.5 MAD criterion of Leys et al. 2013), |Z| ≥ 3.5 orange (the Iglewicz & Hoaglin cut-off for potential outliers) and |Z| ≥ 5 red. The red level, the minimum of 4 valid runs per condition and the fallback to the mean absolute deviation when MAD = 0 are analyzer choices.
- **Positive-only response** (force never negative) and **missing peak** (minimum within 3 resolution steps of the reference level).
- **Weak response** (peak depth below 25% of the condition median).
- **Incomplete movement** (stage travel below 95% of the commanded amplitude).
- **Start position**: the movement started more than 1 mm beyond the previous run’s start, in the travel direction. This suggests the probe did not re-approach the specimen.
- Informational notes (do not change the QC colour):
  - a repeat differing from the other repeats by more than 30%;
  - force not back at the reference level when the movement ended (specimen possibly still attached).

A single inconsistent run never invalidates its file. **Flags are warnings for review; exclusion is only by whole file/session, chosen manually** (Tack metrics → exclude a Repeat or a session, with a reason). No flagged run is removed from the statistics by default. You can still leave a single run out by hand with the In average tick box in Data analysis, or choose flag colours to exclude under Settings. Flags are always computed the same way, whatever is excluded. Projects saved with an earlier version keep the exclusion setting they were saved with.

References: B. Iglewicz, D. C. Hoaglin, *How to Detect and Handle Outliers*, ASQC Basic References in Quality Control: Statistical Techniques, Vol. 16, ASQC Quality Press, Milwaukee (1993). [NIST/SEMATECH e-Handbook of Statistical Methods, §1.3.5.17, Detection of Outliers](https://www.itl.nist.gov/div898/handbook/eda/section3/eda35h.htm). C. Leys, C. Ley, O. Klein, P. Bernard, L. Licata, J. Exp. Soc. Psychol. 49(4), 764–766 (2013) ([record](https://orbilu.uni.lu/handle/10993/59204)).

### Statistics

Statistics are grouped by the variables you choose; concentration is always included. Results are reported at two levels:

- **Run level** treats each movement (run) as one value. Runs on the same specimen are **not** independent replicates.
- **Repeat level** averages each file (repeat) first, then summarises across repeats.

---

## Tack metrics (Probe Tack)

The **Tack metrics** tab analyses the tensile part of each pull for every file (Repeat) of the chosen charge ratio and concentration, across all substrates and dwell times. It is laid out in this order:

1. **Test settings**: probe diameter *d* (default 5.5 mm; A = π d²/4); gel thickness h₀ per Repeat (blank = strains are skipped; *Apply to all* sets one value); substrate per Repeat (PET, stainless steel, glass, or the name read from the folder); dwell time read from the Wait section; exclusion of a Repeat or test session, and the list of excluded data sets with reasons.
2. **Plot**: F vs δ, or σ vs ε once h₀ is entered, for the runs of one Repeat, with ▲ peak, × break and the plateau.
3. **Per-run results**: σ_max (kPa), W_adh (J/m²), true failure strain ε_failure, automatically detected plateau stress, separate failure-mode and debonding-morphology observations, and flags. F_max, displacement, plateau length and dwell quantities remain diagnostics.
**Exclusions are shared with Data analysis** (one state, saved in the project): the automatic QC rule, the *In average* choices, and whole-Repeat or session exclusions made in Tack metrics. Excluding or re-including a run in either tab updates both, with the reason kept; excluded rows stay visible (struck through, with an *Excluded (manual / QC rule / Repeat or session)* label). Single-run exclusions saved by earlier versions of Tack metrics are moved into the shared state when a project is opened.

4. **Mean ± SD per Repeat** and 5. **per condition** (substrate × dwell; over the Repeat means), each **after exclusion and before exclusion (all runs)**, as in Data analysis, with the failure-mode counts.
6. **Failure observations**, entered by you for each run: **Failure mode** (Adhesive / interfacial, Cohesive, Mixed, Other) and, separately, **Debonding morphology** (None, Cavitation, Fibrillation, Cavitation + fibrillation, Other), a free-text observation, and optionally the fibril onset displacement and the largest fibril extension (shown as strain when h₀ is known). Neither is inferred from the curve. **Bulk assignment**: tick runs (or select all visible runs, the current Repeat or the current condition, i.e. those of the last run clicked), choose a failure mode and/or morphology and click *Apply*; *Only fill blank fields* (on by default) keeps values already entered.
7. **Advanced / Diagnostics** (collapsed): dwell force at the start and end of the Wait and the relaxation.
8. **Methods, equations, definitions and references**: every equation typeset with KaTeX (bundled with the site, so it renders offline), each symbol defined, with thresholds, and a **source line under each equation** (criteria defined by this analyzer are labelled as such): ISO 10365; Lakrout et al. (1999); Creton & Ciccotti (2016); Bartlett et al. (2023).
9. **Definitions & References** for every failure-mode and morphology term (see [Definitions & References](#definitions--references)).
10. **Export CSV**: per-run results (with failure modes, observations, flags and their details, and the diagnostic quantities) and the Repeat and condition summaries.

| Quantity | Definition | Source |
|---|---|---|
| F, δ | F = −F_z in N (gf or N files, single- or multi-axis); δ = distance travelled from where F first becomes tensile | Creton & Ciccotti (2016); the tensile-onset zero is defined by this analyzer |
| W_adh | (1/A) ∫ F dδ from the tensile onset to δ_failure (or to the end of the recording, then a lower bound), trapezoidal rule, J/m² | Work of debonding W_deb = h₀∫σ dε, Creton & Ciccotti (2016); background: Bartlett et al. (2023) |
| δ_failure, ε_failure | first δ after the peak where F ≤ 2% F_max (blank if never); ε_failure = δ_failure/h₀ | ε = Δh/h₀ and maximum extension: Creton & Ciccotti (2016), eq. 9; the 2% threshold is defined by this analyzer |
| Plateau | after the peak, the longest stretch where F stays within ±20% of one level; reported when longer than 0.3 mm (the curve is not classified) | Plateau stress σ_p: Creton & Ciccotti (2016); detection criterion defined by this analyzer |

**Flags** are warnings only and never exclude a run; the table shows a short label, and hovering or clicking shows the details:
- *Low force resolution*: F_max is fewer than 10 steps of the smallest recorded force step; the plateau and relaxation may be approximate.
- *Incomplete detachment*: F never fell to ≤ 2% F_max before the file ended; W_adh is underestimated.
- *Load tared after dwell*: a Zero Load step between the Wait and the pull reset the load cell; the pull force is referenced to the new zero.

## Condition summaries across adhesion tests

Open **Data analysis** to see all runs for the chosen experiments or just the runs plotted. Files sharing substrate, charge ratio, concentration and holding time appear under one condition, with the source filename shown on every row. Click a row for the run's details, as in Probe Tack: its curve with the peak and failure/detachment point, notes, the metadata read from the file (recording date and time, instrument, load cell and its calibration, low-pass filter, movement, dimensions), metadata corrections and the point data. In Lap Shear and 90° Peel the *In average* choice is the same in Data analysis, the metrics tab (with an *In average* column, summaries after review with all valid runs below, collapsible sections and CSV export), the Compare tab, the Excel export and the graph (runs left out are drawn grey and dashed, or hidden). **Restore original data** clears these choices for the current test. A gel named in the folders (e.g. `Gel A/`) keeps conditions apart. Probe Tack scores each run with a modified Z-score. Lap Shear and 90° Peel are not scored, because they usually have only one or two runs per file and a few repeats, too few for a meaningful outlier score; every valid run counts until you untick it. The included mean and sample SD use the run checkboxes in the table. In Lap Shear and 90° Peel these review choices are saved with the project and apply to the condition summaries.

All three modes report measured work Wadh in mJ from the force–displacement integral. Probe Tack integrates the tensile pull and can normalize by initial probe area. Lap Shear integrates to complete failure; 90° Peel integrates to detachment. An asterisk identifies work up to the recorded endpoint where no separation point was found. Each Data analysis tab includes its equations and sources. Use **Tack metrics**, **Lap Shear metrics**, or **Peel metrics** for the detailed results.

## Lap Shear analysis

Choose **Experiment type → Lap Shear** at the top and open your lap-shear files there (they are separate from the Probe Tack and 90° Peel files). Probe Tack's settings and results are not changed.

### Using it

1. **Open your experiments** exactly as in Probe Tack mode: a folder, one or more TXT files, or a ZIP. Untick files you do not want to use.
2. **Choose your experiment.** Filter by charge ratio, total monomer concentration and substrate using the conditions from your folder and file names. The file picker groups repeats by their conditions. Choose *All* to include several conditions. Under **3. Files and runs**, tick the files or runs to graph, analyse or export. The Compare charge ratios tab uses ticked runs across all experiments. Every `<Move Relative>` section of a TXT file is one run (a file with three pulls gives Run 1, Run 2 and Run 3); runs are never merged. Tick any number of files (all their runs), or open a file (▸) and tick single runs; filter the list by name or folder. Runs from different files are shown together; when files share a name, runs are labelled with their folder path. A run that cannot be analysed shows which measurements are missing (*Time, s*, *Position (z), mm*, *Fz, gf*). Files are not rejected just because they do not say they are lap-shear files.
3. **Graph**: the ticked runs vs displacement. Choose the **Y axis**: **shear strength τ = F/A (kPa, the default, or MPa)** or loading force (gf or N), each run with its own bonded area, so its peak equals the strength in the Results tab. ▲ marks each peak (with optional labels) and × marks complete failure. To keep many curves readable, **click a curve** (or choose it under *Highlight*) to draw it bold while the others fade. **Shade area under curve** is *Off* by default; choose *Highlighted run only* or *All runs* to shade the interval used for the *selected integration work*. Choose the integration (full curve, start to peak, or a custom displacement range) above the graph. Zoom by dragging; save as PNG or SVG. **Curve labels**: keep the *Legend box*, choose *Labels beside the curves* to write each curve's name in its own colour in the right margin at the height where the curve ends (only the conditions that differ between the curves are written, e.g. “glass”, “PET”; above 20 curves the legend box is used), or *None*. **Rename curves** gives any curve your own name (for example “stainless steel”), used in the legend and on the curves. **Axis titles** lets you type your own X and Y axis titles (leave empty for the automatic one; the Y title goes back to automatic when you change the Y quantity). **Graph title** adds an optional bold title above the graph; *Use …* fills in the conditions all curves share (e.g. “0.25 · 2.5 M”). Labels and title are saved with the project and included in PNG/SVG downloads.
4. **Results**: one row per run with editable **overlap length, overlap width and gel thickness** (defaults 25 × 10 × 1 mm, bonded area 250 mm²), a **failure mode** (Not specified, Adhesive, Cohesive, Mixed) and an optional **failure displacement**. All results update immediately, and the curve itself never changes. Use *Set dimensions for all selected runs* for a whole batch. Select rows in Results to bulk assign failure modes and record an observation for each run. Below the table: mean ± sample SD (n) of every property, also per condition when the runs come from different folders.
5. **Compare charge ratios**: like the Probe Tack comparison. Tick substrates, charge ratios, concentrations and holding times (from the folder and file names); every combination with ticked runs is one data set (substrate × charge ratio × concentration). Choose the property to compare (for example apparent lap-shear strength or work per bonded area) and get pastel bars per substrate panel with mean ± SD error bars, a table, and PNG/SVG export.
6. **Settings**: integration interval, gap handling, complete-failure criterion, baseline correction, loading direction and the default dimensions.
7. **Export Excel**: the same dialog as Probe Tack; tick **Per Run**, **Per Repeat**, **Per Condition**, **Compare Gels** and **Current Graph** for the chosen experiment, the runs on the graph, or all enabled files. The report uses the processed inclusion decisions from Data analysis. Each file contributes one repeat mean to its condition. Force is shown in gf and N, measured work in mJ, nominal strength in kPa, and area-normalized work or steady-state peel energy in J/m² as applicable.

Dimensions, failure modes, manual failure points and settings are saved with the project and in the browser's autosave.

### How the values are calculated

| Quantity | Definition |
|---|---|
| Displacement | δ = \|z − z₀\| along the pull direction, z₀ = first valid position of the run |
| Loading force | The force sign with the larger magnitude is the loading direction (or set it in Settings). It is shown as a positive magnitude; the original signed values are kept and exported. |
| Peak force | Largest loading force, in gf and N (1 gf = 0.00980665 N), with its displacement and time |
| Bonded overlap area | A = overlap length × overlap width (mm²). Gel thickness is recorded but does not enter the strength. |
| Apparent nominal lap-shear strength | τ = F<sub>max</sub> / A: kPa = N/mm² × 1000, MPa = N/mm². Average stress over the original bonded area at peak load, not the maximum local stress in the joint. Source: apparent shear strength of a single-lap joint, ASTM D1002 (applied by analogy to gel joints). |
| Mechanical work | W = ∫ F dδ by the trapezoidal rule, in N·mm = mJ. Full-curve work = work to peak + post-peak work. |
| Selected integration work | Full curve, start to peak, or a custom δ range; the force is interpolated at the exact custom limits. |
| Work per bonded area | W<sub>A</sub> = W (mJ) × 1000 / A (mm²), in J/m², to the failure point. Defined by this analyzer (apparent quantity, not fracture toughness). |
| Complete failure | First point after the peak where the loading force stays below 5% of the peak for 20 consecutive valid points (both adjustable). Left blank if this never happens; a typed value overrides it. The end of machine travel is never taken as separation. Work to failure is reported separately from full recorded work. |
| Statistics | Mean and sample SD (n − 1). Strength and work per area are computed per run with that run's own area before averaging. |

Work per bonded area is **apparent mechanical work per bonded area**. It can include elastic deformation, viscoelastic dissipation, cohesive damage, interfacial separation, frictional sliding after failure and fixture compliance, so it is not labelled adhesion energy or fracture toughness. Failure mode is entered from your observation of the specimen and is never inferred from the curve. No stiffness fitting is done.

**Data quality.** Points with missing or non-finite time, position or force are skipped. Work is never integrated across skipped points or time steps longer than 5 × the median step. Only displacement beyond everything reached before is integrated, so small backward steps of the stage (common in real files) neither cancel nor double-count work; the signed work including reversals is also exported. Steps with no displacement change add nothing. The raw data are never sorted or modified, and each run lists these events (hover ⚠ in the Results table).

**Zero-force baseline correction** (off by default): the median force of the first 30 valid points is subtracted, but only if they look unloaded (spread ≤ 2 gf and small compared with the largest force); otherwise the run says why no correction was applied. Raw values are kept; when correction is on, the raw curve can be shown dashed on the graph.

## 90° peel analysis

Choose **Experiment type → 90° Peel** and open your peel files. A Mach-1 file recorded with a `<Scripts>` section (sliding stage moving x and z together so the peel stays at 90°) is one run; files with `<Move>` sections give one run per move.

1. **Choose your experiment** (step 2), as in Probe Tack: pick the **charge ratio**, then the **total monomer concentration** (only those measured at that charge ratio), then the **substrate**, from dropdowns built from the folder and file names. Each dropdown also has *All*, to put several charge ratios, concentrations or substrates on one graph. **Files and runs** (step 3) lists every file of that choice, **grouped by substrate**: versions of a file such as `PET.txt`, `PETv2.txt`, `PET v3.txt`, `PET_v4.txt` (or `PET-2.txt`) form one group *PET*, with the version as the repeat number. Tick a group to use all its files, open it (▾) to tick files one by one, and open a file (▸) to tick single runs. The Results summary has one column per group with its number of files and runs (mean ± SD). The graph, Results and Excel export use the ticked runs of the chosen experiment; *Compare charge ratios* uses the ticked runs of every experiment.
2. **Gel dimensions** (step 4): gel length, width, thickness and peel angle (defaults 50 × 20 × 1 mm, length × width × thickness, 90°). *Apply* sets them for every selected run; single runs can be changed in the Results tab.
3. **Graph**: the ticked runs vs peel displacement. Choose the **Y axis**: **peel energy G = F/w · (1 − cos θ) in J/m²** (the default; each run with its own gel width and peel angle, so its steady-state average equals Γ in the Results tab), peel force (gf or N) or nominal stress F/A (kPa or MPa, with each run's gel length × width). F/A is nominal: in a peel the load is carried at the peel front, not by the whole bonded area. ▲ marks the peak, × the detachment. Click a curve to highlight it. *Shade area under curve* (off by default) shows the steady-state window used for the average peel force together with that average (dashed line). Change the window above the graph. **Curve labels**: keep the *Legend box*, choose *Labels beside the curves* to write each curve's name in its own colour in the right margin at the height where the curve ends (only the conditions that differ between the curves are written, e.g. “glass”, “PET”; above 20 curves the legend box is used), or *None*. **Rename curves** gives any curve your own name (for example “stainless steel”), used in the legend and on the curves. **Axis titles** lets you type your own X and Y axis titles (leave empty for the automatic one; the Y title goes back to automatic when you change the Y quantity). **Graph title** adds an optional bold title above the graph; *Use …* fills in the conditions all curves share (e.g. “0.25 · 2.5 M”). Labels and title are saved with the project and included in PNG/SVG downloads.
4. **Results**: every run and mean ± SD per Repeat and condition, followed by **Equations and sources** (each equation typeset, with its source or marked as defined by this analyzer: steady-state average force, ASTM D6862; peel energy G_peel = F̄/w·(1 − cos θ), Kendall 1975, Creton & Ciccotti 2016, Bartlett et al. 2023) and the failure-term definitions. For each run you record the **Failure mode** (Adhesive / interfacial, Cohesive, Mixed, Other) and, separately, the **Debonding morphology** (No fibrillation, Transient fibrillation, Persistent fibrillation, Cavitation, Cavitation + fibrillation, Other), one by one or with the same bulk assignment as in Probe Tack. *Transient* and *persistent fibrillation* are operational categories defined by this analyzer, not standardized literature terms (see [Definitions & References](#definitions--references)).
5. **Compare charge ratios**: as in Lap Shear, for example peel energy or average peel force per substrate, charge ratio and concentration.
6. **Export Excel** writes a summary, an editable chart, one sheet per run and the settings.

**What is reported, and why.** Peel test standards (ASTM D6862 and ISO 8510-1 for 90° peel of flexible-to-rigid assemblies) and hydrogel adhesion papers report more than the peak force and the area under the curve:

| Quantity | Definition |
|---|---|
| Average peel force F̄ (steady state) | Mean force in the steady-state window, leaving out the initiation peak and the final release. ASTM D6862 records at least 76 mm of peel and disregards the first 25 mm; short gel strips use a fraction of the peeled length instead (default 20–80%, adjustable, or a custom mm range). Peak forces scatter much more than the plateau, so F̄ is the main result. |
| Steady-state force SD, CV and range | Spread of the force points in the window: CV = SD / F̄ × 100% (the standard coefficient of variation). A higher CV means the force varied more within the window, for example from stick–slip, uneven bonding, or a window that still includes part of the initiation or the release. No standard sets a pass/fail value for it; compare it between your own runs. |
| Peel strength | F̄ / w, in N/m and N/mm (peel force per unit width, ASTM D6862). |
| Peel energy G | G = F̄ / w · (1 − cos θ), in J/m²; at 90° this equals F̄ / w. The energy balance of a steady peel of a strip that does not stretch (Kendall 1975, J. Phys. D 8, 1449, doi:10.1088/0022-3727/8/13/005, with the elastic term neglected; Creton & Ciccotti 2016; Bartlett et al. 2023). A 180° peel would give 2F̄/w. Called “apparent interfacial toughness Γ” before version 1.10. |
| Peak force (maximum), peak per width | Highest force anywhere in the run. In many gel strips this is the last rise before detachment, not the start of peeling. |
| Initiation peak force | Highest force between the start of the run and the start of the steady-state window: the force needed to start the peel front. |
| Area under the graph (work) and work per peeled area | W = ∫ F dδ (mJ) over the full curve, to detachment, and over a chosen range (Settings › Work: full curve, start to peak, **steady-state window**, or a custom mm range); work to detachment / (w × peeled length) is an energy-based estimate that should be close to Γ for a steady peel. |
| Peeled length, detachment | End of peeling: force below 5% of the peak for 20 points (adjustable; a typed value overrides it). If none is found, the end of the recording is used and the run says so. |
| Peel rate, angle, width, failure mode | Test conditions to report alongside the results. |

Force, displacement, baseline, loading direction, data-quality handling and work integration are the same as in Lap Shear mode.


### Post-detachment tare check (90° peel)

The clamp is tightened before the test and presses on the single-axis load cell. *Zero load* tares this force out of the reading, but the load is still physically there: once peeling starts it is replaced by the strip tension, and after the strip detaches it is released, so the reading settles at about minus the tared value instead of 0 (for example, a Wait block read Fz = +22.9 gf before Zero load and the force settled at +22.4 gf tensile after detachment). If this offset is constant during the peel, the whole curve is shifted and G_peel is over- or underestimated by the same amount.

**Offset window.** The detachment point is the automatic one (end of the final drop; if a constant offset keeps the force above the detection threshold, the start of the final settled stretch). The strip is bonded over the gel length (default 50 mm), so detachment is never placed before that much has been peeled, and the tare-corrected trace keeps the detachment of the uncorrected one. The window runs from detachment + 1.5 mm to the end of the data; if a small secondary peak (loose strip or backing, or a last fibril) lies within 2 mm after detachment, it starts at the first point after that peak within the tolerance of the later level. The offset is the mean tensile force in the window; its length and drift (mean of the second half − first half) are recorded.

**Tiers.** *Offset: full tail* — window ≥ 2 mm and drift ≤ 2 gf; can be corrected in one step. *Offset: short tail* — window 1–2 mm; corrected only after confirming the run. *Offset: very short tail* — window 0.5–1 mm with at least 5 points; corrected only after confirming the run, so check the peel curve first. *drifting* — long enough, drift > 2 gf; only after confirming. *Offset: not checked* — window < 0.5 mm, fewer than 5 points, or no data after detachment (operators often stop soon after detachment); nothing is corrected and G is reported as measured. Offsets within ±2 gf are labelled *within tolerance* and never subtracted.

**Guards.** An offset above 50 % of the plateau force is labelled *large offset - review* and never corrected without review (some real offsets are this large, but a strip that never detached looks the same). When a stationary block such as a Wait precedes Zero load, minus its mean Fz (tensile sign) is the expected offset: within 2 gf of the measured one is a *pre-tare match*; otherwise a *pre-tare mismatch*, which blocks the one-step correction. With *Allow the pre-tare offset* (off by default until validated), a run without a usable tail can be corrected with that expected offset (*Offset: pre-tare*, confirmation needed).

**Correcting.** *Correct all flagged* in the banner corrects only full-tail runs that pass every check. Short, drifting, large and mismatching offsets are highlighted amber and need *Apply correction* run by run (run details or the Peel metrics table); *Undo all corrections* and the per-run toggle undo them. A correction subtracts the offset from the whole tensile-force trace before every calculation (plateau, G_peel, CV, work, exports): G_corrected = G_measured − offset × 0.00980665 / width (× (1 − cos θ)). The highlighted run's plot shades the window and draws the offset level dashed. The Peel metrics table, the CSV and the Excel sheets list the offset, its tier and source, whether the user confirmed it, G as measured and corrected and the % change; per condition they count the runs corrected / within tolerance / not checked, and a group whose runs were all not checked says so instead of showing a 0 % change. All settings are under Settings → *Tare check after detachment*. Corrections are saved per run with their tier, offset source and confirmation (project schema 7); corrections saved before schema 7 open as full-tail corrections confirmed by the user, and projects before schema 6 open with every correction off.

### Duplicate runs when adding files

Every run (data block) has a fingerprint: the SHA-256 of its numeric rows and its recording date and time; fingerprints are saved with each file in the project and recomputed for older projects. When files, folders or ZIPs are added to a loaded project (and within one upload), a file identical to one already loaded is refused (“Already in project as …”), a file whose runs are all loaded already is refused (“All runs already loaded from …”), and of a file with some loaded runs only the new runs are imported (“Imported runs …, skipped runs … (already loaded from …)”). One summary lists imported, partly imported and refused files. Loaded runs are never replaced or removed, and runs left out stay out after reopening the project.

## Custom area under the curve

An additional tool in Probe Tack (Tack metrics plot), Lap Shear and 90° Peel (Graph tab); the automatic results are not changed. Click **Set boundaries** (or type **From δ₁ / To δ₂** in mm), then drag the two dashed vertical lines on the graph; the area under each curve between them is shaded and the selected work is recalculated live:

W_selected = ∫ from δ₁ to δ₂ of F dδ, by the trapezoidal rule over the recorded points with the force interpolated linearly at the exact boundaries (N·mm = mJ).

- Probe Tack: also W/A_probe (J/m²), A_probe = π d²/4; δ is measured from the tensile onset, as on the plot.
- Lap Shear: also the apparent W/A_overlap (J/m²) of each run.
- 90° Peel: raw selected work only (it is not the peel energy G_peel).

**Clear** removes the boundaries. The limits are saved in the project and exported (Probe Tack per-run CSV; a *Custom area* sheet in the Lap Shear and 90° Peel Excel files).

## Definitions & References

Failure mode (where the separation runs) and debonding morphology (how it proceeds) are recorded separately, from observation of the specimen or video; neither is inferred from the force curve. The same terms, definitions and sources are shown in the app: Tack metrics section 9, 90° Peel Results, and Lap Shear Results (failure modes). *Transient* and *persistent fibrillation* are operational categories defined by this analyzer, not standardized literature terminology.

| Term | Field | Definition | Source |
|---|---|---|---|
| Adhesive / interfacial failure | Failure mode | Separation at the gel–substrate (or gel–probe) interface; no gel left on the separated surface by visual inspection. | [1] |
| Cohesive failure | Failure mode | Separation within the gel layer; gel remains on both surfaces. | [1] |
| Mixed failure | Failure mode | Adhesive failure over part of the bonded area and cohesive failure over the rest; ISO 10365 reports combinations by the approximate area fraction of each pattern. | [1] |
| Other (failure mode) | Failure mode | Any other pattern (e.g. substrate failure); described in the observation. | — |
| None / No fibrillation | Debonding morphology | No cavities or fibrils observed. | — |
| Cavitation | Debonding morphology | Nucleation and growth of cavities in the adhesive layer during debonding, typically at or near the interface. | [2], [3] |
| Fibrillation | Debonding morphology | Extension of the adhesive walls between cavities (or at the debonding front) into load-bearing fibrils that bridge the surfaces. | [2], [3], [4] |
| Cavitation + fibrillation | Debonding morphology | Cavities form first and their walls then extend into fibrils (sequence described in [2]); the combined label is how this analyzer records it. | [2], [3] |
| Transient fibrillation (90° peel) | Debonding morphology | Fibrils appear near the peel front but rupture/disappear quickly; no sustained fibrillated zone during steady peel. Operational category defined by this analyzer, not standardized literature terminology. | background: [3], [4] |
| Persistent fibrillation (90° peel) | Debonding morphology | Fibrils remain/stretch through an appreciable part of steady peeling, giving a sustained fibrillated zone. Operational category defined by this analyzer, not standardized literature terminology. | background: [3], [4] |
| Other (morphology) | Debonding morphology | Any other morphology; described in the observation. | — |

1. ISO 10365, Adhesives — Designation of main failure patterns. https://www.iso.org/search.html?q=ISO%2010365
2. H. Lakrout, P. Sergot, C. Creton, Direct Observation of Cavitation and Fibrillation in a Probe Tack Experiment on Model Acrylic Pressure-Sensitive-Adhesives, J. Adhesion 69 (1999). https://doi.org/10.1080/00218469908017233
3. C. Creton, M. Ciccotti, Fracture and adhesion of soft materials: a review, Rep. Prog. Phys. 79, 046601 (2016). https://doi.org/10.1088/0034-4885/79/4/046601
4. J. Chopin et al., Nonlinear Viscoelastic Modeling of Adhesive Failure for Polyacrylate Pressure-Sensitive Adhesives, Macromolecules 51 (2018). https://doi.org/10.1021/acs.macromol.8b01374

## Excel export

The workbook is generated in the browser and contains eight sheets:

1. Experiment Summary
2. Run Summary
3. Raw Data
4. Flagged Data (score, class and reason per point)
5. Processed Data (retained points)
6. Statistical Summary
7. Charts
8. Analysis Settings (all parameters, versions, exclusions with reasons, metadata corrections, file SHA-256)

**Charts are native, editable Excel scatter charts** linked to the data columns on the Charts sheet. The free versions of SheetJS and ExcelJS cannot create charts, so this project writes the chart XML itself (`src/export/xlsxWriter.ts`). The output has been verified to open with charts in LibreOffice and to be recognised as charts by openpyxl. Please confirm it in your version of Microsoft Excel (see the status table). Sheets longer than Excel’s row limit continue on additional sheets.

The **XLSX** button next to a graph exports just that graph’s plotted data with its chart. **PNG** (4× resolution) and **SVG** export images.

## Saving work

- **Autosave:** the session (settings and copies of the imported files) is stored in this browser’s IndexedDB. When you reopen the site on the same computer and browser, you are offered to restore it. This is not a backup. It can be cleared by the browser or by you (Privacy → Remove all data). If the files exceed the browser’s storage quota, settings are still saved and you are told so.
- **Save project → Settings only:** settings, corrections, exclusions, graphs and file fingerprints (SHA-256), with no measurements. After **Load project**, select the original folder again. Files are matched by content, so moved or renamed files are still found, and changed files are reported.
- **Save project → Complete:** the same plus the original TXT files. Treat it as confidential data.

Project files carry a schema version, the app and algorithm versions, and are validated on load.

---

## Feature status

| Area | Status |
|---|---|
| TXT parsing, run detection, error reporting | Implemented and tested (synthetic + real sample files) |
| Folder/file metadata inference, 2.1 M default, overrides | Implemented and tested |
| Folder, multi-file, ZIP and drag-and-drop import | Implemented. Folder picker tested in Chromium; drag-and-drop not automatically tested |
| Peak extraction, units, displacement, baseline | Implemented and tested |
| Level A and Level B screening | Implemented and tested; thresholds are starting points to tune on your data |
| Automatic run exclusion, Keep/Exclude overrides, raw vs processed statistics | Implemented, tested (logic) and exercised in the browser |
| Two-step sidebar (open, choose experiment) and tabs (Graph, Data analysis, Compare charge ratios, Settings, Files) | Implemented; exercised in Chromium at 1280 px width |
| Lap Shear mode: runs, dimensions, strength, work, failure endpoint, baseline, statistics, Excel | Implemented and tested (synthetic cases with known answers); exercised in the browser with a real two-run lap-shear file |
| 90° Peel mode: Script-section runs, gel dimensions, average peel force, peel strength, peel energy, work, detachment, Excel | Implemented and tested (synthetic cases with known answers); exercised in the browser with a real peel file |
| Automatic sorting of imported files into tests, remove files, per-test autosave and projects | Implemented and tested; older sessions are sorted into tests the same way |
| Grouped statistics with run- and repeat-level variation | Implemented and tested |
| Excel export with native charts | Implemented and tested; **verify in Microsoft Excel** |
| PNG / SVG / graph-data export | Implemented; exercised in the browser |
| Autosave (IndexedDB), project save/load, file reconnection | Implemented and tested |
| No network transmission of data | CSP enforced; browser test confirmed only the site’s own host is contacted |
| GitHub Pages subdirectory build | Implemented; build checked in CI |
| **Equivalence with Mach-1 Analysis plots** | **Not validated.** Compare axis definitions and values on a few curves before relying on it |
| Tested browsers | Chromium (automated). Safari and Firefox: please check manually |

---

## For maintainers

The code is TypeScript + React, built with Vite. Main parts:

```
src/parser/      Mach-1 parser, folder-name metadata, ZIP import, hashing, Web Worker
src/analysis/    statistics, per-run metrics, point and run screening, grouping; lapShear.ts and peel.ts = lap-shear and 90° peel calculations
src/plotting/    Plotly wrapper, axis definitions, colours, display-only downsampling
src/export/      XLSX writer with native charts, workbook builder
src/storage/     IndexedDB autosave, project files
src/components/  interface panels (lapShear/ = Lap Shear mode, peel/ = 90° Peel mode)
tests/           automated tests (Vitest)
examples/        synthetic, non-confidential example data (and its generator in scripts/)
```

On your own computer (requires Node.js 22):

```
npm install
npm run dev        # local preview at http://localhost:5173/mach1-analyzer/
npm test           # run tests
npm run build      # production build into dist/
```

To test with real files locally, put them in a folder named `private-data/` in the project. It is listed in `.gitignore` (so it is never committed), and `tests/real-data.test.ts` uses it when present.

Deployment is unchanged: every push to `main` runs the tests, builds the site and publishes it to GitHub Pages through `.github/workflows/deploy.yml` (see below). No new dependencies are needed for Lap Shear mode.

Algorithm changes that alter numerical results should increase `ALGORITHM_VERSION` in `src/types/index.ts`. It is recorded in every export and project.

Publishing and updating: see [docs/PUBLISHING.md](docs/PUBLISHING.md).

## License

MIT, see [LICENSE](LICENSE).
