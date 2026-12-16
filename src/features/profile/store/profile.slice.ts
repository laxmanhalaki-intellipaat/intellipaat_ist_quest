import { createSlice } from '@reduxjs/toolkit';
import type { LoadStatus } from '../../../types/common';
import type { AccountSummary } from '../models/account.types';
import type { IstUserStatus, StudentProfile } from '../models/profile.types';
import { fetchAccount, fetchIstUser, fetchProfile } from './profile.thunks';

type Entry<T> = { status: LoadStatus; data: T | null; error: string | null };

export type ProfileState = {
  account: Entry<AccountSummary>;
  me: Entry<StudentProfile>;
  /** checkIstUser */
  ist: Entry<IstUserStatus>;
};

const initialState: ProfileState = {
  account: { status: 'idle', data: null, error: null },
  me: { status: 'idle', data: null, error: null },
  ist: { status: 'idle', data: null, error: null },
};

const failure = (a: { payload?: string; error: { message?: string } }) =>
  a.payload ?? a.error.message ?? 'Something went wrong';

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAccount.pending, state => {
        state.account.status = 'loading';
        state.account.error = null;
      })
      .addCase(fetchAccount.fulfilled, (state, action) => {
        state.account = {
          status: 'succeeded',
          data: action.payload,
          error: null,
        };
      })
      .addCase(fetchAccount.rejected, (state, action) => {
        state.account.status = 'failed';
        state.account.error = failure(action);
      })
      .addCase(fetchProfile.pending, state => {
        state.me.status = 'loading';
        state.me.error = null;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.me = { status: 'succeeded', data: action.payload, error: null };
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.me.status = 'failed';
        state.me.error = failure(action);
      })
      .addCase(fetchIstUser.pending, state => {
        state.ist.status = 'loading';
        state.ist.error = null;
      })
      .addCase(fetchIstUser.fulfilled, (state, action) => {
        state.ist = { status: 'succeeded', data: action.payload, error: null };
      })
      .addCase(fetchIstUser.rejected, (state, action) => {
        state.ist.status = 'failed';
        state.ist.error = failure(action);
      });
  },
});

export const profileReducer = profileSlice.reducer;
