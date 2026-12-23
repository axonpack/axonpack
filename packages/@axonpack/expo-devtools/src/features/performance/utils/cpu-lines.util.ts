import type { CpuSample } from '../stores/performance.store';

export type CpuLine = {
  label: string;
  color: string;
  /** Only the readings that were taken. A thread that could not be read is left out, never a 0. */
  values: number[];
  latest?: number;
};

/** The lines both CPU plots draw, in one place so the in-app card and the DevTools tab agree. */
export function cpuLines(
  samples: CpuSample[],
  colors: { cpuApp: string; cpuJs: string; cpuUi: string; cpuOther: string }
): CpuLine[] {
  const line = (label: string, color: string, pick: (sample: CpuSample) => number | undefined) => ({
    label,
    color,
    values: samples.map(pick).filter((value): value is number => value !== undefined),
    latest: samples.length > 0 ? pick(samples[samples.length - 1]) : undefined,
  });
  return [
    line('Total', colors.cpuApp, (sample) => sample.total),
    line('JavaScript', colors.cpuJs, (sample) => sample.js),
    line('UI thread', colors.cpuUi, (sample) => sample.main),
    // Native modules, the renderer, GC and the network stack. Only where all three are measured.
    line('Other threads', colors.cpuOther, ({ total, js, main }) =>
      total === undefined || js === undefined || main === undefined
        ? undefined
        : Math.max(0, total - js - main)
    ),
  ];
}

/** 0 to 100% until a line passes 100, then a whole core at a time. */
export function cpuDomainMax(lines: CpuLine[]): number {
  const peak = Math.max(0, ...lines.flatMap((line) => line.values));
  return Math.max(100, Math.ceil(peak / 100) * 100);
}

/** Shown beside the title; nothing when the phone did not say. */
export function coreCountLabel(samples: CpuSample[]): string | undefined {
  const cores = samples.length > 0 ? samples[samples.length - 1].cores : undefined;
  if (!cores) return undefined;
  return cores === 1 ? '1 core' : `${cores} cores`;
}
