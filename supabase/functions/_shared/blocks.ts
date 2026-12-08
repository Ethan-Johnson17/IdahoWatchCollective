// Turns a WordPress post's rendered HTML into the app's article blocks
// (headings, paragraphs, lists, quotes, tables and videos), so the app can show it
// natively on web, iOS and Android without an HTML renderer.
//
// The Journal is built with WPBakery, so the HTML carries [vc_*] shortcodes and
// embedded product grids and "related posts" widgets. Shortcodes are dropped
// (a [vc_video] becomes a video block, and a [vc_raw_html] block, which WPBakery
// stores base64-encoded, is decoded and read like the rest) and widgets are skipped.
// No dependencies: runs in Deno (the content function) and in Node.

export type Inline = { text: string; bold?: boolean; italic?: boolean; href?: string };
export type Block =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; inlines: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'quote'; inlines: Inline[] }
  | { type: 'video'; url: string }
  | { type: 'table'; head: string[]; rows: string[][] };

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', deg: '°', times: '×', plusmn: '±', reg: '®', trade: '™', copy: '©',
};
export function decodeEntities(s: string) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return NAMED[e.toLowerCase()] ?? m;
  });
}

// Everything inside these is page furniture, not the article.
const SKIP = new Set(['article', 'section', 'figure', 'nav', 'aside', 'script', 'style', 'iframe', 'form', 'noscript', 'svg', 'button']);
const VOID = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr']);

function attr(attrs: string, name: string) {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decodeEntities(m[2] ?? m[3] ?? '') : undefined;
}

/** Joins neighbouring runs with the same marks and tidies whitespace. */
function tidy(runs: Inline[]): Inline[] {
  const out: Inline[] = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    if (last && !!last.bold === !!r.bold && !!last.italic === !!r.italic && last.href === r.href) last.text += r.text;
    else out.push({ ...r });
  }
  for (const r of out) r.text = r.text.replace(/[ \t\r\n\f]+/g, ' ');
  if (out.length) {
    out[0].text = out[0].text.replace(/^ +/, '');
    out[out.length - 1].text = out[out.length - 1].text.replace(/ +$/, '');
  }
  return out.filter((r) => r.text.length > 0).map((r) => {
    const clean: Inline = { text: r.text };
    if (r.bold) clean.bold = true;
    if (r.italic) clean.italic = true;
    if (r.href) clean.href = r.href;
    return clean;
  });
}

