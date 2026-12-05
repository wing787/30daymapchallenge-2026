/**
 * MapLibre 6 のワーカーの URL を明示する。
 * 本体は実行時に new URL("./maplibre-gl-worker.mjs", import.meta.url) を組み立てるので、
 * Vite の本番ビルドがワーカーを検出できず、出力に含まれない（2026-12-06 確認）。
 * ?url で資産として出力させ、その URL を渡す。ワーカーは他のファイルを import しない単独のファイル。
 */
import { setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

setWorkerUrl(workerUrl);
