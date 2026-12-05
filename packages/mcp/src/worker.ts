/**
 * Cloudflare Worker entry: POST /mcp is the MCP endpoint; everything else is static assets
 * (the landing page and the gazetteer and tzdata files the engine reads). Composition root:
 * the only module that knows about Workers, WASM modules and Durable Objects.
 */
import { DurableObject } from 'cloudflare:workers';
import { createPlaceSearch } from '@jyotir/places';
import { createJyotishWorkerApi, type JyotishWorkerApi } from '@jyotir/predict/src/api';
import { loadSwe } from '@jyotir/swe-wasm';
import { createZoneLoader } from '@jyotir/tzdata';
import sweWasm from '../../swe-wasm/artifact/swe.wasm';
import { handleMcp, type Quota } from './mcp.js';

export interface Env {
  readonly ASSETS: Fetcher;
  readonly QUOTA?: DurableObjectNamespace<QuotaCounter>;
  /** Cost units all users together may spend per UTC day. "0" turns the limit off. */
  readonly DAILY_GLOBAL_LIMIT?: string;
  /** Cost units one ChatGPT user (openai/subject) may spend per UTC day. "0" turns it off. */
  readonly DAILY_SUBJECT_LIMIT?: string;
  /** Per-address burst limit on /mcp (Workers rate limiting binding). */
  readonly RATE_LIMIT?: RateLimiter;
  /** Token OpenAI's plugin portal asks to find at /.well-known/openai-apps-challenge. */
  readonly OPENAI_APPS_CHALLENGE?: string;
}

/** The Workers rate limiting binding, typed here so the build does not depend on its version. */
interface RateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

const assetText =
  (env: Env, dir: string) =>
  async (rel: string): Promise<string> => {
    if (rel.includes('..')) throw new Error(`bad path ${rel}`);
    const res = await env.ASSETS.fetch(new Request(`https://assets.invalid/data/${dir}/${rel}`));
    if (!res.ok) throw new Error(`HTTP ${String(res.status)} for ${dir}/${rel}`);
    return res.text();
  };

/**
 * Workers refuse to compile WASM from bytes, so the module comes in precompiled and the
 * Emscripten glue's WebAssembly.instantiate(bytes) is answered with it for the one load.
 */
async function loadSweInWorker(): Promise<Awaited<ReturnType<typeof loadSwe>>> {
  const wa = WebAssembly as unknown as {
    instantiate: (src: unknown, imports?: WebAssembly.Imports) => Promise<unknown>;
  };
  const original = wa.instantiate;
  // workerd exposes a Node-like `process`, which would send the glue down its Node path.
  // Its worker path reads self.location, which a Worker does not have.
  const g = globalThis as { process?: unknown; location?: unknown };
  const proc = g.process;
  const loc = g.location;
  g.process = undefined;
  g.location ??= { href: 'https://worker.invalid/' };
  wa.instantiate = async (src, imports) => {
    if (src instanceof WebAssembly.Module) return original.call(WebAssembly, src, imports);
    const instance = await WebAssembly.instantiate(sweWasm, imports);
    return { instance, module: sweWasm };
  };
  try {
    return await loadSwe({ wasmBinary: new Uint8Array(8), locateFile: () => 'swe.wasm' });
  } finally {
    wa.instantiate = original;
    g.process = proc;
    g.location = loc;
  }
}

let api: Promise<JyotishWorkerApi> | undefined;
const apiFor = (env: Env): Promise<JyotishWorkerApi> =>
  (api ??= loadSweInWorker().then((swe) =>
    createJyotishWorkerApi({ swe, loader: createZoneLoader(assetText(env, 'tzdata')) }),
  )).catch((e: unknown) => {
    api = undefined; // let the next request retry a failed load
    throw e;
  });

let places: ReturnType<typeof createPlaceSearch> | undefined;

const limit = (v: string | undefined, dflt: number): number => {
  const n = Number(v);
  return v === undefined || !Number.isFinite(n) || n < 0 ? dflt : n;
};

async function sha256(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)]
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const OVER_LIMIT =
  'Jyotir has reached its free daily limit. Please try again after midnight UTC. The same charts are free in the browser at https://kundli.agentic-engineering.work/ in the meantime.';

function quotaFor(env: Env): Quota | undefined {
  const ns = env.QUOTA;
  if (ns === undefined) return undefined;
  const globalLimit = limit(env.DAILY_GLOBAL_LIMIT, 5000);
  const subjectLimit = limit(env.DAILY_SUBJECT_LIMIT, 30);
  return {
    async charge(_tool, cost, subject) {
      if (cost === 0) return null;
      const day = new Date().toISOString().slice(0, 10);
      const stub = ns.get(ns.idFromName('global'));
      const who = subject === undefined ? undefined : await sha256(subject);
      const ok = await stub.charge(day, cost, who, globalLimit, subjectLimit);
      return ok ? null : OVER_LIMIT;
    },
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/mcp' || url.pathname === '/mcp/') {
      places ??= createPlaceSearch(assetText(env, 'places'));
      const quota = quotaFor(env);
      return handleMcp(request, {
        deps: { api: () => apiFor(env), places },
        ...(quota ? { quota } : {}),
        rateLimit: async (req) => {
          if (!env.RATE_LIMIT) return true;
          const key = req.headers.get('cf-connecting-ip') ?? 'unknown';
          try {
            return (await env.RATE_LIMIT.limit({ key })).success;
          } catch {
            return true;
          }
        },
        onError: (tool, err) => {
          // The tool name and error class only: messages can echo inputs, which carry birth details.
          console.error(`tool ${tool} failed: ${err instanceof Error ? err.name : typeof err}`);
        },
      });
    }
    if (url.pathname === '/.well-known/openai-apps-challenge') {
      const token = env.OPENAI_APPS_CHALLENGE?.trim();
      return token
        ? new Response(token, { headers: { 'content-type': 'text/plain; charset=utf-8' } })
        : new Response('Not found', { status: 404 });
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

/**
 * Daily usage counters: one total for everyone and one per hashed ChatGPT user id. Only counts
 * are kept, never birth details, and the previous day's counts are wiped when a new day starts.
 */
export class QuotaCounter extends DurableObject {
  async charge(
    day: string,
    cost: number,
    subject: string | undefined,
    globalLimit: number,
    subjectLimit: number,
  ): Promise<boolean> {
    const store = this.ctx.storage;
    if ((await store.get<string>('day')) !== day) {
      await store.deleteAll();
      await store.put('day', day);
    }
    const g = (await store.get<number>('global')) ?? 0;
    if (globalLimit > 0 && g + cost > globalLimit) return false;
    if (subject !== undefined && subjectLimit > 0) {
      const key = `s:${subject}`;
      const s = (await store.get<number>(key)) ?? 0;
      if (s + cost > subjectLimit) return false;
      await store.put(key, s + cost);
    }
    await store.put('global', g + cost);
    return true;
  }
}
