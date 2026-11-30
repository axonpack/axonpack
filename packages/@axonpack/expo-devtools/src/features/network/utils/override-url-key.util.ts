/**
 * The form an override's URL is compared in: the URL as written, with its query parameters sorted.
 * Two requests that differ only in the order of their parameters are the same request, and params
 * built from an object or by a different client (the app and a page) come out in any order.
 *
 * Everything else stays exact. A parameter that is missing, extra or has another value changes the
 * key, and repeated parameters are kept, so `?a=1&a=1` is not `?a=1`. Nothing is decoded or
 * lowercased. Written without `URL` because React Native's does not implement its getters.
 */
export function overrideUrlKey(url: string): string {
  const hashAt = url.indexOf('#');
  const rest = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = rest.indexOf('?');
  if (queryAt === -1) return url;
  const params = rest
    .slice(queryAt + 1)
    .split('&')
    .filter(Boolean)
    .sort();
  return `${rest.slice(0, queryAt)}?${params.join('&')}${hashAt === -1 ? '' : url.slice(hashAt)}`;
}

/**
 * The same function for the WebView page script, which runs in the page's own engine and so needs
 * it as source. Kept by hand in ES5 because a Hermes release build has no function source to read
 * back; `override-url-key.util.test.ts` runs both over the same cases so they cannot drift.
 */
export const OVERRIDE_URL_KEY_SCRIPT = `function overrideUrlKey(url) {
      var hashAt = url.indexOf('#');
      var rest = hashAt === -1 ? url : url.slice(0, hashAt);
      var queryAt = rest.indexOf('?');
      if (queryAt === -1) return url;
      var params = rest.slice(queryAt + 1).split('&').filter(Boolean).sort();
      return rest.slice(0, queryAt) + '?' + params.join('&') + (hashAt === -1 ? '' : url.slice(hashAt));
    }`;
