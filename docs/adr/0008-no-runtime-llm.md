# ADR 0008: No runtime LLM

Status: Accepted

## Context

Reports must be reproducible, auditable and private.

## Decision

No LLM is called at runtime. All report text comes from reviewed content catalogs. An optional bring-your-own-key AI feature may be considered later as a separate, opt-in decision.

## Consequences

Deterministic, offline, auditable output; less free-form prose.
