import { warnIfMetroNotWrapped } from '../open-debugger.service';

jest.mock('react-native', () => ({
  TurboModuleRegistry: {
    get: (name: string) =>
      name === 'SourceCode'
        ? { getConstants: () => ({ scriptURL: 'http://localhost:8081/index.bundle?platform=ios' }) }
        : null,
  },
}));

describe('warnIfMetroNotWrapped', () => {
  it('warns once when Metro does not serve the tab route', async () => {
    const fetchMock = jest
      .fn()
      .mockResolvedValue({ ok: true, headers: { get: () => 'text/plain' } });
    globalThis.fetch = fetchMock as unknown as typeof globalThis.fetch;
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    warnIfMetroNotWrapped();
    warnIfMetroNotWrapped();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'http://localhost:8081/axonpack-rn-devtools-tab/host.js'
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('withDevtools');
  });
});
