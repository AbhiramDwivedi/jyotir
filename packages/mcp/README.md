# @jyotir/mcp

The Jyotir engine as a remote MCP server for Claude, ChatGPT and Grok (ADR 0033). Stateless: birth details come in with each tool call and are never stored.

The request and deploy paths are drawn in [`docs/mcp-architecture.md`](../../docs/mcp-architecture.md).

## Tools

| Tool            | What it returns                                                                                                                                                  | Quota cost |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| `find_place`    | Coordinates and time zone for a place name                                                                                                                       | 0          |
| `birth_chart`   | Lagna, grahas, houses, navamsa, panchang, avakhada, Vimshottari periods                                                                                          | 1          |
| `chart_reading` | The website's reading for one topic (`overview`, `personality`, `career`, `wealth`, `health`, `education`, `marriage`, `children`, `mangal_dosha`, `placements`) | 2          |
| `yogas`         | Yogas present, with source                                                                                                                                       | 1          |
| `transits`      | Two years of gochar from `as_of`, Sade Sati and other Saturn periods                                                                                             | 2          |
| `match_charts`  | Ashtakoota (36 gunas) with dosha exceptions                                                                                                                      | 2          |

## Dates, times and as_of

- `date` and `as_of` take YYYY-MM-DD, day-month-year or month-day-year with `/`, `-` or `.`, or a written month (`15 Sep 1982`, `September 15, 1982`). When the first two numbers could both be a month (`05/06/1990`), the call is refused with both readings named, unless `date_order` (`DMY` or `MDY`) says which was meant. Two-digit years are refused.
- `time` takes 24-hour `HH:MM` (or `H:MM`), with optional seconds, or 12-hour with AM or PM (`10:10 AM`, `9pm`).
- When a date or time was not in the canonical form, the reply says how it was read ("Input read as: ...").
- `as_of` defaults to today in the birth place's time zone; when the person says today, pass their own date. If the birth is on or after `as_of` (a birth today or tomorrow), the running periods are read at the birth moment instead of failing with `ASOF_BEFORE_BIRTH`, and the reply says "(at the birth moment)". A given `as_of` before the birth date is refused with a plain message.
- Dasha and transit dates are printed on the birth place's calendar.

## Conventions options

`node` is `mean` by default, or `true`. `ayanamsa` is `lahiri` (Chitrapaksha) by default, or `raman`, `krishnamurti` (KP) or `yukteshwar`. With a non-default choice, the text of every tool (`birth_chart`, `chart_reading`, `yogas`, `transits`, `match_charts`) names it and adds: "Jyotir's readings are verified on Lahiri, mean-node charts." The reasoning trace carries the same in `conventions` (or `conventionsUsed` on `chart_reading`), from the chart's provenance; `transits` has no `trace` option and ends with a trace holding only these conventions. `match_charts` uses one ayanamsa and one node for both partners, given at the top level or for a partner; two different choices in one call are refused.

`as_of` dates are printed with the zone they are read in, e.g. "read on 2026-12-12 (Asia/Kolkata)".

## Reasoning trace

`birth_chart`, `chart_reading`, `yogas` and `match_charts` end their text with a JSON block, `## Reasoning trace (jyotir-trace@1)`. Every reply is one text block with no `structuredContent`: Claude gives the model only `structuredContent` when a reply has it and ChatGPT gives the model both, so a single text block is the one layout every client passes to the model once. The trace gives the model the evidence behind the prose so that two models reading the same chart reach the same verdicts:

- `conventions`: ayanamsa, ephemeris, house system, nodes, dasha system, engine version.
- `warnings` (on `birth_chart`, also in its text under "Birth-time checks"): Lagna near a sign edge (under 30 minutes), navamsa lagna near an edge (under 15 minutes), Moon within a degree of a sign or nakshatra edge, Moon in gandanta, and every Lagna, Moon or navamsa change inside a given `time_plus_minus_minutes` window.
- `ambiguous` flags on every chart field (`lagna`, each graha's sign, nakshatra, pada, navamsa, house, dignity, retrograde, each running dasha, each domain verdict): true when the given birth-time window crosses a boundary of that field. `birthTime.changes` lists what changes inside the window and when.
- `reading` (on `chart_reading`): that readings are tendencies from classical texts, and whether the content has been reviewed. The text itself carries no review banner.
- `sensitivity`: how many minutes of birth-time error would move the Lagna, Moon or Sun across a sign, nakshatra or navamsa edge, with `fragile` under 15 minutes.
- `domain` (or `overview`): the verdict, the decision-table row that fired (`row`, `when`, its principle and verses) and its inputs, then each family's findings: rule id, `role` (`decided`, `lower-rung`, `overridden` with the exception that overrode it, `counted-elsewhere`, `modifier`), rung, direction, grahas, facts and source verse.
- `periods`: the dasha periods that bring the domain forward, with the reasons for and against and the houses the lord rules.
- `grahas`, `lagna`, `yogakarakas`: dignity, lordships, functional nature, shadbala, conjunctions and aspects.
- `yogas.present`, `mangalDosha` (classical BPHS 80.47 apart from the popular reckoning), and the koota scores for a match.

The `trace` argument sets how much: `compact` (default; what decided each verdict and periods for the next ten years), `full` (every finding, every period, the yogas checked and absent) or `none` (text only). A compact career reading adds about 8 KB; `full` about 25 KB. The trace re-runs the evaluation the reading runs, so its verdicts always match the prose. `transits` has no trace yet.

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
- ChatGPT: Plugins, Add, Add custom MCP server, the same URL, No authentication.
- Grok: grok.com, Connectors, New connector, Custom.
