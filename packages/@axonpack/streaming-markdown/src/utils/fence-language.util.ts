import { SUPPORTED_LANGUAGES, type Language } from '@axonpack/react-pretty-print';

import { FENCE_ALIASES } from '../constants/fence-alias.const';

/** The highlighter language for a fence's info string. Anything unknown is `plain`. */
export function fenceLanguage(lang?: string): Language {
  const name = lang?.toLowerCase() ?? '';
  const mapped = (FENCE_ALIASES[name] ?? name) as Language;
  return SUPPORTED_LANGUAGES.includes(mapped) ? mapped : 'plain';
}
