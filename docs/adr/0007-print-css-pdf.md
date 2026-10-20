# ADR 0007: Print-CSS PDF

Status: Accepted

## Context

Users need PDF output without a server or a heavy client PDF library.

## Decision

Produce PDFs via print CSS and the browser's print-to-PDF, with a print-specific stylesheet and an Android print check.

## Consequences

No PDF dependency in the bundle; layout fidelity depends on browser print engines.
