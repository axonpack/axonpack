import { PRESERVE_LOG_NEEDS_PERSIST, preserveLogControl } from '../preserve-log-control.util';

describe('preserveLogControl', () => {
  it('is disabled and unticked without network.persist, and says why', () => {
    expect(preserveLogControl(false, true)).toEqual({
      checked: false,
      disabled: true,
      hint: PRESERVE_LOG_NEEDS_PERSIST,
    });
  });

  it('follows Preserve log once network.persist is set', () => {
    expect(preserveLogControl(true, true)).toEqual({ checked: true, disabled: false });
    expect(preserveLogControl(true, false)).toEqual({ checked: false, disabled: false });
  });
});
