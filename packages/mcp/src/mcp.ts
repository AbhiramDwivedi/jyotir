/**
 * A stateless MCP server over Streamable HTTP, on web-standard Request and Response so it runs
 * the same in a Cloudflare Worker, Node and tests. Every POST carries JSON-RPC and gets a JSON
 * reply; there are no sessions and no server-sent streams, which the spec allows.
 */
import { callTool, errorResult, TOOLS, type ToolDeps, type ToolResult } from './tools.js';

export const SERVER_INFO = {
  name: 'jyotir',
  title: 'Jyotir: Vedic birth charts',
  version: '0.5.0',
  websiteUrl: 'https://kundli.agentic-engineering.work/',
} as const;

const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'] as const;

export const INSTRUCTIONS = `Jyotir computes Vedic (sidereal, Lahiri) birth charts with the Swiss Ephemeris and reads them with cited classical rules. Prefer its numbers to your own estimates of planetary positions, dashas or transits.
Ask for date of birth, time (and how sure the person is of it) and place. Dates may be day-first or month-first when the order is clear (15/09/1982, 15 Sep 1982); if a date could be read both ways the tool says so, so ask the person which they meant and pass date_order. Times may be 24-hour or with AM or PM. Keep the defaults, the Lahiri ayanamsa and the mean node, unless the person asks for another ayanamsa or the true node; with another choice every reply carries a note that Jyotir's readings are verified on Lahiri, mean-node charts, so pass that on, and match_charts takes one ayanamsa and one node for both partners. The as_of date is shown with the birth place's time zone it is read in; when the person says today, pass their own date. Call birth_chart first, then chart_reading with topic "overview" and the topics the person cares about; transits for the current period; yogas; match_charts for marriage matching.
Each reply ends with a reasoning trace (JSON): the decision-table row behind every verdict and its inputs, the rules that decided each part with their planets, houses and verses, the rules that fired but were outranked or overridden by an exception, the dasha periods that bring a topic forward with the reasons for and against, and how many minutes of birth time would change the lagna, Moon or Sun. Ground your answer in it: keep its verdicts, explain them with the findings that decided them, mention an override or cancellation where one applies, and say when a point is fragile. birth_chart lists birth-time warnings (Lagna or Moon near an edge, Moon in gandanta, a time window that crosses an edge): pass them on, and where a field is marked ambiguous, give both values or ask for a closer birth time. Do not recompute positions, verdicts or periods, and do not add yogas, doshas or periods that the trace does not list. Pass trace "full" when you need the findings that did not decide or every period.
When a reply has an "Input read as" line, tell the person how their date or time was read. Readings describe tendencies drawn from traditional texts, not certainties; do not present health, money or relationship findings as predictions or advice. Never use a chart to predict death, serious illness or the timing of either, and never tell anyone to make a medical, legal or financial decision from a reading. Birth details are not stored by this server.`;

export interface Quota {
  /** null to allow the call, or the message to return as a tool error. */
  charge(tool: string, cost: number, subject: string | undefined): Promise<string | null>;
}

export interface McpOptions {
  readonly deps: ToolDeps;
  readonly quota?: Quota;
  /** False when this caller has sent too many requests lately; the request is then refused. */
  readonly rateLimit?: (request: Request) => Promise<boolean>;
  /** Called for unexpected failures; never given the arguments (they hold birth details). */
  readonly onError?: (tool: string, err: unknown) => void;
}

interface RpcRequest {
  readonly jsonrpc?: string;
  readonly id?: string | number | null;
  readonly method?: string;
  readonly params?: Record<string, unknown>;
}

type RpcResponse =
  | { jsonrpc: '2.0'; id: string | number | null; result: unknown }
  | { jsonrpc: '2.0'; id: string | number | null; error: { code: number; message: string } };

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, GET, OPTIONS, DELETE',
  'access-control-allow-headers':
    'content-type, accept, authorization, mcp-protocol-version, mcp-session-id',
  'access-control-expose-headers': 'mcp-session-id',
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS, ...extra },
  });

const rpcError = (id: RpcRequest['id'], code: number, message: string): RpcResponse => ({
  jsonrpc: '2.0',
  id: id ?? null,
  error: { code, message },
});

export const toolList = (): unknown[] =>
  TOOLS.map((t) => ({
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: { title: t.title, ...t.annotations },
  }));

/** The anonymous per-user id ChatGPT sends for rate limiting, when present. */
function subjectOf(params: Record<string, unknown> | undefined): string | undefined {
  const meta = params?._meta;
  if (typeof meta !== 'object' || meta === null) return undefined;
  const s = (meta as Record<string, unknown>)['openai/subject'];
  return typeof s === 'string' && s.length > 0 && s.length < 200 ? s : undefined;
}

/** Longest string argument and longest arguments object a tool call may carry. */
export const MAX_ARG_STRING = 300;
export const MAX_ARGS_JSON = 4_000;
/** Most tools/call requests one batch may carry. */
export const MAX_BATCH_CALLS = 5;
const ARGS_TOO_LONG = `Arguments are too long: keep each text field under ${String(MAX_ARG_STRING)} characters.`;

