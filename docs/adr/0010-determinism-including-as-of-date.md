# ADR 0010: Determinism including the as-of date

Status: Accepted

## Context

Time-dependent output (dashas, transits) silently changes if it reads the clock.

## Decision

The engine never reads the current time implicitly. The as-of date is an explicit input and is part of the fact fingerprint; facts are memoised per fingerprint.

## Consequences

Reproducible reports and tests; callers must supply the date.
