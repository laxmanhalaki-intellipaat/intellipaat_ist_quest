import { Linking } from 'react-native';
import {
  fileNameOf,
  isIstPage,
  openLink,
  previewKind,
  setPageOpener,
  setPreviewer,
} from '../openLink';

afterEach(() => {
  setPreviewer(null);
  setPageOpener(null);
  jest.restoreAllMocks();
});

describe('previewKind: what opens in the app', () => {
  it('PDFs and images by MIME type or extension; pages and other files are not', () => {
    expect(previewKind('https://x.in/files/report.pdf')).toBe('pdf');
    expect(previewKind('https://x.in/r.PDF?token=1#p2')).toBe('pdf');
    expect(previewKind('https://x.in/certificate.jpg')).toBe('image');
    expect(previewKind('https://x.in/evidence/12', 'application/pdf')).toBe(
      'pdf',
    );
    expect(previewKind('https://x.in/e/1', 'image/png')).toBe('image');
    expect(previewKind('data:application/pdf;base64,JVBERi0=')).toBe('pdf');
    // web pages, Word files and SVGs go to the browser
    expect(previewKind('https://docs.python.org/3/howto/sorting.html')).toBe(
      null,
    );
    expect(previewKind('https://x.in/notes.docx')).toBeNull();
    expect(previewKind('https://x.in/logo.svg', 'image/svg+xml')).toBeNull();
    expect(previewKind('https://x.in/file.pdf', 'text/html')).toBeNull();
  });

  it('names the file for the viewer title', () => {
    expect(fileNameOf('https://x.in/a/Week%203%20report.pdf?x=1')).toBe(
      'Week 3 report.pdf',
    );
    expect(fileNameOf('data:image/png;base64,AA')).toBe('Document');
  });
});

describe('openLink', () => {
  it('previewable → the in-app viewer; anything else → the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const shown: unknown[] = [];
    setPreviewer(req => {
      shown.push(req);
      return true;
    });
    await expect(
      openLink('https://x.in/c.pdf', { title: 'Certificate' }),
    ).resolves.toBe(true);
    expect(shown).toEqual([
      { url: 'https://x.in/c.pdf', kind: 'pdf', title: 'Certificate' },
    ]);
    expect(open).not.toHaveBeenCalled();
    await openLink('https://x.in/page');
    expect(open).toHaveBeenCalledWith('https://x.in/page');
  });

  it('falls back to the browser when the viewer is not available', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    setPreviewer(() => false);
    await openLink('https://x.in/c.pdf');
    expect(open).toHaveBeenCalledWith('https://x.in/c.pdf');
  });

  it('IST web and LMS pages → the in-app WebView; other sites → the browser', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    open.mockClear();
    const pages: unknown[] = [];
    setPageOpener(req => {
      pages.push(req);
      return true;
    });
    expect(isIstPage('https://web.test.local/ist/quest/problems/two-sum')).toBe(
      true,
    );
    expect(isIstPage('https://lms.test.local/fees')).toBe(true);
    expect(isIstPage('https://evil.test/ist')).toBe(false);
    await openLink('https://web.test.local/ist/passport', { title: 'Passport' });
    await openLink('https://lms.test.local/fees');
    await openLink('https://github.com/x');
    expect(pages).toEqual([
      { url: 'https://web.test.local/ist/passport', title: 'Passport' },
      { url: 'https://lms.test.local/fees', title: undefined },
    ]);
    expect(open.mock.calls).toEqual([['https://github.com/x']]);
  });

  it('IST pages fall back to the browser when signed out (no WebView)', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    setPageOpener(() => false);
    await openLink('https://lms.test.local/fees');
    expect(open).toHaveBeenCalledWith('https://lms.test.local/fees');
  });
});
