/**
 * Firebase Cloud Messaging token of this install. Sent at login (`fcm_token`)
 * and on every app open (ist_user.php?type=updateFcmToken).
 *
 * TODO(push): return `messaging().getToken()` once Firebase is added.
 */
export const PLACEHOLDER_FCM_TOKEN = 'dummy-fcm-token';

export async function getFcmToken(): Promise<string> {
  return PLACEHOLDER_FCM_TOKEN;
}
