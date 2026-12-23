import {
  coreCountLabel,
  cpuAxisTop,
  cpuChartSeries,
  cpuDomainMax,
  cpuLines,
} from '../cpu-lines.util';

const colors = { cpuApp: 'grey', cpuJs: 'amber', cpuUi: 'blue', cpuOther: 'violet' };

describe('cpuLines', () => {
  it('drops unread samples from a line instead of drawing them as 0', () => {
    const [total, js, main] = cpuLines(
      [
        { timestamp: 1, total: 50, js: 40, main: 5 },
        { timestamp: 2, total: 60, js: undefined, main: 6 },
      ],
      colors
    );
    expect(total.values).toEqual([50, 60]);
    expect(js.values).toEqual([40]);
    expect(js.latest).toBeUndefined();
    expect(main.latest).toBe(6);
  });

  it('gives the threads outside JS and UI as what Total leaves, only when all three were read', () => {
    const other = cpuLines(
      [
        { timestamp: 1, total: 150, js: 60, main: 20 },
        { timestamp: 2, total: 50, js: 40, main: 15 }, // rounding can put the parts over the whole
        { timestamp: 3, total: 50, js: 40, main: undefined },
      ],
      colors
    )[3];
    expect(other.values).toEqual([70, 0]);
    expect(other.latest).toBeUndefined();
  });

  it('names the lines in plain words', () => {
    expect(cpuLines([], colors).map((line) => line.label)).toEqual([
      'Total',
      'JavaScript',
      'UI thread',
      'Other threads',
    ]);
  });

  it('gives each line its own colour token', () => {
    expect(cpuLines([], colors).map((line) => line.color)).toEqual([
      'grey',
      'amber',
      'blue',
      'violet',
    ]);
  });

  it('labels the core count, and says nothing when it is unknown', () => {
    expect(coreCountLabel([{ timestamp: 1, cores: 8, total: 5 }])).toBe('8 cores');
    expect(coreCountLabel([{ timestamp: 1, cores: 1, total: 5 }])).toBe('1 core');
    expect(coreCountLabel([{ timestamp: 1, total: 5 }])).toBeUndefined();
    expect(coreCountLabel([])).toBeUndefined();
  });
});

describe('cpuAxisTop', () => {
  it('rounds the peak up to the next 10%, never under 10%', () => {
    expect([0, 9, 40, 41, 230.4].map(cpuAxisTop)).toEqual([10, 10, 40, 50, 240]);
  });
});

describe('cpuDomainMax', () => {
  it('reads Total only, so the bands below it never move the axis', () => {
    const lines = [
      { label: 'Total', color: 'grey', values: [12, 41] },
      { label: 'JavaScript', color: 'amber', values: [90] },
    ];
    expect(cpuDomainMax(lines)).toBe(50);
    expect(cpuDomainMax([])).toBe(10);
  });
});

describe('cpuChartSeries', () => {
  const samples = [
    { timestamp: 1, total: 100, js: 50, main: 20 },
    { timestamp: 2, total: 60, js: 30, main: undefined },
  ];
  const all = ['Total', 'JavaScript', 'UI thread', 'Other threads'];
  const tops = (shown: string[]) =>
    cpuChartSeries(samples, colors, shown).map(({ label, values, fill }) => ({
      label,
      values,
      fill,
    }));

  it('stacks JavaScript, then UI thread, then Other threads, with Total as a line on top', () => {
    expect(tops(all)).toEqual([
      { label: 'JavaScript', values: [50, 30], fill: true },
      { label: 'UI thread', values: [70, 30], fill: true },
      { label: 'Other threads', values: [100, 30], fill: true },
      { label: 'Total', values: [100, 60], fill: undefined },
    ]);
  });

  it('restacks the rest when a band is hidden', () => {
    expect(tops(['Total', 'UI thread', 'Other threads']).slice(0, 2)).toEqual([
      { label: 'UI thread', values: [20, 0], fill: true },
      { label: 'Other threads', values: [50, 0], fill: true },
    ]);
  });
});
