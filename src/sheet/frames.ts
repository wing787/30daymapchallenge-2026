/**
 * 図郭（PLAN §2 趣向 A）。全日このどちらかを使い、範囲は変えない。
 * 計算はすべて Web メルカトル（北が上・回転なし）を前提にする。
 */
import framesJson from "./frames.json" with { type: "json" };

export type FrameName = "japan" | "kanto";

export interface Bounds {
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

export interface Frame {
  readonly name: FrameName;
  readonly label: string;
  readonly bounds: Bounds;
  /** 図郭の外にあって描かれないものの注記。出典欄に出す */
  readonly outsideNote?: string;
}

/** 範囲の正本は frames.json（Python のパイプラインも同じファイルを読む） */
export const FRAMES: Readonly<Record<FrameName, Frame>> = {
  japan: { name: "japan", ...framesJson.japan },
  kanto: { name: "kanto", ...framesJson.kanto },
};

/** MapLibre のズーム 0 での世界の幅（px） */
const WORLD_PX_AT_Z0 = 512;

/** 緯度 → 正規化したメルカトルの y（北端 0、南端 1） */
export function mercatorY(lat: number): number {
  const phi = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2;
}

/** 正規化したメルカトルの y → 緯度 */
export function latFromMercatorY(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}

/** 図郭の縦横比（高さ / 幅）。メルカトル上の px の比 */
export function frameAspect(b: Bounds): number {
  return (mercatorY(b.south) - mercatorY(b.north)) / ((b.east - b.west) / 360);
}

/** 図郭を幅 widthPx にちょうど収めるズーム */
export function fitZoom(b: Bounds, widthPx: number): number {
  const widthNorm = (b.east - b.west) / 360;
  return Math.log2(widthPx / (widthNorm * WORLD_PX_AT_Z0));
}

/** 図郭の中心（メルカトル上の中点。緯度の算術平均ではない） */
export function frameCenter(b: Bounds): [number, number] {
  const y = (mercatorY(b.north) + mercatorY(b.south)) / 2;
  return [(b.west + b.east) / 2, latFromMercatorY(y)];
}
