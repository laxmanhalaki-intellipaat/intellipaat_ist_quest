import { privacyLoaded, progressReducer } from '../progress.slice';

describe('progress slice', () => {
  it('keeps the privacy the server last sent', () => {
    let s = progressReducer(undefined, { type: 'init' });
    expect(s.privacy).toBeNull();
    const privacy = {
      optOut: true,
      alias: null,
      aliasStatus: 'pending' as const,
      pendingAlias: 'quiet_comet',
      rejectReason: null,
    };
    s = progressReducer(s, privacyLoaded(privacy));
    expect(s.privacy).toEqual(privacy);
  });
});
