import type { PreviewItem } from '@axonpack/preview';

import { runPreviewRowAction } from '../run-preview-row-action.service';

const api = () => ({ download: jest.fn(), switchTo: jest.fn(), remove: jest.fn() });
const item = (more: Partial<PreviewItem> = {}) =>
  ({ id: 'p1', key: 'k2', otherBuild: false, ...more }) as PreviewItem;
const main = (kind: string | null) => ({ previewRowMain: () => kind }) as never;

describe('runPreviewRowAction', () => {
  it("calls the function preview's list calls for the main button", () => {
    const calls = api();
    runPreviewRowAction(main('switch'), calls, item(), 'main');
    runPreviewRowAction(main('resume'), calls, item(), 'main');
    runPreviewRowAction(main(null), calls, item(), 'main');
    expect(calls.switchTo).toHaveBeenCalledWith('p1');
    expect(calls.download).toHaveBeenCalledTimes(1);
  });

  it("names another build's copy by its key, and deletes with remove", () => {
    const calls = api();
    runPreviewRowAction(main('download'), calls, item({ otherBuild: true }), 'main');
    runPreviewRowAction(main('download'), calls, item({ otherBuild: true }), 'delete');
    expect(calls.download).toHaveBeenCalledWith('p1', 'k2');
    expect(calls.remove).toHaveBeenCalledWith('p1', 'k2');
  });
});
