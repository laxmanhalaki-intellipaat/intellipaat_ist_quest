import { env } from '@config/env';
import { openLink } from './openLink';

/**
 * Pages that stay in the IST LMS (product rule: Quest is its own app, learning
 * content, fees and support live in the LMS; passwords are changed in the app).
 * TODO(lms): confirm the real LMS paths.
 */
export const LMS_PAGES = {
  home: '/',
  fees: '/fees',
  help: '/help-support',
  lesson: (topic: string) => `/search?q=${encodeURIComponent(topic)}`,
} as const;

/**
 * Opens an IST LMS link: PDFs and images in the in-app viewer, pages in the
 * browser (see openLink). Resolves false if it couldn't open.
 */
export function openLms(path: string = LMS_PAGES.home): Promise<boolean> {
  return openLink(env.LMS_URL.replace(/\/$/, '') + path);
}
