/**
 * IST mobile APIs (`{IST_API_URL}/V1/<module>.php?type=<api>`).
 * Contract: docs/IST-Mobile-API-Documentation.md
 */

/** One PHP router per module; calling a type on the wrong module is a 400. */
export type IstModule =
  | 'ist_user'
  | 'ist_dashboard'
  | 'ist_calendar'
  | 'ist_attendance'
  | 'ist_classes'
  | 'ist_learnpath'
  /** Help & Support tickets (Zoho Desk behind it); wants the login_token header */
  | 'support'
  /** public app config (force update / maintenance), no user_id + auth_key */
  | 'ist_app'
  /** existing LMS course APIs (getModuleDetail…) — same host and envelope */
  | 'my_course'
  /** existing LMS assignment APIs (details, upload, submit); success = status_code 200 */
  | 'assignment';

/** Response envelope shared by every app API. HTTP status is 200 even for errors. */
export type IstEnvelope<T> = {
  status: '1' | '0' | 1 | 0;
  status_code: number;
  message: string;
  data: T;
};

/** Form fields: undefined / null are left out. Arrays and objects are sent as JSON. */
export type IstParams = Record<
  string,
  string | number | boolean | null | undefined | unknown[] | object
>;

export type IstCredentials = { userId: string; authKey: string };

/** A local file for a multipart upload (React Native FormData shape). */
export type IstFile = { uri: string; name: string; type: string };
