import { networkLogStore } from '../../stores/network-log.store';
import { resetBootCapture, settleBootCapture, startBootCapture } from '../boot-capture.service';
import { patchFetch } from '../patch-fetch.service';
import { patchWebSocket } from '../patch-websocket.service';
import { patchXHR } from '../patch-xhr.service';
import { configureNetworkRedaction } from '../redact-network.service';

// This environment has no XMLHttpRequest or WebSocket to patch, and the install is what is checked.
jest.mock('../patch-fetch.service', () => ({ patchFetch: jest.fn() }));
jest.mock('../patch-xhr.service', () => ({ patchXHR: jest.fn() }));
jest.mock('../patch-websocket.service', () => ({ patchWebSocket: jest.fn() }));

function addRequest() {
  networkLogStore.add({
    id: 'boot-1',
    method: 'GET',
    url: 'https://example.test/early',
    status: 'success',
    requestHeaders: { authorization: 'Bearer secret', accept: 'application/json' },
    startedAt: Date.now(),
    source: 'fetch',
  });
}

describe('boot capture', () => {
  beforeEach(() => {
    resetBootCapture();
    networkLogStore.setEnabled(false);
    networkLogStore.clear();
    configureNetworkRedaction({});
  });

  it('turns the store on and installs the patches before any config is read', () => {
    startBootCapture();
    startBootCapture();

    expect(networkLogStore.isEnabled()).toBe(true);
    expect(patchFetch).toHaveBeenCalled();
    expect(patchXHR).toHaveBeenCalled();
    expect(patchWebSocket).toHaveBeenCalled();
  });

  it('redacts rows kept before the config, once the start has it', () => {
    startBootCapture();
    addRequest();
    expect(networkLogStore.getSnapshot()[0].requestHeaders?.authorization).toBe('Bearer secret');

    configureNetworkRedaction({ headers: ['authorization'] });
    settleBootCapture(true);

    expect(networkLogStore.getSnapshot()[0].requestHeaders).toEqual({
      authorization: '[redacted]',
      accept: 'application/json',
    });
  });

  it('drops a row the config redact hook rejects', () => {
    startBootCapture();
    addRequest();

    configureNetworkRedaction({ redact: () => null });
    settleBootCapture(true);

    expect(networkLogStore.getSnapshot()).toHaveLength(0);
  });

  it('throws everything away when the devtools turn out to be off', () => {
    startBootCapture();
    addRequest();

    settleBootCapture(false);

    expect(networkLogStore.getSnapshot()).toHaveLength(0);
    expect(networkLogStore.isEnabled()).toBe(false);
  });

  it('does nothing when boot capture never ran', () => {
    networkLogStore.setEnabled(true);
    addRequest();

    settleBootCapture(false);

    expect(networkLogStore.getSnapshot()).toHaveLength(1);
  });
});
