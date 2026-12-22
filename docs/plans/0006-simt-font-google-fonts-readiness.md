# Plan 0006 — Simt Font: ready for a second Google Fonts submission

Status: **in progress**. Opened 2026-12-22 after the owner asked whether the font is ready for a
Google Fonts pull request, and for the remaining issues to be fixed without regressions and
without changing the design.

## 1. Scope

- **Goal.** Close what still stands between Simt Font and the Google Fonts requirements: the
  drawing faults a reviewer would see, the Arabic Core characters it lacks, and the metadata,
  article and packaging rules.
- **Surface.** `simt-font/`, `.github/workflows/google-fonts.yml` and its test, and the root
  `CHANGELOG.md`, `README.md` and `NOTICE` lines that name the font version.
- **Out of scope.** Anything outside this repository: a push, a tag, a comment on
  google/fonts issue 11525, a pull request, a designer profile or a separate font repository.
  Each is the owner's to decide. No new weight, no variable font, no redesign.
- **Lane.** `font`, one lane: every slice rebuilds the same binaries.

## 2. Decision basis

- Google Fonts declined 1.100 on the quality and consistency of its outlines (issue 11525,
  2026-12-02). Fontspector passes 2.103 but for the known U+0331 subsetting failures, so what is
  left is what a tool does not see. Each fault found by eye gets a check that fails on 2.103.
- Google Fonts asks a family that claims a script for that script's Core glyph set. 2.103 has all
  319 of Latin Core and 188 of the 224 of Arabic Core.
- ADR-001: commit locally, push only on approval. ADR-003, ADR-006: each slice is accepted on
  `bash simt-font/sources/build.sh` and `python3 simt-font/scripts/check-integrity.py`.

## 3. Tracker

| ID | Slice | Lane | Tier | Files | Depends on | State | SHA / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G01 | Outline faults and the checks that missed them | font | M | `simt-font/sources/`, `simt-font/scripts/check_outlines.py`, `simt-font/scripts/check_design.py` | — | Done | 763cd19; `build.sh` green; the new checks fail on the 2.103 binaries |
| G02 | Arabic Core complete, the rupee sign | font | L | `simt-font/sources/`, `simt-font/scripts/` | G01 | Done | 507a672; `build.sh` green; Latin Core 319/319, Arabic Core 224/224 |
| G03 | Google Fonts rules: copyright line, unhinted tables, kerning of accented letters, METADATA, article, workflow | font | M | `simt-font/sources/build.py`, `simt-font/google-fonts/`, `simt-font/OFL.txt`, `.github/workflows/google-fonts.yml`, `scripts/test_google_fonts_workflow.py` | G02 | Done | this commit; Fontspector 1.9.1 with the article: only the five known U+0331 results fail |
| G04 | Release prepared: version, binaries, previews, specimen, notes | font | S | `simt-font/`, `CHANGELOG.md`, `README.md`, `NOTICE`, `scripts/test_check_release.py` | G03 | Open | |
