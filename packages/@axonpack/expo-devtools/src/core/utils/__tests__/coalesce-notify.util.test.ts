import { coalesceNotify, emitNow, UI_NOTIFY_INTERVAL_MS } from '../coalesce-notify.util';

function fakeEmitter(listeners: number) {
  return {
    emit: jest.fn(),
    listenerCount: () => listeners,
  };
}

describe('coalesceNotify', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('collapses a burst into one notification', () => {
    const emitter = fakeEmitter(1);
    const notify = coalesceNotify(emitter);

    for (let i = 0; i < 50; i++) notify();
    expect(emitter.emit).not.toHaveBeenCalled();

    jest.runAllTimers();
    expect(emitter.emit).toHaveBeenCalledTimes(1);
  });

  it('waits out the window, then fires once', () => {
    const emitter = fakeEmitter(1);
    const notify = coalesceNotify(emitter);

    notify();
    jest.advanceTimersByTime(UI_NOTIFY_INTERVAL_MS - 1);
    expect(emitter.emit).not.toHaveBeenCalled();
    notify();
    jest.advanceTimersByTime(1);
    expect(emitter.emit).toHaveBeenCalledTimes(1);
  });

  it('opens the next window once the last one has fired', () => {
    const emitter = fakeEmitter(1);
    const notify = coalesceNotify(emitter);

    notify();
    jest.runAllTimers();
    notify();
    jest.runAllTimers();

    expect(emitter.emit).toHaveBeenCalledTimes(2);
  });

  it('schedules nothing while nobody is listening', () => {
    const emitter = fakeEmitter(0);
    const notify = coalesceNotify(emitter);

    notify();
    jest.runAllTimers();

    expect(emitter.emit).not.toHaveBeenCalled();
  });

  it('flushes every pending store in one timer, in order, once each', () => {
    const order: string[] = [];
    const a = { listenerCount: () => 1, emit: jest.fn(() => order.push('a')) };
    const b = { listenerCount: () => 1, emit: jest.fn(() => order.push('b')) };
    const notifyA = coalesceNotify(a);
    const notifyB = coalesceNotify(b);

    notifyA();
    notifyB();
    notifyA();
    expect(jest.getTimerCount()).toBe(1);
    jest.advanceTimersByTime(UI_NOTIFY_INTERVAL_MS);
    expect(order).toEqual(['a', 'b']);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('drops the pending flush of a store that emitted at once', () => {
    const emitter = fakeEmitter(1);
    const notify = coalesceNotify(emitter);

    notify();
    emitNow(emitter);
    jest.runAllTimers();
    expect(emitter.emit).toHaveBeenCalledTimes(1);
  });
});
