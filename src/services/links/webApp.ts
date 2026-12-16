import { env } from '@config/env';
import { openLink } from './openLink';

/** Problem context, as the API names it (assignment, contest, mini_quest…). */
export type WebProblemContext = { type: string; id: number | string } | null;

/**
 * The problem's page in the IST web app, where students write and submit
 * code: {WEB_APP_URL}/quest/problems/<slug>?ctx=<type>&cid=<id> (the web
 * app's own link format; practice has no context).
 */
export function questProblemUrl(ref: string, ctx?: WebProblemContext): string {
  const base = `${env.WEB_APP_URL.replace(
    /\/+$/,
    '',
  )}/quest/problems/${encodeURIComponent(ref)}`;
  return ctx && ctx.type !== 'practice'
    ? `${base}?ctx=${encodeURIComponent(ctx.type)}&cid=${encodeURIComponent(
        String(ctx.id),
      )}`
    : base;
}

/** {WEB_APP_URL}/quest/assessments: the web app's assessments page. */
export const questAssessmentsUrl = () =>
  `${env.WEB_APP_URL.replace(/\/+$/, '')}/quest/assessments`;

/** {WEB_APP_URL}/passport: the student's Passport on the web (PDF, sharing). */
export const passportWebUrl = () =>
  `${env.WEB_APP_URL.replace(/\/+$/, '')}/passport`;

/**
 * Opens a web app link: PDFs and images in the in-app viewer, pages in the
 * browser (see openLink). Returns false when it couldn't.
 */
export const openWebApp = (url: string): Promise<boolean> => openLink(url);
