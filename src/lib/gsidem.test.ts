import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeGsi, encodeTerrarium, gsiToTerrariumInPlace } from "./gsidem.ts";

const terrarium = (r: number, g: number, b: number) => r * 256 + g + b / 256 - 32768;

test("地理院の符号化を読む: 正・0・負・データなし", () => {
  assert.equal(decodeGsi(0, 0, 0), 0);
  // 3776.12 m → x = 377612 = 0x05C30C
  assert.ok(Math.abs(decodeGsi(0x05, 0xc3, 0x0c)! - 3776.12) < 1e-9);
  // -1.00 m → x = 2^24 - 100 = 0xFFFF9C
  assert.ok(Math.abs(decodeGsi(0xff, 0xff, 0x9c)! + 1) < 1e-9);
  assert.equal(decodeGsi(128, 0, 0), null);
});

test("terrarium への変換は 1/256 m の精度で往復する", () => {
  for (const h of [0, 3776.12, -1, -10.5, 0.01, 1234.56]) {
    const [r, g, b] = encodeTerrarium(h);
    assert.ok(Math.abs(terrarium(r, g, b) - h) <= 1 / 256, `h=${h}`);
  }
});

test("画素列の変換: データなしと透過は 0 m になり、不透明になる", () => {
  const px = new Uint8ClampedArray([
    0x05, 0xc3, 0x0c, 255, // 3776.12 m
    128, 0, 0, 255, // データなし
    10, 20, 30, 0, // 透過
  ]);
  gsiToTerrariumInPlace(px);
  assert.ok(Math.abs(terrarium(px[0]!, px[1]!, px[2]!) - 3776.12) <= 1 / 256);
  assert.equal(terrarium(px[4]!, px[5]!, px[6]!), 0);
  assert.equal(terrarium(px[8]!, px[9]!, px[10]!), 0);
  assert.deepEqual([px[3], px[7], px[11]], [255, 255, 255]);
});
