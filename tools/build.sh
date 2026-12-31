#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export BLOOD_CACHE_DIR="${THUNDER_CACHE:-${TMPDIR:-/tmp}/thunder-blood-$(id -u)-028}" XDG_CACHE_HOME="$PWD/.cache"
export TMPDIR="$PWD/.cache/tmp"
mkdir -p "$TMPDIR" "$BLOOD_CACHE_DIR" docs/play
BLOOD="${BLOOD:-$HOME/.blood/toolchains/v0.0.28/blood}"
if [ ! -x "$BLOOD" ]; then BLOOD=blood; fi
case "$("$BLOOD" --version)" in
  "blood 0.0.28 "*) ;;
  *) echo "Use the Blood 0.0.28 compiler." >&2; exit 1 ;;
esac
if [ "$(uname)" = Darwin ]; then
  export BLOOD_CC="${BLOOD_CC:-/opt/homebrew/opt/llvm@22/bin/clang}"
  export BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/opt/lld@22/bin/wasm-ld}"
fi
node tools/bindings.mjs
node tools/guide.mjs
cd sim
"$BLOOD" --db "$BLOOD_CACHE_DIR/store" build sim --emit cdylib --target wasm32-unknown-unknown -o ../docs/play/game.wasm
