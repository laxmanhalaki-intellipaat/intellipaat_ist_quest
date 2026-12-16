import {
  cleanFileName,
  cleanTitle,
  decodeHtmlEntities,
  fixMojibake,
  htmlToText,
  initials,
} from '../string';

describe('initials', () => {
  it('takes first letters of the first two words', () => {
    expect(initials('Data Structures')).toBe('DS');
    expect(initials('computer networks and security')).toBe('CN');
  });
  it('handles single words and extra spaces', () => {
    expect(initials('  Python ')).toBe('P');
    expect(initials('')).toBe('');
  });
});

describe('decodeHtmlEntities', () => {
  it('decodes numeric and named entities from WordPress titles', () => {
    expect(
      decodeHtmlEntities(
        'DY Patil &#8211; Basic Technical English &amp; Personality Development',
      ),
    ).toBe('DY Patil – Basic Technical English & Personality Development');
    expect(decodeHtmlEntities('a &#x2014; b &quot;c&quot;')).toBe('a — b "c"');
  });
  it('leaves plain text and unknown entities alone', () => {
    expect(decodeHtmlEntities('Python & SQL')).toBe('Python & SQL');
    expect(decodeHtmlEntities('&bogus; &#0;')).toBe('&bogus; &#0;');
  });
});

describe('htmlToText', () => {
  it('drops tags and shortcodes and tidies whitespace', () => {
    expect(
      htmlToText(
        'Please note:\r\n\r\nZip it.<br/>Done &amp; dusted\r\n\r\n[secure_pdfnew url="https://x/a.pdf"]',
      ),
    ).toBe('Please note:\n\nZip it.\nDone & dusted');
    expect(htmlToText('<p>One</p><p>Two</p>')).toBe('One\nTwo');
  });
  it('handles empty input', () => {
    expect(htmlToText(null)).toBe('');
    expect(htmlToText('')).toBe('');
  });
});

describe('cleanTitle', () => {
  it('drops special characters but keeps letters, digits, spaces, "-" and "/"', () => {
    expect(cleanTitle('?JAVASCRIPT')).toBe('JAVASCRIPT');
    expect(cleanTitle('Module 1 - Intro!')).toBe('Module 1 - Intro');
    expect(cleanTitle('S-vyasa  (2025 - 2029)')).toBe('S-vyasa 2025 - 2029');
    expect(cleanTitle('Python &amp; ML')).toBe('Python ML');
    expect(cleanTitle('हिंदी पाठ 2')).toBe('हिंदी पाठ 2');
    expect(cleanTitle('?HTML/CSS')).toBe('HTML/CSS');
    expect(cleanTitle('Input / Output!')).toBe('Input / Output');
  });

  it('returns "" for empty input', () => {
    expect(cleanTitle(null)).toBe('');
    expect(cleanTitle(' ?? ')).toBe('');
  });
});

describe('cleanFileName', () => {
  it.each([
    ['Assignment 1.docx', 'Assignment 1'],
    ['Assignment-1.docx.pdf', 'Assignment-1'],
    ['Hands_On__Module_1.pdf', 'Hands On Module 1'],
    ['Case%20Study%20(SQL).pdf', 'Case Study SQL'],
    ['EPGC &#8211; Notes &amp; Slides.pptx', 'EPGC – Notes Slides'],
    ['Module 1.2 Basics', 'Module 1.2 Basics'],
    ['Input/Output Basics.pdf', 'Input/Output Basics'],
    [
      'Assignment 2 â€“ Function and Class',
      'Assignment 2 – Function and Class',
    ],
    ['Assignment 3 \u00e2\u0080\u0093 Function', 'Assignment 3 – Function'],
    ['Assignment 4 &acirc;&euro;&ldquo; Import', 'Assignment 4 – Import'],
    ['Assignment 5 â Inheritance', 'Assignment 5 – Inheritance'],
    ['?JAVASCRIPT notes...', 'JAVASCRIPT notes'],
    ['100% done.pdf', '100 done'],
    ['', ''],
    [null, ''],
  ])('%j → %j', (input, expected) => {
    expect(cleanFileName(input)).toBe(expected);
  });
});

describe('fixMojibake', () => {
  it('repairs UTF-8 read as Windows-1252 / Latin-1', () => {
    expect(fixMojibake('A â€“ B')).toBe('A – B');
    expect(fixMojibake('Itâ€™s')).toBe('It’s');
    expect(fixMojibake('CafÃ©')).toBe('Café');
    expect(fixMojibake('A \u00e2\u0080\u0093 B')).toBe('A – B');
    expect(fixMojibake('A Ã¢â‚¬â€œ B')).toBe('A – B'); // garbled twice
    expect(fixMojibake('A â€ B')).toBe('A – B'); // last byte lost
    expect(fixMojibake('A â B')).toBe('A – B');
  });

  it('leaves normal text alone', () => {
    for (const t of ['Café – déjà vu', 'Python — Sem 1', 'naïve', 'pâté']) {
      expect(fixMojibake(t)).toBe(t);
    }
  });
});
