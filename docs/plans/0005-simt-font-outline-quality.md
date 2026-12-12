# Plan 0005 — Simt Font 2.000: outline quality, proportions and a second drawing

Status: **done** (F01–F04; release 0.5.0 awaits the push and tag). Opened 2026-12-12 at the owner's direction, after the Google Fonts
review declined the 1.100 submission: "outlines quality doesn't meet our expectations or the
minimum standard required … many issues regarding consistency, such as in the proportions,
the consistency and the overall outlines drawing." The owner asked for the review to be
answered in full and for the design to become more distinctive and more readable in both
scripts.

## 1. Scope

- **Goal.** Ship outlines a reviewer can open in a font editor and find clean, and a drawing
  whose proportions, joins, terminals and spacing follow one system in Latin and in Arabic.
- **Surface.** `simt-font/` only: `sources/`, `scripts/`, `fonts/`, `documentation/`,
  `google-fonts/`, the specimen, README, NOTICE and checksums; the root `CHANGELOG.md` and
  `NOTICE` lines that name the font version.
- **Out of scope.** A variable font (the masters stay static and need not be point-compatible),
  hinting, WOFF2, wider script coverage. `app-ui` and `design-site` do not embed Simt Font.
- **Lane.** `font`, one lane: every slice rebuilds the same binaries.

## 2. Decision basis

### 2.1 What the reviewer saw

| Finding | Cause in 1.100 | Answer |
| --- | --- | --- |
| Overall outline drawing | Strokes sampled every 22 units into quadratic chains, elliptical rings as 56 off-curve points, every stroke a separate overlapping contour; the UFO masters were those chains converted one segment at a time, so `n` carried hundreds of points | A new pen draws cubic offsets, merges every glyph into one outline with skia-pathops, puts on-curve points on extremes, snaps to the vertical zones, and writes the UFO masters from those cubics. TrueType is derived with cu2qu |
| Consistency | Bearing notches cut the bowl off the stem (`m` read as `rn`); one stroke width for horizontals and verticals; joins left at full weight | An elliptical nib makes horizontals thinner than verticals everywhere; arches and bowls thin as they leave a stem instead of being cut off it; one bearing cut for every terminal |
| Proportions | Widths and sidebearings tuned letter by letter | One width and spacing table per weight; round, straight and diagonal sides each take one sidebearing |
| Arabic | Teeth at the full Latin x-height (a picket fence in running text), medial jeem/hah drawn as a wave, joins assembled from segments | Teeth drop to two-thirds of the x-height, letters widen along one baseline stroke, the hah family takes a Naskh head |

### 2.2 Design rules kept and changed

- **Kept:** the bearing wedge (stem tops cut rising toward the reading direction), the
  parallelogram dot shared by both scripts, horizon finals in Arabic.
- **Changed:** bearing notches are removed; the x-height rises from 500 to 520 so the face
  reads larger at text sizes; the ascender rises from 730 to 750 so `l` and `I` part.

### 2.3 Governing records

- **ADR-001.** Commit locally, push only on approval.
- **ADR-003, ADR-006.** Each slice is accepted on `bash simt-font/sources/build.sh` (build,
  UFO export, source parity, design regressions, outline gate) and
  `python3 simt-font/scripts/check-integrity.py`.

## 3. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F01 | Outline engine: nib strokes, overlap removal, extremes, cubic UFO masters, TrueType by cu2qu, outline gate | font | L | `simt-font/sources/geom.py`, `simt-font/sources/outline.py`, `simt-font/sources/build.py`, `simt-font/sources/export_ufo.py`, `simt-font/scripts/check_ufo_sources.py`, `simt-font/scripts/check_outlines.py`, `simt-font/requirements.txt` | — | Done (lands with F02: the new pen replaced helpers the 1.100 Latin drew with) | 11dea62; smooth-curve merge and flush joins in the follow-up commit |
| F02 | Latin redrawn on one proportion and spacing system | font | L | `simt-font/sources/latin*.py`, `simt-font/scripts/check_design.py` | F01 | Done | 11dea62; `build.sh` green; proofs at 13, 18, 44 px read `rn`/`m`, `cl`/`d`, `1`/`l`/`I`, `O`/`0` apart |
| F03 | Arabic redrawn: tooth height, joins, hah family, bowls and finals | font | L | `simt-font/sources/arabic*.py`, `simt-font/sources/variants.py` (removed), `simt-font/sources/build.py`, `simt-font/scripts/check_design.py`, `simt-font/scripts/check_outlines.py`, `simt-font/scripts/check_shaping.py`, `simt-font/requirements.txt` | F01 | Done | `build.sh` green with the new step and shaping gates; teeth at 360 (0.69 of the 520 x-height); 103 joining forms reach their joins; 11 HarfBuzz proof strings shape with no collision at 12 units in either weight |
| F04 | Release 2.000: binaries, previews, specimen, README, NOTICE, CHANGELOG, Google Fonts article | font | M | `simt-font/`, `CHANGELOG.md`, `NOTICE` | F02, F03 | Done | this commit; `check_release.py --tag-version 0.5.0` PASS (rebuild compare included), `check-integrity.py` PASS, `package_google_fonts.py` packaged Simt Font 2.000 |

## 4. Slices

### F01 — Outline engine

Accepted when every glyph in both weights has no overlapping or self-intersecting contour, no
on-curve point within three units of a vertical zone it misses, an on-curve point at every
extreme, no collinear or jaggy run, and the UFO masters convert to the shipped TrueType
outlines exactly.

### F02 — Latin

Accepted when the proportion table drives every lowercase, capital and figure width, the
design regression suite covers the new joins and spacing classes, and proofs at 13, 18 and
44 px show no letter misread (`m`/`rn`, `cl`/`d`, `1`/`l`/`I`).

### F03 — Arabic

Accepted when teeth sit at two-thirds of the x-height, every joining form meets its neighbour
on one baseline stroke without a gap or a step, and HarfBuzz shaping of the proof strings
shows no collision between dots, marks and neighbouring letters.

### F04 — Release

Accepted when `scripts/check_release.py`, `scripts/check-integrity.py` and the Google Fonts
packaging dry run pass on 2.000.
