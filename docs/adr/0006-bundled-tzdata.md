# ADR 0006: Bundled tzdata, not Intl

Status: Accepted

## Context

Historical birth times need correct historical offsets, including DST gaps and folds; browser Intl is inconsistent and does not expose fold/gap detail.

## Decision

packages/tzdata builds pinned IANA tables as one lazy file per zone; the engine does its own offset resolution and ambiguity detection.

## Consequences

Deterministic results across browsers; we own the update cadence and the size cost.
