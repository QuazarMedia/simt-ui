#!/usr/bin/env bash
# Build the fonts and run every gate against them.
#
#   build.sh [--family ID]... [--out DIR]
#
# Without arguments: every released family, into the committed fonts, UFOs and
# specimen. With --out, DIR takes ttf/, webfonts/ and ufo/, and nothing
# committed is touched.
set -euo pipefail

families=()
out=""
while (($#)); do
  case "$1" in
    --family) families+=(--family "${2:?--family needs an id}"); shift 2 ;;
    --out) out="${2:?--out needs a directory}"; shift 2 ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
# a relative --out is the caller's, so it is resolved before moving
if [[ -n "$out" ]]; then
  mkdir -p "$out"
  out="$(cd "$out" && pwd)"
fi

cd "$(dirname "$0")/.."

python_bin="${PYTHON_BIN:-}"
if [[ -z "$python_bin" ]]; then
  for candidate in python3.13 python3.12 python3.11 python3.10; do
    if command -v "$candidate" >/dev/null 2>&1; then
      python_bin="$candidate"
      break
    fi
  done
fi
if [[ -z "$python_bin" ]] && command -v uv >/dev/null 2>&1; then
  python_bin="$(uv python find 3.12)"
fi
python_bin="${python_bin:-python3}"
"$python_bin" -c 'import sys; sys.exit("Python 3.10+ is required") if sys.version_info < (3, 10) else None'

"$python_bin" -m venv .venv
.venv/bin/pip install --quiet -r requirements.txt
build_to=()
ttf_of=()
ufo_to=()
ufo_of=()
if [[ -n "$out" ]]; then
  build_to=(--out "$out")
  ttf_of=(--font-dir "$out/ttf")
  ufo_to=(--output-dir "$out/ufo")
  ufo_of=(--source-dir "$out/ufo")
fi

# "${array[@]+...}": an empty array is unbound to the bash that macOS ships
run() {
  .venv/bin/python "$@" ${families[@]+"${families[@]}"}
}

run sources/build.py ${build_to[@]+"${build_to[@]}"}
# the specimen embeds the committed web fonts
[[ -n "$out" ]] || .venv/bin/python scripts/embed_specimen.py
run sources/export_ufo.py ${ttf_of[@]+"${ttf_of[@]}"} ${ufo_to[@]+"${ufo_to[@]}"}
run scripts/check_ufo_sources.py ${ttf_of[@]+"${ttf_of[@]}"} ${ufo_of[@]+"${ufo_of[@]}"}
run scripts/check_outlines.py ${ttf_of[@]+"${ttf_of[@]}"} ${ufo_of[@]+"${ufo_of[@]}"}
run scripts/check_design.py ${ttf_of[@]+"${ttf_of[@]}"}
run scripts/check_shaping.py ${ttf_of[@]+"${ttf_of[@]}"}
