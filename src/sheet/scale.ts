/**
 * 縮尺（PLAN §3「図葉の部品」）。中心緯度の m/px から切りのよい長さを選ぶ純粋な関数。
 * メルカトルなので縮尺は緯度で変わる。どの緯度での縮尺かを表記に添える。
 */

const EARTH_RADIUS_M = 6378137;
const WORLD_PX_AT_Z0 = 512;

/** 緯度 lat、ズーム zoom での 1 px あたりの地上距離（m） */
export function metersPerPixel(lat: number, zoom: number): number {
  return (2 * Math.PI * EARTH_RADIUS_M * Math.cos((lat * Math.PI) / 180)) / (WORLD_PX_AT_Z0 * 2 ** zoom);
}

export interface ScaleBar {
  readonly meters: number;
  readonly px: number;
  readonly label: string;
}

/** maxPx 以下で最も長い、1・2・5 × 10^n m の長さ */
export function niceScale(mPerPx: number, maxPx: number): ScaleBar {
  if (!(mPerPx > 0) || !(maxPx > 0)) throw new RangeError("mPerPx and maxPx must be positive");
  const maxM = mPerPx * maxPx;
  const pow = 10 ** Math.floor(Math.log10(maxM));
  const meters = [5, 2, 1].map((f) => f * pow).find((m) => m <= maxM) ?? pow;
  return { meters, px: meters / mPerPx, label: formatDistance(meters) };
}

export function formatDistance(meters: number): string {
  return meters >= 1000 ? `${meters / 1000} km` : `${meters} m`;
}
