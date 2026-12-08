import type { Block, Inline } from './types';

// The small Markdown subset the bundled Learn guides are written in (see
// src/content/guides.ts), turned into the same blocks as Journal posts.

/** **bold**, *italic* and [text](https://...) inside a line. */
export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push(...parseInline(m[1]).map((r) => ({ ...r, bold: true })));
    else if (m[2] !== undefined) out.push(...parseInline(m[2]).map((r) => ({ ...r, italic: true })));
    else out.push({ text: m[3], href: m[4] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

export function markdownToBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: Inline[][] } | null = null;

  const endPara = () => {
    if (para.length) blocks.push({ type: 'paragraph', inlines: parseInline(para.join(' ')) });
    para = [];
  };
  const endList = () => {
    if (list) blocks.push({ type: 'list', ...list });
    list = null;
  };

  for (const raw of md.split('\n')) {
    const line = raw.trim();
    let m: RegExpMatchArray | null;
    if (!line) {
      endPara();
      endList();
    } else if ((m = line.match(/^(#{2,3})\s+(.*)$/))) {
      endPara();
      endList();
      blocks.push({ type: 'heading', level: m[1].length === 2 ? 2 : 3, text: m[2] });
    } else if ((m = line.match(/^(-|\d+\.)\s+(.*)$/))) {
      endPara();
      const ordered = m[1] !== '-';
      if (list && list.ordered !== ordered) endList();
      list ??= { ordered, items: [] };
      list.items.push(parseInline(m[2]));
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      endPara();
      endList();
      blocks.push({ type: 'quote', inlines: parseInline(m[1]) });
    } else if (list) {
      // A wrapped line continues the last list item.
      const items: Inline[][] = (list as { items: Inline[][] }).items;
      items[items.length - 1].push({ text: ' ' }, ...parseInline(line));
    } else {
      para.push(line);
    }
  }
  endPara();
  endList();
  return blocks;
}

/** Minutes to read at about 230 words a minute, at least 1. */
export function readMinutes(blocks: Block[]) {
  const text = blocks.map((b) =>
    b.type === 'heading' ? b.text
    : b.type === 'list' ? b.items.flat().map((r) => r.text).join(' ')
    : b.type === 'table' ? [...b.head, ...b.rows.flat()].join(' ')
    : b.type === 'video' ? ''
    : b.inlines.map((r) => r.text).join('')).join(' ');
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 230));
}
