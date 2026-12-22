/**
 * `expo-clipboard` is an optional peer, loaded the same way as the highlighter: a `require` inside
 * try/catch, so an app without it gets no Copy button and no error.
 */
let clip: { setStringAsync: (text: string) => Promise<boolean> } | undefined;
try {
  clip = require('expo-clipboard');
} catch {}

export const copyToClipboard = clip
  ? (text: string) => {
      clip!.setStringAsync(text).catch(() => {});
    }
  : undefined;
