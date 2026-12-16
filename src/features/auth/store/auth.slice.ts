import {
  createAction,
  createSlice,
  type PayloadAction,
} from '@reduxjs/toolkit';
import type { QuestAccess, StartChoice, User } from '../models/auth.types';

export type AuthState = {
  user: User | null;
  isLoggedIn: boolean;
  /** Quest access for the signed-in student; anything but active shows AccessBlocked. */
  access: QuestAccess | null;
  /** The server's reason when access isn't active (GET /quest/access `message`). */
  accessMessage?: string | null;
  /** First screen after an SSO welcome ("Find my level first" → diagnostic). Not persisted. */
  startAt: StartChoice | null;
};

export const initialAuthState: AuthState = {
  user: null,
  isLoggedIn: false,
  access: null,
  accessMessage: null,
  startAt: null,
};

/** Dispatched by the sign-in thunks (defined here to avoid a slice ↔ thunk cycle). */
export const loginSucceeded = createAction<{
  user: User;
  access: QuestAccess;
  accessMessage?: string | null;
  startAt?: StartChoice;
}>('auth/loginSucceeded');

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    sessionStarted(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.isLoggedIn = true;
    },
    /** "Check again" on AccessBlocked, or the server changed it. */
    accessChanged(
      state,
      action: PayloadAction<
        QuestAccess | { access: QuestAccess; message: string | null }
      >,
    ) {
      const p = action.payload;
      state.access = typeof p === 'string' ? p : p.access;
      state.accessMessage = typeof p === 'string' ? null : p.message;
    },
    /** Read once by RootNavigator when the app opens after sign-in. */
    startConsumed(state) {
      state.startAt = null;
    },
    /** Handled by rootReducer: resets every slice. Tokens are cleared in listenerMiddleware. */
    logout() {
      return initialAuthState;
    },
  },
  extraReducers: builder => {
    builder.addCase(loginSucceeded, (state, { payload }) => {
      state.user = payload.user;
      state.isLoggedIn = true;
      state.access = payload.access;
      state.accessMessage = payload.accessMessage ?? null;
      state.startAt = payload.startAt ?? null;
    });
  },
});

export const { sessionStarted, accessChanged, startConsumed, logout } =
  authSlice.actions;
export const authReducer = authSlice.reducer;
