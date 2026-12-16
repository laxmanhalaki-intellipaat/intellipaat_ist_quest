/**
 * Paths on {API_URL} (…/wp-json/ist/v1) that are called outside the typed
 * client. Every IST Quest route lives in `@services/api/quest` (questApi /
 * coreApi); see docs/QUEST-API-MOBILE.md.
 */
export const endpoints = {
  auth: {
    /** POST { login, password, device } (ist-core) */
    login: '/auth/login',
    /** POST { refresh_token } → new tokens; the refresh token rotates */
    refresh: '/auth/refresh',
    /** POST { refresh_token } */
    logout: '/auth/logout',
    /**
     * POST { token }: one-time token from the LMS "IST Quest" link.
     * ASSUMPTION: not on the server yet (14 Dec 2026).
     */
    sso: '/auth/sso',
    /** GET: may this student use Quest? */
    access: '/quest/access',
    /** GET: user, student record, unread notifications */
    me: '/me',
  },
  skills: {
    /** GET: skills, levels, targets (the SSO steps count the goals) */
    mastery: '/quest/mastery',
  },
} as const;
