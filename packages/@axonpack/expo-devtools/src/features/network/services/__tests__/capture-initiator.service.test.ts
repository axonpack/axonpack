import { captureInitiatorFrames, primaryInitiatorFrame } from '../capture-initiator.service';
import type { StackFrame } from '../../../../core/utils/parse-stack.util';

const frame = (fn: string, location: string, vendor = false): StackFrame => ({
  fn,
  location,
  vendor,
});

/** The line number of the line after the one this is called from. */
const nextLine = () =>
  Number([...(new Error().stack ?? '').matchAll(/\.test\.ts:(\d+)/g)][1][1]) + 1;

describe('captureInitiatorFrames', () => {
  it('starts at the app call, whatever the file names are', () => {
    // Stands in for a patched fetch or XHR send: called by the app, calls the capture directly.
    function patchedFetch() {
      return captureInitiatorFrames();
    }
    const line = nextLine();
    const frames = patchedFetch();

    expect(frames[0].location).toContain(`capture-initiator.service.test.ts:${line}:`);
  });
});

describe('primaryInitiatorFrame', () => {
  it('prefers the first frame that is not library code', () => {
    const frames = [
      frame('fetchWrapper', '/node_modules/axios/index.js:1:1', true),
      frame('loadUser', '/src/screens/user.ts:12:4'),
    ];

    expect(primaryInitiatorFrame(frames)?.fn).toBe('loadUser');
  });

  it('falls back to the first frame when every frame is library code', () => {
    const frames = [
      frame('a', '/node_modules/a.js:1:1', true),
      frame('b', '/node_modules/b.js', true),
    ];

    expect(primaryInitiatorFrame(frames)?.fn).toBe('a');
  });

  it('is null for an empty stack', () => {
    expect(primaryInitiatorFrame([])).toBeNull();
  });
});
