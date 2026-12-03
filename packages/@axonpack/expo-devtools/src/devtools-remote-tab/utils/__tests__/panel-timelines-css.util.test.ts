import { BAR_LAYOUT_CSS } from '../../constants/bar-layout.const';
import { shownPanels } from '../../services/use-shown-panels.service';
import { panelTimelinesCss } from '../panel-timelines-css.util';

// The icon font pulls in expo-asset, which jest can't resolve, and no icon is drawn here.
jest.mock('@expo/vector-icons/MaterialIcons', () => () => null);

describe('panelTimelinesCss', () => {
  // A tab with no timeline stays collapsed, which hid every support's tab in React Native DevTools.
  it('gives every shown panel a timeline, supports included', () => {
    const ids = shownPanels({}, [{ id: 'zustand', title: 'Zustand', component: () => null }]).map(
      (panel) => panel.id
    );
    const css = BAR_LAYOUT_CSS + panelTimelinesCss(ids);
    for (const id of ids) {
      expect(css).toContain(
        `.axonpack-panel-measure-tab[data-id="${id}"] {\n    view-timeline: --axonpack-tab-${id} inline;`
      );
      expect(css).toContain(`.axonpack-panel-tab[data-id="${id}"],`);
      expect(css).toMatch(new RegExp(`timeline-scope: [^;]*--axonpack-tab-${id}\\b`));
    }
  });
});
