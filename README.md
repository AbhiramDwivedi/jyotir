# Jyotir

Vedic (sidereal) astrology computed properly: birth charts from the Swiss Ephemeris with the Lahiri
ayanamsa, Vimshottari dashas, transits, yogas, readings drawn from cited classical rules, and
Ashtakoota marriage matching.

Jyotir runs in two places:

- **Website:** [kundli.agentic-engineering.work](https://kundli.agentic-engineering.work/), where
  every chart is computed in the browser.
- **MCP server for AI assistants:** `https://mcp.jyotir-ai.workers.dev/mcp`, free with a
  daily limit and no sign-in. Add it as a custom connector in Claude, a custom MCP server in ChatGPT
  or a custom connector in Grok. Setup, tools and limits are in [`packages/mcp`](packages/mcp); how
  a call reaches the engine is drawn in [`docs/mcp-architecture.md`](docs/mcp-architecture.md).

Birth details sent to the MCP server are used for one request and never stored. See the server's
[privacy policy](https://mcp.jyotir-ai.workers.dev/privacy) and
[terms](https://mcp.jyotir-ai.workers.dev/terms).

## Packages

| Package             | What it does                                               |
| ------------------- | ---------------------------------------------------------- |
| `packages/engine`   | Chart maths: positions, houses, vargas, dashas, strengths  |
| `packages/predict`  | Readings, yogas, transits and matching built on the engine |
| `packages/places`   | Offline birth-place search over GeoNames data              |
| `packages/tzdata`   | Historical time zones for birth times                      |
| `packages/swe-wasm` | The Swiss Ephemeris compiled to WebAssembly                |
| `packages/web`      | The website (Next.js, static export)                       |
| `packages/mcp`      | The MCP server on Cloudflare Workers                       |

## Development

```sh
pnpm install
pnpm test
```

## Licence

Code is under the GNU AGPL-3.0 ([`LICENSE`](LICENSE)), as the Swiss Ephemeris it uses requires.
Rule content, translations and place data have their own licences, listed in
[`LICENSE-CONTENT.md`](LICENSE-CONTENT.md). Readings describe tendencies from traditional texts; they
are not predictions or advice.

Security problems: see [`SECURITY.md`](SECURITY.md).