export function htmlToBlocks(html: string): Block[] {
  // A [vc_video link="..."] becomes a tag we can see below; other shortcodes go.
  // WPBakery's quotes arrive as entities (&#8221; &#8243;), so match loosely.
  let src = html.replace(/\[vc_raw_html[^\]]*\]([\s\S]*?)\[\/vc_raw_html\]/gi, (_m, body: string) => {
    try {
      return decodeURIComponent(atob(body.replace(/<[^>]*>|\s/g, '')));
    } catch {
      return '';
    }
  });
  src = src.replace(/\[vc_video[^\]]*?link=(?:&#\d+;|[^a-z\]])*(https?:\/\/[^\s\]"'&]+(?:&amp;[^\s\]"'&]+)*)[^\]]*\]/gi,
    (_m, url: string) => `<x-video src="${decodeEntities(url)}"></x-video>`);
  src = src.replace(/\[\/?vc_[^\]]*\]/gi, '');

  const blocks: Block[] = [];
  let skip = 0; // depth inside a SKIP element
  let rowIsHead = false;
  let bold = 0, italic = 0;
  const links: (string | undefined)[] = [];
  let runs: Inline[] | null = null; // the paragraph, heading, quote or list item being read
  let kind: 'p' | 'h2' | 'h3' | 'quote' | 'li' | null = null;
  const lists: { ordered: boolean; items: Inline[][] }[] = [];
  let table: { head: string[]; rows: string[][]; inHead: boolean; row: string[] | null; cell: string | null } | null = null;

  const flush = () => {
    if (!runs || !kind) return;
    const inl = tidy(runs);
    const text = inl.map((r) => r.text).join('');
    if (kind === 'li') {
      if (text) lists[lists.length - 1]?.items.push(inl);
    } else if (text) {
      if (kind === 'h2' || kind === 'h3') blocks.push({ type: 'heading', level: kind === 'h2' ? 2 : 3, text });
      else if (kind === 'quote') blocks.push({ type: 'quote', inlines: inl });
      else blocks.push({ type: 'paragraph', inlines: inl });
    }
    runs = null;
    kind = null;
  };
  const start = (k: NonNullable<typeof kind>) => { flush(); runs = []; kind = k; };

  const token = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)([^>]*)>|([^<]+)/g;
  for (let m = token.exec(src); m; m = token.exec(src)) {
    const [, closing, rawTag, attrs, text] = m;
    if (text !== undefined) {
      if (skip) continue;
      const t = decodeEntities(text);
      if (table) {
        if (table.cell !== null) table.cell += t;
        continue;
      }
      if (!runs) {
        if (!t.trim()) continue;
        start(lists.length ? 'li' : 'p'); // loose text, as WPBakery often leaves it
      }
      runs!.push({ text: t, bold: bold > 0, italic: italic > 0, href: links[links.length - 1] });
      continue;
    }
    if (!rawTag) continue; // comment
    const tag = rawTag.toLowerCase();
    const selfClosing = VOID.has(tag) || /\/\s*$/.test(attrs);

    if (SKIP.has(tag)) {
      if (selfClosing) continue;
      skip += closing ? -1 : 1;
      if (skip < 0) skip = 0;
      continue;
    }
    if (skip) continue;

    if (table && tag !== 'table') {
      // Inside a table only rows and cells matter; cell text is kept plain.
      if (tag === 'thead') table.inHead = !closing;
      else if (tag === 'tr' && !closing) table.row = [];
      else if (tag === 'tr' && table.row) {
        if (table.row.some(Boolean)) {
          if (table.inHead || (!table.head.length && !table.rows.length && rowIsHead)) table.head = table.row;
          else table.rows.push(table.row);
        }
        table.row = null;
        rowIsHead = false;
      } else if ((tag === 'td' || tag === 'th') && !closing) {
        table.cell = '';
        if (tag === 'th') rowIsHead = true;
      } else if ((tag === 'td' || tag === 'th') && table.cell !== null) {
        table.row?.push(table.cell.replace(/\s+/g, ' ').trim());
        table.cell = null;
      } else if (tag === 'br' && table.cell !== null) table.cell += ' ';
      continue;
    }
    if (tag === 'table') {
      if (!closing) {
        flush();
        table = { head: [], rows: [], inHead: false, row: null, cell: null };
      } else if (table) {
        if (table.rows.length) blocks.push({ type: 'table', head: table.head, rows: table.rows });
        table = null;
      }
      continue;
    }

    if (closing) {
      switch (tag) {
        case 'p': case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': case 'blockquote': case 'li':
          flush(); break;
        case 'ul': case 'ol': {
          flush();
          const list = lists.pop();
          if (list?.items.length) blocks.push({ type: 'list', ordered: list.ordered, items: list.items });
          break;
        }
        case 'strong': case 'b': bold = Math.max(0, bold - 1); break;
        case 'em': case 'i': italic = Math.max(0, italic - 1); break;
        case 'a': links.pop(); break;
      }
      continue;
    }
    switch (tag) {
      case 'p': if (kind !== 'li' && kind !== 'quote') start('p'); break;
      case 'h1': case 'h2': start('h2'); break;
      case 'h3': case 'h4': case 'h5': case 'h6': start('h3'); break;
      case 'blockquote': start('quote'); break;
      case 'ul': case 'ol': flush(); lists.push({ ordered: tag === 'ol', items: [] }); break;
      case 'li': start('li'); break;
      case 'strong': case 'b': bold++; break;
      case 'em': case 'i': italic++; break;
      case 'a': {
        const href = attr(attrs, 'href');
        links.push(href && /^https?:\/\//i.test(href) ? href : undefined);
        break;
      }
      case 'br': if (runs) (runs as Inline[]).push({ text: ' ' }); break;
      case 'x-video': {
        flush();
        const url = attr(attrs, 'src');
        if (url) blocks.push({ type: 'video', url });
        break;
      }
    }
  }
  flush();
  // A heading with nothing after it is a widget title ("Discover More Watch Articles").
  while (blocks.length && blocks[blocks.length - 1].type === 'heading') blocks.pop();
  return blocks;
}

/** Plain text of the blocks, e.g. for a reading-time estimate. */
export function blocksText(blocks: Block[]) {
  return blocks.map((b) =>
    b.type === 'heading' ? b.text
    : b.type === 'list' ? b.items.map((i) => i.map((r) => r.text).join('')).join(' ')
    : b.type === 'video' ? ''
    : b.type === 'table' ? [...b.head, ...b.rows.flat()].join(' ')
    : b.inlines.map((r) => r.text).join('')).join(' ');
}

/** Minutes to read at about 230 words a minute, at least 1. */
export function readMinutes(blocks: Block[]) {
  const words = blocksText(blocks).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 230));
}
