# ADR 0005: Offline GeoNames gazetteer

Status: Accepted

## Context

Place lookup must work without a runtime geocoding service and without sending user input anywhere.

## Decision

Bundle a GeoNames-derived gazetteer, sharded and lazily loaded by the web package; no online geocoder.

## Consequences

Privacy-preserving and offline-capable; bundle size and data currency are managed at build time.
