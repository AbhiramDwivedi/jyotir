# ADR 0002: Self-compiled Swiss Ephemeris, Moshier asserted

Status: Accepted

## Context

Planetary positions need a trusted, reproducible ephemeris without shipping large data files.

## Decision

Compile the official Swiss Ephemeris 2.10.03 C (tag v2.10.03) sources to WASM with a pinned Emscripten (packages/swe-wasm). Use the built-in Moshier ephemeris and assert at runtime that no other source is in use. The Python oracle pins pyswisseph==2.10.3.2.

## Consequences

Small, deterministic WASM; accuracy bounded by Moshier; build needs emsdk (added in M1).
