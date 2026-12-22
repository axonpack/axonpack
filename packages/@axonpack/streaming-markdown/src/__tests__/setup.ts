import { vi } from 'vitest';

// Node can't `require` the highlighter's bundler-style build, so tests hand it over through Vite
// (one copy of React). code-plain.test.tsx replaces this with "not installed".
vi.mock('../utils/highlighter.util', async (importOriginal) => {
  const pretty = await import('@axonpack/react-pretty-print');
  const themes = await import('@axonpack/react-pretty-print/themes');
  return {
    ...(await importOriginal<typeof import('../utils/highlighter.util')>()),
    highlighter: {
      CodeHighlight: pretty.CodeHighlight,
      languages: pretty.SUPPORTED_LANGUAGES as string[],
      light: themes.LIGHT_THEME,
      dark: themes.DARK_THEME,
    },
  };
});
