import { networkLogStore } from '../../stores/network-log.store';
import { networkOverridesStore } from '../../stores/network-overrides.store';
import { buildConditionsScript, getWebViewConditionsRef } from '../webview-conditions.service';
import { getWebViewInjectedJavaScriptBeforeContentLoaded } from '../webview-network-logger.service';

type Relayed = { type: string; payload: Record<string, unknown> };

/** Enough of a page's XHR to tell whether it was sent and what its listeners saw. */
function createFakeXHRClass() {
  return class FakePageXHR {
    static readonly HEADERS_RECEIVED = 2;
    static readonly DONE = 4;

    readyState = 0;
    status = 0;
    responseText = '';
    responseType = '';
    sent = false;
    fired: string[] = [];
    listeners: Record<string, ((event: unknown) => void)[]> = {};

    open() {}
    send() {
      this.sent = true;
    }
    removeEventListener() {}
    getAllResponseHeaders() {
      return '';
    }

    addEventListener(type: string, listener: (event: unknown) => void) {
      (this.listeners[type] ??= []).push(listener);
    }

    dispatchEvent(event: { type: string }) {
      this.fired.push(event.type);
      for (const listener of this.listeners[event.type] ?? []) listener({ currentTarget: this });
      return true;
    }
  };
}

type FakeXHR = InstanceType<ReturnType<typeof createFakeXHRClass>>;

