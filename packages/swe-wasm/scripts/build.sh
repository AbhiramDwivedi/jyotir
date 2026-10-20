#!/usr/bin/env bash
# Build the Swiss Ephemeris C library to WebAssembly (Moshier ephemeris only).
#
# Usage (from anywhere; git-bash on Windows or bash on Linux/macOS):
#   EMSDK=/path/to/emsdk bash packages/swe-wasm/scripts/build.sh
#
# Requirements:
#   - EMSDK points at an emsdk checkout with Emscripten 3.1.74 installed and activated:
#       git clone https://github.com/emscripten-core/emsdk.git
#       cd emsdk && ./emsdk install 3.1.74 && ./emsdk activate 3.1.74
#     (on Windows use emsdk.bat / emsdk.ps1 for install/activate). The script does not need
#     emsdk_env to be sourced: it finds emcc and the emsdk config under $EMSDK.
#   - curl, tar, gzip and sha256sum (or shasum).
#
# Output: packages/swe-wasm/artifact/{swe.mjs,swe.wasm,swe.d.mts,BUILD_INFO.json}
set -euo pipefail

SE_TAG="v2.10.03"
SE_VERSION_EXPECTED="2.10.03"
SE_URL="https://github.com/aloistr/swisseph/archive/refs/tags/${SE_TAG}.tar.gz"
# Recorded on first fetch, 2026-10-19. A mismatch aborts the build.
SE_SHA256="8c166796767a560691581575b6eb4b4383d849e542b16647dca2e0b127fb70b0"
EMSDK_VERSION_EXPECTED="3.1.74"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PKG_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BUILD_DIR="${SWE_BUILD_DIR:-${PKG_DIR}/.build}"
ARTIFACT_DIR="${PKG_DIR}/artifact"

die() { echo "build.sh: error: $*" >&2; exit 1; }

sha256_of() {
  if command -v sha256sum >/dev/null; then
    sha256sum "$1" | cut -d' ' -f1 | tr -d '*\\'
  elif command -v shasum >/dev/null; then
    shasum -a 256 "$1" | cut -d' ' -f1
  else
    die "need sha256sum or shasum"
  fi
}

# --- locate emcc ---------------------------------------------------------------------------
[ -n "${EMSDK:-}" ] || die "EMSDK is not set; install emsdk ${EMSDK_VERSION_EXPECTED} (see header) and export EMSDK"
[ -d "${EMSDK}" ] || die "EMSDK=${EMSDK} is not a directory"
export EM_CONFIG="${EM_CONFIG:-${EMSDK}/.emscripten}"
[ -f "${EM_CONFIG}" ] || die "no emsdk config at ${EM_CONFIG}; run 'emsdk activate ${EMSDK_VERSION_EXPECTED}'"
if [ -z "${EMSDK_PYTHON:-}" ]; then
  for p in "${EMSDK}"/python/*/python.exe "${EMSDK}"/python/*/bin/python3; do
    if [ -x "$p" ]; then export EMSDK_PYTHON="$p"; break; fi
  done
fi
EMCC="${EMSDK}/upstream/emscripten/emcc"
[ -x "${EMCC}" ] || die "emcc not found at ${EMCC}"
EMCC_VERSION="$("${EMCC}" --version | head -n1 | sed -E 's/.* ([0-9]+\.[0-9]+\.[0-9]+) .*/\1/')"
[ "${EMCC_VERSION}" = "${EMSDK_VERSION_EXPECTED}" ] \
  || die "emcc is ${EMCC_VERSION}, expected ${EMSDK_VERSION_EXPECTED}"

# --- fetch and verify source ---------------------------------------------------------------
mkdir -p "${BUILD_DIR}"
TARBALL="${BUILD_DIR}/swisseph-${SE_TAG}.tar.gz"
if [ ! -f "${TARBALL}" ]; then
  echo "Downloading ${SE_URL}"
  curl -fSL --retry 3 -o "${TARBALL}.part" "${SE_URL}"
  mv "${TARBALL}.part" "${TARBALL}"
fi
GOT_SHA="$(sha256_of "${TARBALL}")"
[ "${GOT_SHA}" = "${SE_SHA256}" ] || die "sha256 mismatch for ${TARBALL}: got ${GOT_SHA}, want ${SE_SHA256}"

SRC_PARENT="${BUILD_DIR}/src"
rm -rf "${SRC_PARENT}"
mkdir -p "${SRC_PARENT}"
tar -xzf "${TARBALL}" -C "${SRC_PARENT}"
SRC="${SRC_PARENT}/swisseph-${SE_TAG#v}"
[ -f "${SRC}/sweph.h" ] || die "unexpected archive layout under ${SRC_PARENT}"
grep -q "define SE_VERSION *\"${SE_VERSION_EXPECTED}\"" "${SRC}/sweph.h" \
  || die "sweph.h does not declare SE_VERSION ${SE_VERSION_EXPECTED}"

# --- compile -------------------------------------------------------------------------------
# Only the translation units the exported functions need. swejpl.c is required by sweph.c's
# ephemeris dispatch even though JPL files are never used (no data files are shipped).
SOURCES=(swedate.c swehouse.c swejpl.c swemmoon.c swemplan.c sweph.c swephlib.c swecl.c)

EXPORTED_FUNCTIONS='_swe_version,_swe_julday,_swe_revjul,_swe_deltat,_swe_calc_ut,_swe_houses_ex,_swe_set_sid_mode,_swe_get_ayanamsa_ex_ut,_swe_rise_trans,_swe_solcross_ut,_swe_mooncross_ut,_swe_get_planet_name,_swe_close,_malloc,_free'
EXPORTED_RUNTIME_METHODS='HEAPF64,HEAP32,UTF8ToString'

