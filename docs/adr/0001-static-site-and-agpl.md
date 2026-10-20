# ADR 0001: Static site and AGPL licence

Status: Accepted

## Context

The product must run with no server and no accounts, and its source must stay open to users of the hosted site.

## Decision

Ship a static export (Next.js) with all computation client-side. License the code under AGPL-3.0; content catalogs and translations are CC BY-SA 4.0 (see LICENSE-CONTENT.md).

## Consequences

No backend to operate or secure; network-use copyleft keeps hosted forks open.
