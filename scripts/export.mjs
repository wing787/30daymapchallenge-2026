// SNS 用の PNG を書き出す（PLAN §3）。
// playwright-core + 手元の Chrome を使う（ブラウザのダウンロードはしない）。
//
//   npm run export            # 全日
//   npm run export -- 17 20   # 指定した日だけ
//
// 出力: out/dNN.png（1 枚目）、out/dNN-2.png（2 枚目以降）。1200×1500 CSS px、deviceScaleFactor 2。
import { mkdir, readdir } from "node:fs/promises";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const VIEWPORT = { width: 1200, height: 1500 };
const TIMEOUT_MS = 120_000;
const pad = (n) => String(n).padStart(2, "0");

async function listDays() {
  const files = await readdir(new URL("../src/days/", import.meta.url));
  return files
    .map((f) => /^d(\d{2})_.*\.ts$/.exec(f))
    .filter(Boolean)
    .map((m) => Number(m[1]));
}

const requested = process.argv.slice(2).map(Number).filter(Number.isInteger);
const days = requested.length > 0 ? requested : await listDays();

const server = await createServer({ server: { port: 0 }, logLevel: "warn" });
await server.listen();
const base = server.resolvedUrls.local[0];

const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 2 });
await mkdir(new URL("../out/", import.meta.url), { recursive: true });

let failed = 0;
try {
  for (const day of days) {
    let count = 1;
    for (let sheet = 0; sheet < count; sheet++) {
      const page = await context.newPage();
      page.on("pageerror", (err) => console.error(`  [d${pad(day)}] ${err.message}`));
      await page.goto(`${base}?day=${pad(day)}&sheet=${sheet}&export`);
      count = await page
        .waitForFunction(() => window.__sheetCount, null, { timeout: 30_000 })
        .then((h) => h.jsonValue())
        .catch(() => 0);
      if (count === 0) {
        console.error(`d${pad(day)}: 図葉がない`);
        failed++;
        await page.close();
        break;
      }
      const t0 = performance.now();
      const ok = await page
        .waitForFunction(() => window.__sheetReady === true || window.__sheetError, null, { timeout: TIMEOUT_MS })
        .then(() => page.evaluate(() => !window.__sheetError));
      const file = `out/d${pad(day)}${sheet === 0 ? "" : `-${sheet + 1}`}.png`;
      if (ok) {
        await page.screenshot({ path: file });
        console.log(`${file}  (${((performance.now() - t0) / 1000).toFixed(1)} s)`);
      } else {
        console.error(`${file}: 描画に失敗`);
        failed++;
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
process.exitCode = failed > 0 ? 1 : 0;
