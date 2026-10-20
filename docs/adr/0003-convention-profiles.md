# ADR 0003: Convention profiles

Status: Accepted

## Context

Jyotish has competing conventions (ayanamsa, node, houses, koota tables, mangal set). Scattering them as branches causes drift.

## Decision

Conventions live only in a profile object, first `north-indian@1`: Lahiri, mean node, whole-sign houses (Chalit for display), mangal set, koota tables and exceptions, sunrise definition, month naming, Vimshottari year (365.25 days, UTC arithmetic). There are no `if (north)` branches in code.

## Consequences

Adding a South Indian or KP profile is data, not a code fork; every output records its profile id.
