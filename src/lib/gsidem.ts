/**
 * 地理院の標高タイル（dem_png）の符号化 → terrarium 形式の変換（PLAN §6）。純粋な関数。
 *
 * 地理院: x = 2^16 R + 2^8 G + B
 *   x <  2^23 → h = 0.01 x (m)
 *   x =  2^23 → データなし
 *   x >  2^23 → h = 0.01 (x − 2^24) (m)
 * terrarium: h = 256 R + G + B / 256 − 32768
 */

const TWO_23 = 2 ** 23;
const TWO_24 = 2 ** 24;

/** 地理院の 1 画素 → 標高（m）。データなしは null */
export function decodeGsi(r: number, g: number, b: number): number | null {
  const x = r * 65536 + g * 256 + b;
  if (x === TWO_23) return null;
  return x < TWO_23 ? x * 0.01 : (x - TWO_24) * 0.01;
}

/** 標高（m）→ terrarium の RGB */
export function encodeTerrarium(h: number): [number, number, number] {
  const v = Math.min(Math.max(h + 32768, 0), 65535.99609375);
  const r = Math.floor(v / 256);
  const g = Math.floor(v - r * 256);
  const b = Math.round((v - Math.floor(v)) * 256) & 0xff;
  return [r, g, b];
}

/**
 * RGBA の画素列をその場で書き換える。データなしは noData（既定 0 m）にする。
 * 透過の画素（a = 0）もデータなしとして扱う。
 */
export function gsiToTerrariumInPlace(rgba: Uint8ClampedArray, noData = 0): void {
  for (let i = 0; i < rgba.length; i += 4) {
    const a = rgba[i + 3]!;
    const h = a === 0 ? null : decodeGsi(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!);
    const [r, g, b] = encodeTerrarium(h ?? noData);
    rgba[i] = r;
    rgba[i + 1] = g;
    rgba[i + 2] = b;
    rgba[i + 3] = 255;
  }
}
