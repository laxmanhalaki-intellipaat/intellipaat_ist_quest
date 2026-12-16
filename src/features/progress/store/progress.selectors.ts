import type { RootState } from '@store/types';

export const selectBoardPrivacy = (state: RootState) => state.progress.privacy;
