import { performanceStore } from '../../stores/performance.store';
import { startSystemMetricsSampling } from '../sample-system-metrics.service';

const stat = (tid: number, ticks: number) =>
  `${tid} (thread name) S 1 1 0 0 -1 0 0 0 0 0 ${ticks} 0 0 0 20 0 1 0 1 0 0`;

// Android shape by default: raw /proc lines and a tick rate.
const native: {
  reading: Record<string, unknown>;
  memory: Record<string, unknown>;
} = { reading: {}, memory: { appBytes: 1 } };

jest.mock('expo', () => {
  const actual = jest.requireActual('expo');
  return {
    ...actual,
    requireOptionalNativeModule: () => ({
      getMemoryMetrics: () => native.memory,
      getCpuMetrics: () => native.reading,
    }),
  };
});

const android = (totalMs: number, jsTicks: number, mainTicks: number | null, jsThreadId = 7) => {
  native.reading = {
    cpuTimeMs: totalMs,
    coreCount: 4,
    clockTicksPerSecond: 100,
    jsThreadId,
    jsThreadStat: stat(jsThreadId, jsTicks),
    mainThreadStat: mainTicks === null ? null : stat(1, mainTicks),
  };
};

const lines = () =>
  performanceStore.getSnapshot().cpu.map(({ total, js, main }) => ({ total, js, main }));