function argsWithinLimits(args: unknown): boolean {
  if (JSON.stringify(args).length > MAX_ARGS_JSON) return false;
  const ok = (v: unknown, depth: number): boolean => {
    if (depth > 4) return false;
    if (typeof v === 'string') return v.length <= MAX_ARG_STRING;
    if (Array.isArray(v)) return v.every((x) => ok(x, depth + 1));
    if (typeof v === 'object' && v !== null) return Object.values(v).every((x) => ok(x, depth + 1));
    return true;
  };
  return ok(args, 0);
}

async function dispatch(req: RpcRequest, opts: McpOptions): Promise<RpcResponse | null> {
  const id = req.id;
  if (typeof req.method !== 'string') return rpcError(id, -32600, 'Invalid request');
  const isNotification = id === undefined;
  switch (req.method) {
    case 'initialize': {
      const asked = req.params?.protocolVersion;
      const version = (PROTOCOLS as readonly unknown[]).includes(asked)
        ? (asked as string)
        : PROTOCOLS[0];
      return {
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          protocolVersion: version,
          capabilities: { tools: { listChanged: false } },
          serverInfo: SERVER_INFO,
          instructions: INSTRUCTIONS,
        },
      };
    }
    case 'ping':
      return isNotification ? null : { jsonrpc: '2.0', id: id ?? null, result: {} };
    case 'tools/list':
      return { jsonrpc: '2.0', id: id ?? null, result: { tools: toolList() } };
    case 'resources/list':
      return { jsonrpc: '2.0', id: id ?? null, result: { resources: [] } };
    case 'resources/templates/list':
      return { jsonrpc: '2.0', id: id ?? null, result: { resourceTemplates: [] } };
    case 'prompts/list':
      return { jsonrpc: '2.0', id: id ?? null, result: { prompts: [] } };
    case 'tools/call': {
      const name = req.params?.name;
      const args: unknown = req.params?.arguments ?? {};
      if (typeof name !== 'string') return rpcError(id, -32602, 'params.name is required');
      if (typeof args !== 'object' || args === null || Array.isArray(args)) {
        return rpcError(id, -32602, 'params.arguments must be an object');
      }
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return rpcError(id, -32602, `Unknown tool ${name}`);
      if (!argsWithinLimits(args)) {
        return { jsonrpc: '2.0', id: id ?? null, result: errorResult(ARGS_TOO_LONG) };
      }
      let result: ToolResult;
      const refused = opts.quota
        ? await opts.quota.charge(name, tool.cost, subjectOf(req.params))
        : null;
      if (refused !== null) result = errorResult(refused);
      else {
        try {
          result = await callTool(name, args as Record<string, unknown>, opts.deps);
        } catch (e) {
          opts.onError?.(name, e);
          result = errorResult(
            'The chart engine hit an internal error on this input. Please try again, or check the birth details.',
          );
        }
      }
      return { jsonrpc: '2.0', id: id ?? null, result };
    }
    default:
      if (req.method.startsWith('notifications/')) return null;
      return isNotification ? null : rpcError(id, -32601, `Method not found: ${req.method}`);
  }
}

/** Handles one HTTP request to the MCP endpoint. */
export async function handleMcp(request: Request, opts: McpOptions): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'POST') {
    // No server-initiated stream and no sessions to end.
    return new Response('Method not allowed', {
      status: 405,
      headers: { allow: 'POST, OPTIONS', ...CORS },
    });
  }
  if (opts.rateLimit && !(await opts.rateLimit(request))) {
    return json(
      rpcError(
        null,
        -32000,
        'Too many requests from this address. Please wait a minute and try again.',
      ),
      429,
      { 'retry-after': '60' },
    );
  }
  const len = Number(request.headers.get('content-length') ?? '0');
  if (len > 64_000) return json(rpcError(null, -32600, 'Request too large'), 413);
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 64_000) return json(rpcError(null, -32600, 'Request too large'), 413);
    body = JSON.parse(raw);
  } catch {
    return json(rpcError(null, -32700, 'Parse error'), 400);
  }
  if (Array.isArray(body)) {
    if (body.length === 0 || body.length > 20)
      return json(rpcError(null, -32600, 'Invalid batch'), 400);
    const calls = body.filter(
      (r) => typeof r === 'object' && r !== null && (r as RpcRequest).method === 'tools/call',
    ).length;
    if (calls > MAX_BATCH_CALLS)
      return json(
        rpcError(null, -32600, `At most ${String(MAX_BATCH_CALLS)} tool calls per batch`),
        400,
      );
    const out = (await Promise.all(body.map((r) => dispatch(r as RpcRequest, opts)))).filter(
      (r) => r !== null,
    );
    return out.length === 0 ? new Response(null, { status: 202, headers: CORS }) : json(out);
  }
  if (typeof body !== 'object' || body === null)
    return json(rpcError(null, -32600, 'Invalid request'), 400);
  const res = await dispatch(body, opts);
  return res === null ? new Response(null, { status: 202, headers: CORS }) : json(res);
}
