// Writes each Learn guide in src/content/guides.ts as WordPress-ready HTML, so staff
// can publish it in the Simmons Journal. Usage: npm run export:guides
//
// In WordPress: Posts → Add New, paste the file's contents into a Custom HTML block
// (or the Code editor), set the slug to the file name, and file it under Watches.
// Once it's live, the app shows the Journal's version in place of the bundled one.
import fs from 'node:fs';
import path from 'node:path';
import { guides } from '../src/content/guides.ts';
import { markdownToBlocks } from '../src/lib/markdown.ts';
import type { Block, Inline } from '../src/lib/types.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const runs = (inl: Inline[]) => inl.map((r) => {
  let t = esc(r.text);
  if (r.italic) t = `<em>${t}</em>`;
  if (r.bold) t = `<strong>${t}</strong>`;
  if (r.href) t = `<a href="${esc(r.href)}">${t}</a>`;
  return t;
}).join('');
const html = (b: Block) => {
  switch (b.type) {
    case 'heading': return `<h${b.level}>${esc(b.text)}</h${b.level}>`;
    case 'paragraph': return `<p>${runs(b.inlines)}</p>`;
    case 'quote': return `<blockquote><p>${runs(b.inlines)}</p></blockquote>`;
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      return `<${tag}>\n${b.items.map((i) => `  <li>${runs(i)}</li>`).join('\n')}\n</${tag}>`;
    }
    case 'video': return `<p><a href="${esc(b.url)}">Watch the video</a></p>`;
    case 'table': return `<table>\n${[b.head, ...b.rows].filter((r) => r.length).map((r) => `  <tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('\n')}\n</table>`;
  }
};

const out = path.join(import.meta.dirname, '..', 'docs', 'learn-articles');
fs.mkdirSync(out, { recursive: true });
const index = ['# Learn articles ready for the Journal', '',
  'Written for the Collective and bundled in the app. To publish one in the Simmons Journal:', '',
  '1. In WordPress, go to Posts → Add New and enter the title below.',
  '2. Add a Custom HTML block and paste in the contents of the article’s `.html` file.',
  '3. Set the post’s URL slug to the slug below, exactly, and tick the **Watches** category.',
  '4. Add a featured image and publish.', '',
  'Once it’s live, the app shows the Journal’s version, with its image, instead of the bundled copy. Edit it in WordPress from then on.', '',
  'Regenerate these files after changing `src/content/guides.ts` with `npm run export:guides`.', '',
  '| Title | Topic | Slug | Excerpt |', '| --- | --- | --- | --- |'];
for (const g of guides) {
  fs.writeFileSync(path.join(out, `${g.slug}.html`), markdownToBlocks(g.body).map(html).join('\n\n') + '\n');
  index.push(`| ${g.title} | ${g.topic} | \`${g.slug}\` | ${g.excerpt} |`);
}
fs.writeFileSync(path.join(out, 'README.md'), index.join('\n') + '\n');
console.log(`Wrote ${guides.length} articles to docs/learn-articles/`);
