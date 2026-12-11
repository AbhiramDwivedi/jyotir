/** The yoga part of the reasoning trace: the yogas present, and at 'full' the ones checked and absent. */
import type { YogaFinding, YogaReport } from '../yogas/index.js';
import type { TraceDetail, YogasTrace, YogaTrace } from './types.js';

function yoga(y: YogaFinding, timeDependent: boolean): YogaTrace {
  return {
    yoga: y.id,
    name: y.name,
    frame: y.frame,
    tradition: y.tradition,
    grahas: [...y.grahas],
    houses: [...y.houses],
    via: [...y.via],
    source: `${y.source.text} ${y.source.locator}`,
    ...(timeDependent ? { timeDependent: true as const } : {}),
  };
}

export function yogasTrace(r: YogaReport, detail: TraceDetail = 'compact'): YogasTrace {
  const present = [
    ...r.found.map((y) => yoga(y, false)),
    ...r.timeDependent.map((y) => yoga(y, true)),
  ];
  const presentIds = new Set(present.map((y) => y.yoga));
  const absent = r.checked.map((c) => c.definition.id).filter((id) => !presentIds.has(id));
  return {
    present,
    ...(detail === 'full' ? { absent } : {}),
    checked: r.checked.length,
  };
}
