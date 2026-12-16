import { z } from 'zod';

/** Shown under the new-password field (the server's rules, docs/QUEST-API-MOBILE.md). */
export const PASSWORD_HINT =
  'At least 8 characters, with a letter and a number. Not your username or email.';

/**
 * The server's new-password rules, checked before sending. The server also
 * refuses the username or email (istc_weak_password); its message is shown.
 */
export const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Za-z]/, 'Add at least one letter')
  .regex(/\d/, 'Add at least one number')
  .refine(v => v === v.trim(), 'Remove the space at the start or end');

/** new password + "Confirm new password" must match */
export const confirmMatches = <T extends { newPassword: string; confirm: string }>(
  v: T,
) => v.newPassword === v.confirm;
export const CONFIRM_MISMATCH = {
  message: "The passwords don't match",
  path: ['confirm'],
};
