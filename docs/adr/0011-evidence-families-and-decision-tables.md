# ADR 0011: Evidence families and decision tables

Status: Accepted

## Context

Single-rule verdicts ignore cancellation, contradiction and missing data.

## Decision

Facts feed rule matches, which are grouped into evidence families and resolved by decision tables into domain verdicts (including `mixed` and `insufficient`), then a report model. Table format is specified under docs/spec.

## Consequences

Contradictions and unknown birth time are explicit states; semantic fixtures can assert decision rows.
