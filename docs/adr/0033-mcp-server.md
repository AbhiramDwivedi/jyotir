# ADR 0033: MCP server for AI assistants

Status: Proposed

## Context

People already ask Claude, ChatGPT and Grok about their kundli, and the assistants answer from estimates. The engine could give them computed positions, dashas, transits and cited readings instead. All three assistants accept remote MCP servers over Streamable HTTP, so one server reaches them all. ADR 0001 keeps the website free of any backend, and that does not change.

## Decision

Add `packages/mcp`, a stateless MCP server that runs the same engine, deployed as a Cloudflare Worker beside (not instead of) the static site.

- Tools: `find_place`, `birth_chart`, `chart_reading` (one report topic per call), `yogas`, `transits`, `match_charts`. All read-only.
- Birth details arrive with each call, are used in memory and discarded. Nothing about a person is stored or logged; tool errors are logged by tool name only.
- The Worker loads the committed swe-wasm artifact as a precompiled module and reads the gazetteer and tzdata from its static assets, so the engine code is unchanged.
- A Durable Object keeps daily cost counters, overall and per hashed ChatGPT `openai/subject`, to cap spend while the service is free. Counts are wiped each UTC day.
- No LLM is called (ADR 0008 stands): the assistant calls the server, not the other way round.

## Consequences

- There is now a backend to operate, monitor and pay for (Workers Paid, since a chart needs more CPU than the free plan's 10 ms).
- AGPL-3.0 section 13 applies to the hosted server: its users must be offered the source, so the repository has to be public (or the source otherwise offered) before launch. The Swiss Ephemeris licence follows the same choice.
- Readings reach people through an assistant that may paraphrase them; the tool texts say they are tendencies from traditional texts, not predictions.
