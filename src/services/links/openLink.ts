import { Linking } from 'react-native';
import { env } from '@config/env';
import { logger } from '@utils/logger';

/** What the in-app viewer can show. Anything else opens in the browser. */
export type PreviewKind = 'pdf' | 'image';

export type PreviewRequest = {
  url: string;
  kind: PreviewKind;
  /** shown in the viewer's header; defaults to the file name */
  title?: string;
};

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|bmp|heic)$/i;
const PDF_EXT = /\.pdf$/i;

/**
 * 'pdf' / 'image' when the app can preview the link, else null. Uses the
 * MIME type when the API gives one, then the file extension of the path
 * (query and hash ignored), then a data: URI's type.
 */
export function previewKind(
  url: string,
  mime?: string | null,
): PreviewKind | null {
  const type = (mime ?? '').toLowerCase();
  if (type === 'application/pdf') return 'pdf';
  if (type.startsWith('image/') && type !== 'image/svg+xml') return 'image';
  if (type) return null;
  const data = /^data:([^;,]+)/i.exec(url);
  if (data) return previewKind('', data[1]);
  const path = url.split(/[?#]/)[0] ?? '';
  if (PDF_EXT.test(path)) return 'pdf';
  if (IMAGE_EXT.test(path)) return 'image';
  return null;
}

/** "Week-3-report.pdf" from a URL, for the viewer title. */
export function fileNameOf(url: string): string {
  if (url.startsWith('data:')) return 'Document';
  const last = (url.split(/[?#]/)[0] ?? '').split('/').filter(Boolean).pop();
  try {
    return last ? decodeURIComponent(last) : 'Document';
  } catch {
    return last ?? 'Document';
  }
}

/** Shows the file in the app; false when it can't (e.g. signed out), then the browser opens it. */
type Previewer = (req: PreviewRequest) => boolean;
let previewer: Previewer | null = null;

/** The app registers the in-app viewer here (it owns navigation). */
export function setPreviewer(fn: Previewer | null) {
  previewer = fn;
}

/** Shows an IST web page in the app; false when it can't (e.g. signed out). */
type PageOpener = (req: { url: string; title?: string }) => boolean;
let pageOpener: PageOpener | null = null;

/** The app registers the in-app WebView here (it owns navigation). */
export function setPageOpener(fn: PageOpener | null) {
  pageOpener = fn;
}

const originOf = (url: string) =>
  /^https?:\/\/[^/]+/i.exec(url)?.[0]?.toLowerCase() ?? null;

/** IST's own sites (web app, LMS): their pages open in the in-app WebView. */
export function isIstPage(url: string): boolean {
  const o = originOf(url);
  return (
    !!o && (o === originOf(env.WEB_APP_URL) || o === originOf(env.LMS_URL))
  );
}

/** Opens a link in the browser (or the app that handles it). */
export async function openExternal(url: string): Promise<boolean> {
  try {
    await Linking.openURL(url);
    return true;
  } catch (e) {
    logger.warn('[links] could not open', url, e);
    return false;
  }
}

/**
 * The app's one rule for links: PDFs and images open in the in-app viewer,
 * IST web and LMS pages in the in-app WebView; everything else (other sites,
 * other files) opens in the browser. Resolves false when nothing could open it.
 */
export async function openLink(
  url: string,
  opts: { title?: string; mime?: string | null } = {},
): Promise<boolean> {
  const kind = previewKind(url, opts.mime);
  if (kind && previewer?.({ url, kind, title: opts.title })) return true;
  if (!kind && isIstPage(url) && pageOpener?.({ url, title: opts.title }))
    return true;
  return openExternal(url);
}
