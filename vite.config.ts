import { cp } from "node:fs/promises";
import { existsSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  // GitHub Pages はリポジトリ名の下に置かれる。相対パスにしておけば名前に依存しない。
  base: "./",
  // MapLibre 6 はワーカーを本体からの相対 URL で読む。事前バンドルすると位置がずれるので外す。
  // 本番ビルドでは src/lib/maplibreWorker.ts で URL を明示している（2026-12-06 確認）。
  optimizeDeps: { exclude: ["maplibre-gl"] },
  plugins: [
    {
      // 一覧のサムネイルに、書き出した PNG（out/）をそのまま使う
      name: "copy-out-png",
      apply: "build",
      async closeBundle() {
        if (existsSync("out")) await cp("out", "dist/out", { recursive: true });
      },
    },
  ],
});
