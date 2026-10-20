# ADR 0009: Versioned share and profile schemas

Status: Accepted

## Context

Shared links and saved people must keep working as the engine evolves.

## Decision

Share payloads and saved-profile records carry an explicit schema version, with migrations; round trips must yield identical facts.

## Consequences

Backward compatibility is a tested contract; schema changes need a migration.
