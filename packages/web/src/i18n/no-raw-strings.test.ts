/**
 * i18n lint: user-facing text in components must come from en.json via t(). A TypeScript-AST
 * heuristic over every component and page: JSX text with letters, string-literal JSX
 * children, and string literals in text-bearing attributes (aria-label, title, placeholder,
 * alt, label, hint...) are flagged unless allowlisted (proper nouns and non-language tokens).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import en from './en.json';
import { t, tn } from '.';

const SRC = join(import.meta.dirname, '..');
const TEXT_ATTRS = new Set([
  'aria-label',
  'aria-description',
  'title',
  'placeholder',
  'alt',
  'label',
  'hint',
  'message',
  'caption',
  'submitLabel',
]);
/** Proper nouns and tokens that are not language (placeholders show formats). */
const ALLOW = new Set([
  'Jyotir',
  'Asia/Kolkata',
  '+05:30',
  '25.45',
  '81.85',
  'Asc',
  '—',
  '–',
  '·',
  '→',
  '/',
  ':',
]);
const LETTERS = /[A-Za-z]{2,}|\p{Script=Devanagari}{2,}/u;

const walk = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

export function rawStrings(file: string, text: string): string[] {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const out: string[] = [];
  const flag = (node: ts.Node, s: string): void => {
    const v = s.trim();
    if (v === '' || ALLOW.has(v) || !LETTERS.test(v)) return;
    const { line } = sf.getLineAndCharacterOfPosition(node.getStart());
    out.push(`${relative(SRC, file)}:${String(line + 1)} ${JSON.stringify(v)}`);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node)) flag(node, node.text);
    else if (
      ts.isJsxExpression(node) &&
      node.expression &&
      (ts.isStringLiteral(node.expression) ||
        ts.isNoSubstitutionTemplateLiteral(node.expression)) &&
      !ts.isJsxAttribute(node.parent)
    )
      flag(node, node.expression.text);
    else if (ts.isJsxAttribute(node) && TEXT_ATTRS.has(node.name.getText(sf))) {
      const init = node.initializer;
      if (init && ts.isStringLiteral(init)) flag(node, init.text);
      else if (
        init &&
        ts.isJsxExpression(init) &&
        init.expression &&
        (ts.isStringLiteral(init.expression) || ts.isNoSubstitutionTemplateLiteral(init.expression))
      )
        flag(node, init.expression.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return out;
}

describe('i18n', () => {
  it('components and pages have no raw user-facing strings', () => {
    const files = [...walk(join(SRC, 'components')), ...walk(join(SRC, 'app'))].filter(
      (f) => f.endsWith('.tsx') && !f.endsWith('.test.tsx'),
    );
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((f) => rawStrings(f, readFileSync(f, 'utf8')));
    expect(found).toEqual([]);
  });

  it('the heuristic catches JSX text, literal children and text attributes', () => {
    const src =
      'const A = () => <div title="Hello there" data-x="ok">Some text{"more words"}<b>Jyotir</b>' +
      '<input placeholder="Asia/Kolkata" /></div>;';
    expect(rawStrings(join(SRC, 'x.tsx'), src).map((s) => s.split(' ').slice(1).join(' '))).toEqual(
      ['"Hello there"', '"Some text"', '"more words"'],
    );
  });

  it('t() fills placeholders and every message is a non-empty string', () => {
    expect(t('form.nearest.use', { tz: 'Asia/Kolkata' })).toBe('Use Asia/Kolkata');
    expect(tn('people.count', 1)).toBe('1 person saved in this browser.');
    expect(tn('people.count', 3)).toBe('3 people saved in this browser.');
    for (const [k, v] of Object.entries(en)) expect(v.trim().length, k).toBeGreaterThan(0);
  });
});
