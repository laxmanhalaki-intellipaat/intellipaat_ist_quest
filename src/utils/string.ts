/** initials("Data Structures") → "DS" */
export function initials(text: string, max = 2): string {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, max)
    .map(word => word[0]!.toUpperCase())
    .join('');
}

const SMALL_WORDS = new Set(['and', '&', 'of', 'the', 'for', 'in', 'with']);

/** "Data Structures and Algorithms" → "DSA"; short titles stay ("Python"). */
export function skillShortName(title: string): string {
  if (title.length <= 16) return title;
  const letters = title
    .split(/\s+/)
    .filter(w => w && !SMALL_WORDS.has(w.toLowerCase()))
    .map(w => w[0]!.toUpperCase())
    .join('');
  return letters.length >= 2 ? letters : title;
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  euro: '€',
  trade: '™',
  copy: '©',
  reg: '®',
  acirc: 'â',
  atilde: 'ã',
  eacute: 'é',
  egrave: 'è',
  aacute: 'á',
  agrave: 'à',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ccedil: 'ç',
  ntilde: 'ñ',
  uuml: 'ü',
  ouml: 'ö',
  auml: 'ä',
  Acirc: 'Â',
  Atilde: 'Ã',
};

/** WordPress titles: "A &#8211; B &amp; C" → "A – B & C" */
export function decodeHtmlEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match, code: string) => {
      if (code[0] === '#') {
        const n =
          code[1] === 'x' || code[1] === 'X'
            ? parseInt(code.slice(2), 16)
            : parseInt(code.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n <= 0x10ffff
          ? String.fromCodePoint(n)
          : match;
      }
      return (
        NAMED_ENTITIES[code] ?? NAMED_ENTITIES[code.toLowerCase()] ?? match
      );
    },
  );
}

/** Windows-1252 characters for bytes 0x80–0x9F (the rest map 1:1 to Latin-1). */
const CP1252: Record<string, number> = {
  '€': 0x80,
  '‚': 0x82,
  ƒ: 0x83,
  '„': 0x84,
  '…': 0x85,
  '†': 0x86,
  '‡': 0x87,
  ˆ: 0x88,
  '‰': 0x89,
  Š: 0x8a,
  '‹': 0x8b,
  Œ: 0x8c,
  Ž: 0x8e,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
  '˜': 0x98,
  '™': 0x99,
  š: 0x9a,
  '›': 0x9b,
  œ: 0x9c,
  ž: 0x9e,
  Ÿ: 0x9f,
};
const CONTINUATION = `\\u0080-\\u00BF${Object.keys(CP1252).join('')}`;
/** a UTF-8 lead byte read as Latin-1 (Â–ô) followed by continuation bytes */
const MOJIBAKE = new RegExp(`[\\u00C2-\\u00F4][${CONTINUATION}]+`, 'g');

/**
 * UTF-8 text that was read as Windows-1252 / Latin-1 somewhere upstream:
 * "Assignment 2 â€“ Function" → "Assignment 2 – Function". Runs that don't
 * decode as UTF-8 are left as they are.
 */
export function fixMojibake(text: string): string {
  const once = (t: string) =>
    t.replace(MOJIBAKE, run => {
      const bytes = Array.from(run, ch => CP1252[ch] ?? ch.charCodeAt(0));
      try {
        return decodeURIComponent(
          bytes.map(b => `%${b.toString(16).padStart(2, '0')}`).join(''),
        );
      } catch {
        return run;
      }
    });
  // garbled twice ("Ã¢â‚¬â€œ") needs two passes
  let t = text;
  for (let i = 0; i < 3; i++) {
    const next = once(t);
    if (next === t) break;
    t = next;
  }
  // what's left of a dash whose last byte(s) were lost: "2 â€ Function", "2 â Function"
  return t.replace(/(^|\s)â[€\u0080]?(?=\s|$)/g, '$1–');
}

/**
 * Titles from the LMS: decodes entities, then keeps only letters (with their
 * accents / vowel signs), digits, spaces, dashes (- – —) and slashes; drops
 * "?" and other special characters, tidies spaces.
 * "?JAVASCRIPT" → "JAVASCRIPT", "Module 1 - Intro!" → "Module 1 - Intro",
 * "HTML/CSS" → "HTML/CSS"
 */
export function cleanTitle(text: string | null | undefined): string {
  if (!text) return '';
  return fixMojibake(decodeHtmlEntities(text))
    .replace(/[^\p{L}\p{M}\p{N}\p{Pd}\s/]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const FILE_EXTENSION =
  /(\.(pdf|docx?|pptx?|xlsx?|csv|txt|rtf|odt|ods|odp|zip|rar|png|jpe?g|gif|mp4|ipynb|py|sql|html?))+$/i;

/**
 * Document / attachment names: decodes entities and %20, drops file
 * extensions ("Assignment_1.docx.pdf" → "Assignment 1"), turns _ and + into
 * spaces, then keeps letters, digits, spaces, dashes, slashes and decimals
 * ("Module 1.2", "Input/Output"); other special characters go, as in cleanTitle.
 */
export function cleanFileName(text: string | null | undefined): string {
  if (!text) return '';
  let t = fixMojibake(decodeHtmlEntities(text)).trim();
  try {
    t = decodeURIComponent(t);
  } catch {
    // not URL-encoded ("100% done"): keep as is
  }
  return t
    .replace(FILE_EXTENSION, '')
    .replace(/[_+]+/g, ' ')
    .replace(/\.(?!\d)/g, ' ') // a dot not followed by a digit
    .replace(/(^|\D)\./g, '$1 ') // a dot not preceded by a digit
    .replace(/[^\p{L}\p{M}\p{N}\p{Pd}\s./]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** WordPress post HTML → plain text: drops tags and [shortcodes], decodes entities, tidies spaces. */
export function htmlToText(html: string | null | undefined): string {
  if (!html) return '';
  return decodeHtmlEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\[[^\]]*\]/g, ''),
  )
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
