import { Fragment, type ReactNode } from 'react';
import { t, type MessageKey } from '.';

/**
 * A message with simple tags, e.g. "Place data © <geo>GeoNames</geo>, <lic>CC BY 4.0</lic>":
 * each `<name>text</name>` is rendered by `tags[name](text)`, so links stay inside one
 * translatable sentence. Tags do not nest.
 */
export function rich(
  key: MessageKey,
  tags: Readonly<Record<string, (text: string) => ReactNode>>,
  vars?: Readonly<Record<string, string | number>>,
): ReactNode {
  const msg = t(key, vars);
  const parts: ReactNode[] = [];
  const re = /<(\w+)>(.*?)<\/\1>/g;
  let last = 0;
  let i = 0;
  for (let m = re.exec(msg); m !== null; m = re.exec(msg)) {
    parts.push(msg.slice(last, m.index));
    const render = tags[m[1] ?? ''];
    parts.push(<Fragment key={i++}>{render ? render(m[2] ?? '') : (m[2] ?? '')}</Fragment>);
    last = m.index + m[0].length;
  }
  parts.push(msg.slice(last));
  return <>{parts}</>;
}
