# @jyotir/mcp

The Jyotir engine as a remote MCP server for Claude, ChatGPT and Grok (ADR 0033). Stateless: birth details come in with each tool call and are never stored.

## Tools

| Tool            | What it returns                                                                                                                                                  | Quota cost |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `find_place`    | Coordinates and time zone for a place name                                                                                                                       | 0          |
| `birth_chart`   | Lagna, grahas, houses, navamsa, panchang, avakhada, Vimshottari periods                                                                                          | 1          |
| `chart_reading` | The website's reading for one topic (`overview`, `personality`, `career`, `wealth`, `health`, `education`, `marriage`, `children`, `mangal_dosha`, `placements`) | 2          |
| `yogas`         | Yogas present, with source                                                                                                                                       | 1          |
| `transits`      | Two-year gochar, Sade Sati and other Saturn periods                                                                                                              | 2          |
| `match_charts`  | Ashtakoota (36 gunas) with dosha exceptions                                                                                                                      | 2          |

## Run locally

```sh
pnpm --filter @jyotir/mcp dev      # copies data into public/, then wrangler dev on :8787
```

The endpoint is `http://localhost:8787/mcp`. Tests run with the rest of the suite (`pnpm test`).

## Deploy to Cloudflare

Needs a Cloudflare account on the Workers Paid plan ($5/month): a chart uses roughly 40 to 200 ms of CPU and the free plan stops at 10 ms.

From a terminal:

```sh
cd packages/mcp
npx wrangler login                 # opens the browser once
pnpm run cf-deploy                 # copies data, then wrangler deploy
```

Or with Workers Builds (deploys on every push): Cloudflare dashboard, Workers & Pages, Create, Import a repository, pick this repo, then set

- Root directory: `packages/mcp`
- Build command: `cd ../.. && pnpm install --frozen-lockfile && cd packages/mcp && node scripts/copy-assets.mjs`
- Deploy command: `npx wrangler deploy`
- Production branch: the branch that holds `packages/mcp` (until it is merged, `claude/mcp-cloudflare`), since a build of a branch without it fails with "root directory not found"

To serve it from your own domain, add a custom domain such as `mcp.kundli.agentic-engineering.work` under the Worker's Settings, Domains & Routes.

## Limits

`DAILY_GLOBAL_LIMIT` (default 5000) and `DAILY_SUBJECT_LIMIT` (default 30) in `wrangler.jsonc` cap the cost units spent per UTC day, overall and per ChatGPT user. Claude and Grok send no user id, so only the overall cap applies to them. Set either to `"0"` to turn it off.

## Directory listings

- **ChatGPT:** `listing/openai/` is the plugin package (`plugin.json`, `mcp.json`, logo, review test cases). Zip its contents (`cd listing/openai && zip -r ../jyotir-openai.zip .`) and upload it in OpenAI's plugin portal. For domain verification, set the token the portal gives you as the Worker variable `OPENAI_APPS_CHALLENGE`; the Worker serves it at `/.well-known/openai-apps-challenge`.
- **Claude:** submit the `/mcp` URL in the Connectors Directory portal (claude.ai/directory/manage). No package is needed.

Both listings point at `/privacy`, `/terms` and the repository's issues page, so the repository has to be public before you submit.

## Connect

- Claude: Settings, Connectors, Add custom connector, URL `https://<worker>/mcp`.
- ChatGPT: Settings, Apps, Advanced, developer mode on, then Create with the same URL.
- Grok: grok.com, Connectors, New connector, Custom.
