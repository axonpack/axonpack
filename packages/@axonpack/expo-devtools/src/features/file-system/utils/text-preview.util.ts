import { parseXml, type Language } from '@axonpack/react-pretty-print';

import { parseJsonValue, type JsonValue } from '../../../core/utils/json-tree.util';

/** How a text file is drawn: a tree for JSON and XML, highlighted code for the rest. */
export type TextPreview =
  | { kind: 'json'; value: JsonValue }
  | { kind: 'xml' }
  | { kind: 'code'; language: Language };

const EXTENSION_LANGUAGES: Record<string, Language> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  jsx: 'tsx',
  tsx: 'tsx',
  json: 'json',
  xml: 'xml',
  plist: 'xml',
  html: 'html',
  htm: 'html',
  svg: 'svg',
  css: 'css',
  md: 'markdown',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  yaml: 'yaml',
  yml: 'yaml',
  sql: 'sql',
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
}

/**
 * Picked by the file's extension. A file with none is a JSON tree when its text is a JSON object or
 * array, since apps often write JSON under a bare name. An extension always wins, so a `.txt` holding
 * JSON stays text. A JSON or XML file that will not parse is still shown, as highlighted text, since
 * a broken file is often the one being looked for.
 */
export function textPreviewFor(name: string, text: string): TextPreview {
  const language = EXTENSION_LANGUAGES[extensionOf(name)] ?? 'plain';
  // A dotfile such as `.env` has a dot, so it counts as named by type and is never sniffed.
  const sniffJson = !name.includes('.') && /^[{[]/.test(text.trimStart());
  if (language === 'json' || sniffJson) {
    const value = parseJsonValue(text);
    if (value !== undefined && typeof value === 'object' && value !== null) {
      return { kind: 'json', value };
    }
  }
  if (language === 'xml' && 'root' in parseXml(text)) return { kind: 'xml' };
  return { kind: 'code', language };
}
