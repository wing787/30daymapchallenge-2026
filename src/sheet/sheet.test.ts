import { test } from "node:test";
import assert from "node:assert/strict";
import { FRAMES, fitZoom, frameAspect, frameCenter, latFromMercatorY, mercatorY } from "./frames.ts";
import { chooseStep, formatLat, formatLon, tickValues } from "./graticule.ts";
import { formatDistance, metersPerPixel, niceScale } from "./scale.ts";
import { splitUrls } from "./attribution.ts";

test("mercatorY と逆関数が往復する", () => {
  for (const lat of [-60, 0, 23.5, 35.68, 46]) {
    assert.ok(Math.abs(latFromMercatorY(mercatorY(lat)) - lat) < 1e-9);
  }
});

test("全国図はほぼ正方形、関東図は縦長", () => {
  const j = frameAspect(FRAMES.japan.bounds);
  assert.ok(j > 0.95 && j < 1.1, `japan aspect ${j}`);
  assert.ok(frameAspect(FRAMES.kanto.bounds) > 1.05);
});

test("fitZoom: 幅を 2 倍にするとズームが 1 増える", () => {
  const b = FRAMES.japan.bounds;
  assert.ok(Math.abs(fitZoom(b, 2000) - fitZoom(b, 1000) - 1) < 1e-12);
});

test("frameCenter はメルカトル上の中点で、緯度の平均より北に寄る", () => {
  const b = FRAMES.japan.bounds;
  const [lng, lat] = frameCenter(b);
  assert.equal(lng, 135.75);
  assert.ok(lat > (b.south + b.north) / 2);
});

test("目盛の間隔: 全国図は 5°、関東図は 30′", () => {
  assert.equal(chooseStep(26.5, 6), 300);
  assert.equal(chooseStep(2.6, 6), 30);
});

test("tickValues は端を含まず、分の倍数だけを返す", () => {
  assert.deepEqual(tickValues(122.5, 149, 300), [125, 130, 135, 140, 145]);
  assert.deepEqual(tickValues(35, 36, 30), [35.5]);
  assert.deepEqual(tickValues(138.4, 141, 30), [138.5, 139, 139.5, 140, 140.5]);
});

test("経緯度の表記", () => {
  assert.equal(formatLon(138.5), "138°30′E");
  assert.equal(formatLon(140), "140°E");
  assert.equal(formatLat(36), "36°N");
  assert.equal(formatLat(35.25), "35°15′N");
  assert.equal(formatLon(-0.5), "0°30′W");
  assert.equal(formatLat(0), "0°");
});

test("metersPerPixel: 赤道・ズーム 0 は地球の周長 / 512", () => {
  assert.ok(Math.abs(metersPerPixel(0, 0) - 78271.517) < 0.01);
  assert.ok(Math.abs(metersPerPixel(60, 0) - 78271.517 / 2) < 0.01);
});

test("niceScale は上限以下の 1・2・5 系列を選ぶ", () => {
  const s = niceScale(1000, 160); // 上限 160 km
  assert.equal(s.meters, 100_000);
  assert.equal(s.px, 100);
  assert.equal(s.label, "100 km");
  assert.equal(niceScale(10, 30).meters, 200);
  assert.equal(formatDistance(500), "500 m");
});

test("出典の URL を切り出す: 全角の括弧は URL に含めない", () => {
  assert.deepEqual(splitUrls("出典：地理院タイル（https://maps.gsi.go.jp/development/ichiran.html）"), [
    { text: "出典：地理院タイル（" },
    { text: "https://maps.gsi.go.jp/development/ichiran.html", href: "https://maps.gsi.go.jp/development/ichiran.html" },
    { text: "）" },
  ]);
  assert.deepEqual(splitUrls("URL なし"), [{ text: "URL なし" }]);
});
