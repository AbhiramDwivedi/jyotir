/**
 * The site's base path seen from a script URL path: everything before '/_next/'
 * ('/horoscope/_next/static/x.js' -> '/horoscope'; '/_next/...' -> '').
 */
export function siteBase(scriptPath: string): string {
  const i = scriptPath.indexOf('/_next/');
  return i < 0 ? '' : scriptPath.slice(0, i);
}
