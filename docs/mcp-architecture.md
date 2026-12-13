# How Jyotir is served over MCP

Jyotir's MCP server is one stateless Cloudflare Worker, `packages/mcp`, that runs the same engine
and rule tables as the website. AI assistants call it at `https://mcp.jyotir-ai.workers.dev/mcp`.
The decision is recorded in [ADR 0033](adr/0033-mcp-server.md); setup, tools and limits are in
[`packages/mcp/README.md`](../packages/mcp/README.md).

## Request path

```mermaid
flowchart LR
  subgraph Clients["AI assistants"]
    Claude["Claude<br/>custom connector"]
    ChatGPT["ChatGPT<br/>custom MCP server"]
    Grok["Grok<br/>custom connector"]
  end

  Clients -->|"HTTPS POST /mcp<br/>JSON-RPC (Streamable HTTP)"| Entry

  subgraph Worker["Cloudflare Worker: packages/mcp"]
    Entry["worker.ts<br/>fetch handler"]
    Burst["Burst limit<br/>Workers rate limiting binding,<br/>300 requests a minute per client address"]
    Handler["mcp.ts<br/>JSON-RPC handler: initialize, tools/list, tools/call<br/>64 KB body, 5 tool calls per batch, short arguments"]
    Quota[("QuotaCounter<br/>Durable Object:<br/>daily cost units, overall and<br/>per hashed ChatGPT user id")]
    Tools["tools.ts<br/>find_place, birth_chart, chart_reading,<br/>yogas, transits, match_charts"]
    Format["format.ts + trace.ts<br/>one text block:<br/>reading, then jyotir-trace@1 JSON"]
    Assets[("Static assets<br/>places gazetteer, tzdata,<br/>landing, privacy and terms pages")]

    Entry --> Burst --> Handler
    Handler -->|"tools/call"| Quota
    Handler --> Tools
    Tools --> Format
  end

  subgraph Engine["Engine packages (shared with the website)"]
    Predict["@jyotir/predict<br/>readings, yogas, transits, matching"]
    Core["@jyotir/engine<br/>positions, houses, vargas, dashas"]
    Swe["@jyotir/swe-wasm<br/>Swiss Ephemeris as WebAssembly,<br/>loaded as a precompiled module"]
    Places["@jyotir/places<br/>birth-place search"]
    Tz["@jyotir/tzdata<br/>historical time zones"]
  end

  Tools --> Predict --> Core --> Swe
  Tools --> Places
  Predict --> Tz
  Places -->|"reads shards"| Assets
  Tz -->|"reads zones"| Assets

  Format -->|"JSON-RPC result"| Clients
```

- Birth details come in with each call, are used in memory and are discarded. Nothing about a
  person is stored, and errors are logged by tool name only.
- The quota counter keeps only counts, never birth details, and starts afresh each UTC day.
  `find_place` costs nothing; the other tools cost 1 or 2 units (see the package README).
- Workers cannot compile WebAssembly at runtime, so `worker.ts` hands the Swiss Ephemeris glue a
  module that was compiled at deploy time.
- No language model is called (ADR 0008): the assistant calls Jyotir, not the other way round.
- `GET /` and the other paths serve the static landing, privacy and terms pages.

## Deploy path

```mermaid
flowchart LR
  PR["Pull request<br/>to main"] -->|"merge"| Main["main branch<br/>on GitHub"]
  Main -->|"push triggers"| Build["Cloudflare Workers Builds<br/>root: packages/mcp"]
  Build -->|"pnpm install, then<br/>scripts/copy-assets.mjs"| Bundle["Worker bundle<br/>+ public/ assets"]
  Bundle -->|"npx wrangler deploy<br/>(wrangler.jsonc)"| Live["Worker live at<br/>mcp.jyotir-ai.workers.dev"]
```

Every merge to `main` deploys the Worker, so a change to `packages/mcp` or to any engine package
it imports reaches the live server as soon as it merges. Builds for other branches are turned off.
The website is built and hosted separately as a static export and calls no server.
