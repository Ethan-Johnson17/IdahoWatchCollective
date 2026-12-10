// Reads YouTube's public RSS feeds (no API key, no quota):
//   https://www.youtube.com/feeds/videos.xml?playlist_id=PL...
// Each feed lists a playlist's 15 most recent additions. No dependencies:
// runs in Deno (the content function) and in Node.
import { decodeEntities } from './blocks.ts';

export type Video = {
  id: string;
  title: string;
  /** The opening paragraphs of the description, without links, hashtags or sign-offs. */
  summary: string;
  published: string;
  thumbnail: string;
  url: string;
  /** A vertical YouTube Short. */
  short: boolean;
};

export const feedUrl = (playlistId: string) =>
  `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`;

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
  return m ? decodeEntities(m[1]).trim() : '';
};

/** Keeps the description's opening prose and drops links, hashtags and emoji-led sign-off lines. */
export function summarize(description: string) {
  const out: string[] = [];
  for (const para of description.split(/\n\s*\n/)) {
    const lines = para.split('\n').map((l) => l.trim()).filter(Boolean);
    const prose = lines.filter((l) =>
      !/https?:\/\//.test(l) && !/^#/.test(l) && !/^[^\p{L}\p{N}"“']/u.test(l) && !/:\s*$/.test(l));
    if (!prose.length) {
      if (out.length) break; // the sign-off block has started
      continue;
    }
    out.push(prose.join(' '));
    if (out.length === 3) break;
  }
  return out.join('\n\n');
}

export function parseFeed(xml: string): Video[] {
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((e) => {
    const id = tag(e, 'yt:videoId');
    if (!/^[\w-]{6,20}$/.test(id)) return [];
    const raw = tag(e, 'title');
    return [{
      id,
      title: raw.replace(/\s*#[\p{L}\p{N}_]+/gu, '').trim() || raw,
      summary: summarize(tag(e, 'media:description')),
      published: tag(e, 'published'),
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${id}`,
      short: /#shorts\b/i.test(raw) || /\/shorts\//.test(e),
    }];
  });
}
