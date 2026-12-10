/**
 * gsidem://{z}/{x}/{y} → 地理院の標高タイルを取得し、terrarium 形式の画像にして返す（PLAN §6）。
 * 変換そのものは gsidem.ts の純粋な関数。ここは取得と画像の読み書きだけ。
 */
import { addProtocol } from "maplibre-gl";
import { gsiToTerrariumInPlace } from "./gsidem.ts";

const GSI_DEM = "https://cyberjapandata.gsi.go.jp/xyz/dem_png/";
const TILE = 256;
let registered = false;

/** 0 m だけのタイル（タイルがない範囲 = 海域など） */
function flatTile(): Promise<ImageBitmap> {
  const canvas = new OffscreenCanvas(TILE, TILE);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgb(128, 0, 0)"; // terrarium の 0 m
  ctx.fillRect(0, 0, TILE, TILE);
  return createImageBitmap(canvas);
}

async function load(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const res = await fetch(`${url.replace("gsidem://", GSI_DEM)}.png`, { signal });
  if (res.status === 404) return flatTile();
  if (!res.ok) throw new Error(`GSI DEM ${res.status}: ${url}`);
  // 色の補正やアルファの乗算をさせない（画素値そのものが標高）
  const bitmap = await createImageBitmap(await res.blob(), {
    premultiplyAlpha: "none",
    colorSpaceConversion: "none",
  });
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0);
  const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  gsiToTerrariumInPlace(img.data);
  ctx.putImageData(img, 0, 0);
  return createImageBitmap(canvas);
}

export function registerGsiDemProtocol(): void {
  if (registered) return;
  registered = true;
  addProtocol("gsidem", async (params, abort) => ({
    data: await load(params.url, abort.signal),
  }));
}
