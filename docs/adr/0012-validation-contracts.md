# ADR 0012: Validation contracts

Status: Accepted

## Context

Different kinds of tests prove different things and must not be conflated.

## Decision

Four validation kinds (V1-V4, plan section 8) are kept separate. Differential tests against reference/python are fidelity tests for ported features only and never count as correctness evidence; correctness tests use independent facts.

## Consequences

Test suites declare which contract they satisfy; fixtures are grouped by contract.
