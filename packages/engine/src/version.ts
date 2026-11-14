/**
 * The engine's semantic version. The single source is "version" in packages/engine/package.json
 * (ADR 0014): a change to any computed value or a new fact set bumps MINOR there, a change that
 * alters no output bumps PATCH, and a change to the fixed conventions bumps MAJOR. The bundler
 * (vitest, the Next build and the worker) inlines the JSON, so nothing reads the file at run time.
 */
import pkg from '../package.json';

export const ENGINE_VERSION: string = pkg.version;
