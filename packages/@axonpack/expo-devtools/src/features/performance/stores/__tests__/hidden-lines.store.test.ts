import { hiddenLinesStore } from '../hidden-lines.store';

const plotted = ['Total', 'JavaScript', 'UI thread'];

describe('hiddenLinesStore', () => {
  beforeEach(() => hiddenLinesStore.setState({ hidden: [] }));

  it('hides a line and shows it again', () => {
    hiddenLinesStore.toggle('Total', plotted);
    expect(hiddenLinesStore.getHidden()).toEqual(['Total']);
    hiddenLinesStore.toggle('Total', plotted);
    expect(hiddenLinesStore.getHidden()).toEqual([]);
  });

  it('keeps the last line showing', () => {
    hiddenLinesStore.toggle('Total', plotted);
    hiddenLinesStore.toggle('JavaScript', plotted);
    hiddenLinesStore.toggle('UI thread', plotted);
    expect(hiddenLinesStore.getHidden()).toEqual(['Total', 'JavaScript']);
  });

  it('does not count or hide a line the chart is not drawing', () => {
    hiddenLinesStore.toggle('Main thread', ['JS thread']);
    hiddenLinesStore.toggle('JS thread', ['JS thread']);
    expect(hiddenLinesStore.getHidden()).toEqual([]);
  });
});
