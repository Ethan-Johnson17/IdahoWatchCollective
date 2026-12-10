/** The video ID in a YouTube watch, short, embed or youtu.be link, or null. */
export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|v\/)|youtu\.be\/)([\w-]{6,20})/i);
  return m ? m[1] : null;
}

/** The start time in seconds from a link's t= parameter ("62", "62s" or "1m2s"). */
export function youtubeStart(url: string): number {
  const t = url.match(/[?&]t=([\dhms]+)/)?.[1];
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const part = (u: string) => Number(t.match(new RegExp(`(\\d+)${u}`))?.[1] ?? 0);
  return part('h') * 3600 + part('m') * 60 + part('s');
}
