import { getErrorMessage } from '@services/api';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import { profileApi } from '../api/profile.api';
import type { ProfileUpdate } from '../models/profile.types';

export const fetchAccount = createAppAsyncThunk(
  'profile/fetchAccount',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await profileApi.getAccount();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().profile.account;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

export const fetchProfile = createAppAsyncThunk(
  'profile/fetchProfile',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await profileApi.getProfile();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().profile.me;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

/** Edit Profile / change photo: save, then reload My Profile and Account. */
export const updateProfile = createAppAsyncThunk(
  'profile/updateProfile',
  async (update: ProfileUpdate, { dispatch, rejectWithValue }) => {
    try {
      await profileApi.updateProfile(update);
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
    await Promise.all([
      dispatch(fetchProfile({ force: true })),
      dispatch(fetchAccount({ force: true })),
    ]);
  },
);

/** After login: IST student or normal user, and whether LearnPath is on. */
export const fetchIstUser = createAppAsyncThunk(
  'profile/fetchIstUser',
  async (_: void, { rejectWithValue }) => {
    try {
      return await profileApi.checkIstUser();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (_, { getState }) => getState().profile.ist.status !== 'loading',
  },
);