# Flags recorded verbatim in BUILD_INFO.json (no local paths).
FLAGS=(
  -O2 -g0
  -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createSweModule
  -sENVIRONMENT=web,worker,node
  -sALLOW_MEMORY_GROWTH=1
  -sFILESYSTEM=0
  -sINCOMING_MODULE_JS_API=locateFile,wasmBinary
  "-sEXPORTED_FUNCTIONS=${EXPORTED_FUNCTIONS}"
  "-sEXPORTED_RUNTIME_METHODS=${EXPORTED_RUNTIME_METHODS}"
)

mkdir -p "${ARTIFACT_DIR}"
rm -f "${ARTIFACT_DIR}/swe.mjs" "${ARTIFACT_DIR}/swe.wasm"
(
  cd "${SRC}"
  "${EMCC}" "${FLAGS[@]}" "--js-library=${SCRIPT_DIR}/no_fs.js" \
    "-ffile-prefix-map=${SRC}=swisseph" "-ffile-prefix-map=${PKG_DIR}=swe-wasm" \
    "${SOURCES[@]}" -o "${ARTIFACT_DIR}/swe.mjs"
)
[ -s "${ARTIFACT_DIR}/swe.wasm" ] || die "emcc produced no swe.wasm"
[ -s "${ARTIFACT_DIR}/swe.mjs" ] || die "emcc produced no swe.mjs"
# Fail if a local path leaked into the artifacts.
if grep -a -q -F "${SRC}" "${ARTIFACT_DIR}/swe.wasm" "${ARTIFACT_DIR}/swe.mjs"; then
  die "local source path leaked into artifacts"
fi

# --- typings for the glue --------------------------------------------------------------------
cat > "${ARTIFACT_DIR}/swe.d.mts" <<'EOF'
// Generated by scripts/build.sh. Typings for the Emscripten ES module glue (swe.mjs).
export interface SweModule {
  readonly HEAPF64: Float64Array;
  readonly HEAP32: Int32Array;
  UTF8ToString(ptr: number, maxBytesToRead?: number): string;
  _malloc(size: number): number;
  _free(ptr: number): void;
  _swe_version(buf: number): number;
  _swe_julday(year: number, month: number, day: number, hour: number, gregflag: number): number;
  _swe_revjul(jd: number, gregflag: number, y: number, m: number, d: number, ut: number): void;
  _swe_deltat(jd: number): number;
  _swe_calc_ut(jdUt: number, ipl: number, iflag: number, xx: number, serr: number): number;
  _swe_houses_ex(jdUt: number, iflag: number, lat: number, lon: number, hsys: number, cusps: number, ascmc: number): number;
  _swe_set_sid_mode(sidMode: number, t0: number, ayanT0: number): void;
  _swe_get_ayanamsa_ex_ut(jdUt: number, iflag: number, daya: number, serr: number): number;
  _swe_rise_trans(jdUt: number, ipl: number, starname: number, epheflag: number, rsmi: number, geopos: number, atpress: number, attemp: number, tret: number, serr: number): number;
  _swe_solcross_ut(x2cross: number, jdUt: number, flag: number, serr: number): number;
  _swe_mooncross_ut(x2cross: number, jdUt: number, flag: number, serr: number): number;
  _swe_get_planet_name(ipl: number, buf: number): number;
  _swe_close(): void;
}
export interface SweModuleOptions {
  locateFile?: (path: string, prefix: string) => string;
  wasmBinary?: ArrayBuffer | Uint8Array;
}
declare function createSweModule(options?: SweModuleOptions): Promise<SweModule>;
export default createSweModule;
EOF

# --- BUILD_INFO.json -----------------------------------------------------------------------
WASM_SHA="$(sha256_of "${ARTIFACT_DIR}/swe.wasm")"
GLUE_SHA="$(sha256_of "${ARTIFACT_DIR}/swe.mjs")"
WASM_GZ="$(gzip -9 -n -c "${ARTIFACT_DIR}/swe.wasm" | wc -c | tr -d ' ')"
GLUE_GZ="$(gzip -9 -n -c "${ARTIFACT_DIR}/swe.mjs" | wc -c | tr -d ' ')"
json_list() { local first=1; printf '['; for f in "$@"; do
  [ $first -eq 1 ] || printf ', '; first=0
  printf '"%s"' "${f//\"/\\\"}"; done; printf ']'; }
cat > "${ARTIFACT_DIR}/BUILD_INFO.json" <<EOF
{
  "seVersion": "${SE_VERSION_EXPECTED}",
  "seTag": "${SE_TAG}",
  "sourceUrl": "${SE_URL}",
  "sourceSha256": "${SE_SHA256}",
  "emsdkVersion": "${EMCC_VERSION}",
  "sources": $(json_list "${SOURCES[@]}"),
  "flags": $(json_list "${FLAGS[@]}" "--js-library=scripts/no_fs.js" "-ffile-prefix-map=<src>=swisseph" "-ffile-prefix-map=<pkg>=swe-wasm"),
  "artifactSha256": { "swe.wasm": "${WASM_SHA}", "swe.mjs": "${GLUE_SHA}" },
  "gzipBytes": { "swe.wasm": ${WASM_GZ}, "swe.mjs": ${GLUE_GZ}, "total": $((WASM_GZ + GLUE_GZ)) }
}
EOF
echo "Built ${ARTIFACT_DIR}/swe.wasm (${WASM_GZ} B gz) and swe.mjs (${GLUE_GZ} B gz)"
