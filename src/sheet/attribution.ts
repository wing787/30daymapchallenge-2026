/**
 * 出典の文の中の URL をリンクにする。地理院タイルは「一覧ページへのリンクを付ける」ことが利用の条件。
 * 分割だけを行う純粋な関数（DOM は render.ts で作る）。
 */

export interface AttributionPart {
  readonly text: string;
  readonly href?: string;
}

/** 全角の括弧や句読点は URL に含めない */
const URL_RE = /https?:\/\/[^\s（）()「」、。]+/g;

export function splitUrls(line: string): AttributionPart[] {
  const parts: AttributionPart[] = [];
  let last = 0;
  for (const m of line.matchAll(URL_RE)) {
    const start = m.index;
    if (start > last) parts.push({ text: line.slice(last, start) });
    parts.push({ text: m[0], href: m[0] });
    last = start + m[0].length;
  }
  if (last < line.length) parts.push({ text: line.slice(last) });
  return parts;
}