describe('cpu sampling', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    performanceStore.setEnabled(true);
    performanceStore.setPaused(false);
    performanceStore.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('reports the whole app and each thread as a share of one core', () => {
    android(0, 0, 0);
    const stop = startSystemMetricsSampling(1000);
    expect(performanceStore.getSnapshot().support.cpu).toBe(true);
    expect(lines()).toEqual([]);

    android(1500, 100, 20); // 1.5 s of CPU on 4 cores, JS 1 s, main 0.2 s, over 1 s of wall time
    jest.advanceTimersByTime(1000);
    android(1750, 125, 25);
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([
      { total: 150, js: 100, main: 20 },
      { total: 25, js: 25, main: 5 },
    ]);
    for (const s of lines()) expect(s.total).toBeGreaterThanOrEqual(s.js ?? 0);
    expect(performanceStore.getSnapshot().cpu[0].cores).toBe(4);
  });

  it('prefers the nanosecond Android readings to the tick-rounded stat lines', () => {
    android(0, 0, 0);
    native.reading = { ...native.reading, jsThreadCpuMs: 0, mainThreadSchedstat: '0 0 0' };
    const stop = startSystemMetricsSampling(1000);
    android(400, 30, 30); // the stat lines say 300 ms each; the precise readings say otherwise
    native.reading = {
      ...native.reading,
      jsThreadCpuMs: 123.4,
      mainThreadSchedstat: '56700000 0 0',
    };
    jest.advanceTimersByTime(1000);
    stop();

    const [sample] = lines();
    expect(sample.js).toBeCloseTo(12.34);
    expect(sample.main).toBeCloseTo(5.67);
  });

  it('times the window with the clock read beside the counters, so a wall-clock jump changes nothing', () => {
    android(0, 0, 0);
    native.reading = { ...native.reading, monotonicMs: 50_000 };
    const stop = startSystemMetricsSampling(1000);
    jest.setSystemTime(Date.now() + 3_600_000); // the user moves the clock an hour on
    android(500, 25, 5);
    native.reading = { ...native.reading, monotonicMs: 51_000 };
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 50, js: 25, main: 5 }]);
  });

  it('reads iOS per-thread times as given', () => {
    const ios = (cpuTimeMs: number, js: number, main: number) => ({
      cpuTimeMs,
      coreCount: 6,
      jsThreadId: 3,
      jsThreadCpuMs: js,
      mainThreadCpuMs: main,
    });
    native.reading = ios(0, 0, 0);
    const stop = startSystemMetricsSampling(1000);
    native.reading = ios(1200, 300, 50);
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 120, js: 30, main: 5 }]);
  });

  it('caps a thread at 100 when tick rounding puts it just over', () => {
    android(0, 0, 0);
    const stop = startSystemMetricsSampling(1000);
    android(1020, 102, 0); // 1.02 s of JS in 1 s of wall time can only be rounding
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 102, js: 100, main: 0 }]);
  });

  it('still measures the whole app when the core count is unknown', () => {
    android(0, 0, 0);
    native.reading.coreCount = null;
    const stop = startSystemMetricsSampling(1000);
    android(500, 50, 0);
    native.reading.coreCount = null;
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 50, js: 50, main: 0 }]);
  });

  it('starts the JS line again after a reload brings a new JS thread', () => {
    android(0, 500, 0, 7);
    const stop = startSystemMetricsSampling(1000);
    android(100, 2, 0, 9); // new thread, its counter starts near zero
    jest.advanceTimersByTime(1000);
    android(200, 12, 0, 9);
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([
      { total: 10, js: undefined, main: 0 },
      { total: 10, js: 10, main: 0 },
    ]);
  });

  it('leaves a thread it cannot read undefined, never 0', () => {
    android(0, 0, null);
    const stop = startSystemMetricsSampling(1000);
    android(100, 10, null);
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 10, js: 10, main: undefined }]);
  });

  it('folds the burst of catch-up callbacks after a JS block into one sample', () => {
    android(0, 0, 0);
    const stop = startSystemMetricsSampling(1000);

    // JS is blocked for 10 s: no callback runs, then the first one sees 10 s of JS time.
    jest.setSystemTime(Date.now() + 9000);
    android(10_000, 1000, 0);
    jest.advanceTimersByTime(1000);

    // React Native then fires the missed callbacks a few ms apart. Each would be a 5 ms window.
    for (let i = 1; i <= 3; i += 1) {
      jest.setSystemTime(Date.now() - 995);
      android(10_000 + i * 10, 1000 + i, 0);
      jest.advanceTimersByTime(1000);
    }

    // The next on-time callback closes one window over the burst and the rest of the second.
    android(10_200, 1020, 0);
    jest.advanceTimersByTime(1000);
    stop();

    // Only two samples: the block itself, and one window of 1015 ms (the three 5 ms steps plus 1 s)
    // holding 200 ms of CPU, 200 ms of it on the JS thread.
    expect(lines()).toEqual([
      { total: 100, js: 100, main: 0 },
      {
        total: expect.closeTo((200 / 1015) * 100),
        js: expect.closeTo((200 / 1015) * 100),
        main: 0,
      },
    ]);
  });

  it('starts a fresh window after a restart instead of averaging over the gap', () => {
    android(0, 0, 0);
    startSystemMetricsSampling(1000)();
    android(60_000, 6000, 0);
    jest.advanceTimersByTime(60_000);

    const stop = startSystemMetricsSampling(1000);
    expect(lines()).toEqual([]);
    android(60_100, 6010, 0);
    jest.advanceTimersByTime(1000);
    stop();

    expect(lines()).toEqual([{ total: 10, js: 10, main: 0 }]);
  });
});

describe('memory sampling', () => {
  beforeEach(() => {
    performanceStore.setEnabled(true);
    performanceStore.setPaused(false);
    performanceStore.clear();
  });

  it('treats 0 bytes available as unreported, as the iOS Simulator gives', () => {
    native.memory = { appBytes: 1, totalBytes: 8e9, availableToAppBytes: 0 };
    startSystemMetricsSampling(1000)();
    expect(performanceStore.getSnapshot().systemMemory.at(-1)?.availableToAppBytes).toBeUndefined();

    native.memory = { appBytes: 1, totalBytes: 8e9, availableToAppBytes: 3e9 };
    startSystemMetricsSampling(1000)();
    expect(performanceStore.getSnapshot().systemMemory.at(-1)?.availableToAppBytes).toBe(3e9);
  });
});
