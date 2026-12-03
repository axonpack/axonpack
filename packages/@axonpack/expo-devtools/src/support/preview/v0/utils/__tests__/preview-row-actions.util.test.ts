import type { PreviewItem } from '@axonpack/preview';

import type { PreviewAgentRow } from '../../constants/preview-agent.const';
import { previewActionConfirm } from '../preview-action-confirm.util';
import { previewRowActions } from '../preview-row-actions.util';

const preview = (status: string, data: Partial<PreviewItem> = {}, active = false) =>
  ({
    id: 'p1',
    kind: 'preview',
    status,
    active,
    data: { local: null, listed: true, otherBuild: false, ...data },
  }) as PreviewAgentRow;

const offered = (row: PreviewAgentRow) =>
  Object.entries(previewRowActions(row))
    .filter(([, on]) => on)
    .map(([name]) => name);

describe('previewRowActions', () => {
  it('gives each preview status the buttons the list gives it', () => {
    expect(offered(preview('available'))).toEqual(['switch', 'download']);
    expect(offered(preview('paused'))).toEqual(['switch', 'download', 'delete']);
    expect(offered(preview('downloading', { local: {} as never }))).toEqual([]);
    expect(offered(preview('downloaded', { local: {} as never }))).toEqual(['switch', 'delete']);
    expect(offered(preview('update-available', { local: {} as never }, true))).toEqual([
      'update',
      'delete',
    ]);
  });

  it('lets a server be switched to unless it runs now, and offers nothing on now', () => {
    const server = (active: boolean) => ({ id: 'h:1', kind: 'server', active }) as PreviewAgentRow;
    expect(offered(server(false))).toEqual(['switch']);
    expect(offered(server(true))).toEqual([]);
    expect(offered({ id: 'now', kind: 'now', active: true } as PreviewAgentRow)).toEqual([]);
  });
});

describe('previewActionConfirm', () => {
  const item = (more: Partial<PreviewItem>) =>
    ({ otherBuild: false, local: null, listed: true, ...more }) as PreviewItem;
  const local = {} as PreviewItem['local'];

  it('asks before getting or running another build, and before deleting an unpublished download', () => {
    expect(previewActionConfirm(item({ otherBuild: true }), 'main', true)).toBe('other-build');
    expect(previewActionConfirm(item({ local, listed: false }), 'delete', true)).toBe(
      'unpublished'
    );
    expect(previewActionConfirm(item({ local }), 'delete', true)).toBe(null);
    expect(previewActionConfirm(item({}), 'main', true)).toBe(null);
  });

  it('asks nothing about unpublished before the bucket has answered', () => {
    expect(previewActionConfirm(item({ local, listed: false }), 'delete', false)).toBe(null);
  });
});
