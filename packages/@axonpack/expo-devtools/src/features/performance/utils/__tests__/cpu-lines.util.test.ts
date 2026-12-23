import { coreCountLabel, cpuDomainMax, cpuLines } from '../cpu-lines.util';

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

describe('cpuDomainMax', () => {
  const at = (...values: number[]) => [{ label: 'Total', color: 'grey', values }];

  it('stays at 100 until a line passes it, then grows a whole core at a time', () => {
    expect(cpuDomainMax(at())).toBe(100);
    expect(cpuDomainMax(at(5, 40))).toBe(100);
    expect(cpuDomainMax(at(100))).toBe(100);
    expect(cpuDomainMax(at(20, 150))).toBe(200);
  });
});
