# ADR 0004: Rules as code, content as data

Status: Accepted

## Context

Predictive rules need provenance and review, while prose needs editing without touching logic.

## Decision

Rule logic is typed TypeScript in packages/predict; user-facing text and sources live in content catalogs (data files) keyed by rule id, each rule carrying full provenance.

## Consequences

Content can be linted, translated and licensed (CC BY-SA 4.0) separately from code.
