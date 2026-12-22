import { FENCE_ALIASES } from '../constants/fence-alias.const';

type Pretty = typeof import('@axonpack/react-pretty-print');
type Themes = typeof import('@axonpack/react-pretty-print/themes');

/**
 * The highlighter is an optional peer. A `require` inside try/catch is how Metro and web bundlers
 * treat a dependency that may be missing: the first render highlights with no flash, and an app
 * without the package gets plain code and no error.
 */
let pretty: Pretty | undefined;
let themes: Themes | undefined;
try {
  pretty = require('@axonpack/react-pretty-print');
  themes = require('@axonpack/react-pretty-print/themes');
} catch {}

export const highlighter =
  pretty && themes
    ? {
        CodeHighlight: pretty.CodeHighlight,
        languages: pretty.SUPPORTED_LANGUAGES as string[],
        light: themes.LIGHT_THEME,
        dark: themes.DARK_THEME,
      }
    : undefined;

/** The highlighter language for a fence's info string. Anything unknown is `plain`. */
export function fenceLanguage(languages: string[], lang?: string) {
  const name = lang?.toLowerCase() ?? '';
  const mapped = FENCE_ALIASES[name] ?? name;
  return (languages.includes(mapped) ? mapped : 'plain') as never;
}
