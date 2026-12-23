import type { CpuSample } from '../stores/performance.store';

export type CpuLine = {
  label: string;
  color: string;
  /** Only the readings that were taken. A thread that could not be read is left out, never a 0. */
  values: number[];
  latest?: number;
};

type Pick = (sample: CpuSample) => number | undefined;

const READINGS: { label: string; color: keyof CpuColors; pick: Pick }[] = [
  { label: 'Total', color: 'cpuApp', pick: (sample) => sample.total },
  { label: 'JavaScript', color: 'cpuJs', pick: (sample) => sample.js },
  { label: 'UI thread', color: 'cpuUi', pick: (sample) => sample.main },
  // Native modules, the renderer, GC and the network stack. Only where all three are measured.
  {
    label: 'Other threads',
    color: 'cpuOther',
    pick: ({ total, js, main }) =>
      total === undefined || js === undefined || main === undefined
        ? undefined
        : Math.max(0, total - js - main),
  },
];

type CpuColors = { cpuApp: string; cpuJs: string; cpuUi: string; cpuOther: string };

/** The legend of both CPU plots, in one place so the in-app card and the DevTools tab agree. */
export function cpuLines(samples: CpuSample[], colors: CpuColors): CpuLine[] {
  return READINGS.map(({ label, color, pick }) => ({
    label,
    color: colors[color],
    values: samples.map(pick).filter((value): value is number => value !== undefined),
    latest: samples.length > 0 ? pick(samples[samples.length - 1]) : undefined,
  }));
}

export type CpuChartSeries = { label: string; color: string; values: number[]; fill?: boolean };

/**
 * What both plots draw: the shown threads as bands stacked from the bottom (JavaScript, then UI
 * thread, then Other threads), so the top of the stack is Total, and Total as a line over them. Each
 * band's values are its top edge. Hiding a band restacks the rest on the one below it.
 */
export function cpuChartSeries(
  samples: CpuSample[],
  colors: CpuColors,
  shown: string[]
): CpuChartSeries[] {
  const base = samples.map(() => 0);
  const bands: CpuChartSeries[] = READINGS.slice(1)
    .filter(({ label }) => shown.includes(label))
    .map(({ label, color, pick }) => {
      samples.forEach((sample, index) => (base[index] += pick(sample) ?? 0));
      return { label, color: colors[color], values: [...base], fill: true };
    });
  const [total] = cpuLines(samples, colors);
  return shown.includes(total.label) ? [...bands, total] : bands;
}

/** The highest Total rounded up to the next 10%, and never under 10%. */
export function cpuAxisTop(peak: number): number {
  return Math.max(10, Math.ceil(peak / 10) * 10);
}

/**
 * Sized from Total alone, the top of the stack, so hiding a band (or Total itself) never moves the
 * axis.
 */
export function cpuDomainMax(lines: CpuLine[]): number {
  const total = lines.find((line) => line.label === 'Total');
  return cpuAxisTop(Math.max(0, ...(total?.values ?? [])));
}

/** Shown beside the title; nothing when the phone did not say. */
export function coreCountLabel(samples: CpuSample[]): string | undefined {
  const cores = samples.length > 0 ? samples[samples.length - 1].cores : undefined;
  if (!cores) return undefined;
  return cores === 1 ? '1 core' : `${cores} cores`;
}