function runInFakePage() {
  const posted: Relayed[] = [];
  const network = jest.fn(() => Promise.resolve(new Response('from the network')));
  const win: Record<string, unknown> = {
    XMLHttpRequest: createFakeXHRClass(),
    fetch: network,
    location: { href: 'https://page.test/shop' },
    navigator: {},
    performance: {},
    document: { cookie: '' },
    ReactNativeWebView: {
      postMessage: (json: string) => posted.push(JSON.parse(json) as Relayed),
    },
  };

  // eslint-disable-next-line no-new-func
  new Function(
    'window',
    'document',
    'performance',
    getWebViewInjectedJavaScriptBeforeContentLoaded('shop')
  )(win, win.document, win.performance);

  const XHR = win.XMLHttpRequest as new () => FakeXHR & {
    open: (method: string, url: string) => void;
  };
  return {
    posted,
    network,
    fetch: win.fetch as (url: string) => Promise<Response>,
    /** What `injectJavaScript` does with a push: run it against the same page. */
    // eslint-disable-next-line no-new-func
    push: (script: string) => new Function('window', script)(win),
    xhr(url: string) {
      const xhr = new XHR();
      xhr.open('GET', url);
      xhr.send();
      return xhr;
    },
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
// A held request polls for the rules every 25 ms, so on a busy machine one settle isn't enough.
const settleUntil = async (done: () => boolean) => {
  for (let i = 0; i < 100 && !done(); i++) await settle();
};
const results = (posted: Relayed[]) =>
  posted.filter((m) => m.type === 'network' && m.payload.status !== 'pending');

describe('overrides in a WebView page', () => {
  beforeAll(() => networkLogStore.setEnabled(true));
  afterEach(() => networkOverridesStore.clear());

  it('answers a fetch from the rule without reaching the network', async () => {
    networkOverridesStore.set({
      url: 'https://api.test/items?a=1&b=2',
      action: 'respond',
      status: 503,
      body: '{"down":true}',
    });
    const page = runInFakePage();

    // The page builds its params in another order, which is still the same request.
    const response = await page.fetch('https://api.test/items?b=2&a=1');

    expect(page.network).not.toHaveBeenCalled();
    expect(response.status).toBe(503);
    expect(response.ok).toBe(false);
    expect(await response.text()).toBe('{"down":true}');
    expect(results(page.posted)[0]?.payload).toMatchObject({
      intercepted: 'overridden',
      statusCode: 503,
      status: 'error',
    });
  });

  it('fails a blocked fetch the way the app’s own does', async () => {
    networkOverridesStore.set({ url: 'https://api.test/track', action: 'block' });
    const page = runInFakePage();

    await expect(page.fetch('https://api.test/track')).rejects.toThrow('Network request failed');
    expect(page.network).not.toHaveBeenCalled();
    expect(results(page.posted)[0]?.payload).toMatchObject({ intercepted: 'blocked' });
  });

  it('leaves a request with a different param alone', async () => {
    networkOverridesStore.set({ url: 'https://api.test/items?a=1', action: 'block' });
    const page = runInFakePage();

    await page.fetch('https://api.test/items?a=2');

    expect(page.network).toHaveBeenCalledTimes(1);
  });

  it('answers an XHR from the rule without sending it', async () => {
    networkOverridesStore.set({
      url: 'https://api.test/items',
      action: 'respond',
      body: '{"ok":true}',
    });
    const page = runInFakePage();

    const xhr = page.xhr('https://api.test/items');
    await settle();

    expect(xhr.sent).toBe(false);
    expect(xhr.fired).toEqual(['readystatechange', 'load', 'loadend']);
    expect(xhr.readyState).toBe(4);
    expect(xhr.status).toBe(200);
    expect(xhr.responseText).toBe('{"ok":true}');
    const logged = results(page.posted);
    expect(logged).toHaveLength(1);
    expect(logged[0]?.payload).toMatchObject({ intercepted: 'overridden', statusCode: 200 });
  });

  it('fails a blocked XHR without sending it', async () => {
    networkOverridesStore.set({ url: 'https://api.test/items', action: 'block' });
    const page = runInFakePage();

    const xhr = page.xhr('https://api.test/items');
    await settle();

    expect(xhr.sent).toBe(false);
    expect(xhr.fired).toEqual(['error', 'loadend']);
    expect(results(page.posted)[0]?.payload).toMatchObject({ intercepted: 'blocked' });
  });

  it('picks up a rule added after the page loaded', async () => {
    const page = runInFakePage();
    networkOverridesStore.set({ url: 'https://api.test/late', action: 'block' });

    page.push(buildConditionsScript());

    await expect(page.fetch('https://api.test/late')).rejects.toThrow();
    expect(page.network).not.toHaveBeenCalled();
  });
});

describe('a WebView page while the saved rules load', () => {
  beforeAll(() => networkLogStore.setEnabled(true));
  afterEach(() => {
    networkOverridesStore.clear();
    networkOverridesStore.setState({ loading: false });
  });

  it('holds fetch and XHR until the rules are pushed in, then applies them', async () => {
    networkOverridesStore.setState({ loading: true });
    const page = runInFakePage();

    const fetched = page.fetch('https://api.test/seeded');
    const xhr = page.xhr('https://api.test/seeded');
    await settle();
    expect(page.network).not.toHaveBeenCalled();
    expect(xhr.sent).toBe(false);
    expect(page.posted.filter((m) => m.type === 'network')).toEqual([]);

    networkOverridesStore.set({ url: 'https://api.test/seeded', action: 'block' });
    networkOverridesStore.setState({ loading: false });
    page.push(buildConditionsScript());

    await expect(fetched).rejects.toThrow('Network request failed');
    await settleUntil(() => xhr.fired.length >= 2);
    expect(xhr.fired).toEqual(['error', 'loadend']);
    expect(page.network).not.toHaveBeenCalled();
  });
});

describe('the WebView ref', () => {
  afterEach(() => networkOverridesStore.clear());

  it('pushes the overrides into the page whenever they change', () => {
    const injectJavaScript = jest.fn();
    getWebViewConditionsRef('live')({ injectJavaScript });

    networkOverridesStore.set({ url: 'https://api.test/a?y=2&x=1', action: 'block' });

    const script = injectJavaScript.mock.calls.at(-1)?.[0] as string;
    expect(script).toContain('__axonpackDevtoolsOverrides');
    // Keyed the way the page looks it up, with the params sorted.
    expect(script).toContain('"https://api.test/a?x=1&y=2":{"action":"block"}');
    getWebViewConditionsRef('live')(null);
  });
});
