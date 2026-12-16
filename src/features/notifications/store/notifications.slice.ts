import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getErrorMessage } from '@services/api';
import { createAppAsyncThunk } from '@store/createAppAsyncThunk';
import type { RootState } from '@store/types';
import type { LoadStatus } from '../../../types/common';
import { notificationsApi } from '../api/notifications.api';
import type { AppNotification } from '../models/notifications.types';

export type NotificationsState = {
  status: LoadStatus;
  items: AppNotification[];
  error: string | null;
};

export const initialNotificationsState: NotificationsState = {
  status: 'idle',
  items: [],
  error: null,
};

export const fetchNotifications = createAppAsyncThunk(
  'notifications/fetch',
  async (_: { force?: boolean } | void, { rejectWithValue }) => {
    try {
      return await notificationsApi.list();
    } catch (e) {
      return rejectWithValue(getErrorMessage(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const { status } = getState().notifications;
      if (status === 'loading') return false;
      return !!arg?.force || status !== 'succeeded';
    },
  },
);

/** Marks one read now, then tells the server (a failed call is retried by the next load). */
export const readNotification = createAppAsyncThunk(
  'notifications/read',
  async (id: string, { dispatch }) => {
    dispatch(slice.actions.notificationRead(id));
    await notificationsApi.markRead(id).catch(() => undefined);
  },
);

/** "Mark all read": local first, then POST /notifications/read-all. */
export const readAllNotifications = createAppAsyncThunk(
  'notifications/readAll',
  async (_: void, { dispatch }) => {
    dispatch(slice.actions.allNotificationsRead());
    await notificationsApi.markAllRead().catch(() => undefined);
  },
);

const slice = createSlice({
  name: 'notifications',
  initialState: initialNotificationsState,
  reducers: {
    notificationRead(state, { payload }: PayloadAction<string>) {
      const n = state.items.find(i => i.id === payload);
      if (n) n.unread = false;
    },
    allNotificationsRead(state) {
      state.items.forEach(n => {
        n.unread = false;
      });
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchNotifications.pending, state => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.items = payload;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          action.payload ?? action.error.message ?? 'Something went wrong';
      });
  },
});

export const { notificationRead, allNotificationsRead } = slice.actions;
export const notificationsReducer = slice.reducer;

export const selectNotifications = (state: RootState) => state.notifications;
/** Unread count for the header bell dot. 0 until loaded. */
export const selectUnreadNotifications = (state: RootState) =>
  state.notifications.items.filter(n => n.unread).length;
