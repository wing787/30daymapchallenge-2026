import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans-condensed/400.css";
import "@fontsource/ibm-plex-sans-condensed/500.css";
import "@fontsource/ibm-plex-sans-jp/400.css";
import "@fontsource/ibm-plex-sans-jp/500.css";
import "maplibre-gl/dist/maplibre-gl.css";
import "@wing787/geo-ui/tokens.css";
import "@wing787/geo-ui/base.css";
import "./sheet/sheet.css";
import "./app.css";

import "./lib/maplibreWorker.ts";
import { DAYS, findDay } from "./days/index.ts";
import { renderSheet } from "./sheet/render.ts";

declare global {
  interface Window {
    /** 書き出し（scripts/export.mjs）が待つ印 */
    __sheetReady?: boolean;
    __sheetError?: string;
    /** その日の図葉の枚数 */
    __sheetCount?: number;
  }
}

const app = document.getElementById("app")!;
const params = new URLSearchParams(location.search);
const pad = (n: number): string => String(n).padStart(2, "0");

function renderIndex(): void {
  document.title = "30DayMapChallenge 2026";
  const header = document.createElement("header");
  header.className = "index-head";
  header.innerHTML = `
    <h1>30DayMapChallenge 2026</h1>
    <p>同じ 2 つの図郭（全国図・関東図）に、30 のテーマを描く。</p>
    <p lang="en">Thirty maps drawn inside the same two map frames — Japan and the Kanto region.</p>`;
  const list = document.createElement("ol");
  list.className = "index-list";
  for (const d of DAYS) {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = `?day=${pad(d.day)}`;
    const img = document.createElement("img");
    img.src = `out/d${pad(d.day)}.png`;
    img.alt = "";
    img.loading = "lazy";
    img.onerror = () => img.remove();
    const label = document.createElement("span");
    label.textContent = `Day ${d.day} · ${d.theme}`;
    const title = document.createElement("strong");
    title.textContent = d.title;
    a.append(img, label, title);
    li.append(a);
    list.append(li);
  }
  app.replaceChildren(header, list);
}

async function renderDay(dayNo: number, sheetIndex: number | null, exportMode: boolean): Promise<void> {
  const day = findDay(dayNo);
  if (!day) {
    app.textContent = `Day ${dayNo} はまだありません。一覧に戻って、ほかの日を選んでください。`;
    window.__sheetCount = 0;
    return;
  }
  document.title = `Day ${day.day} · ${day.title} — 30DayMapChallenge 2026`;
  window.__sheetCount = day.sheets.length;
  await day.prepare?.();

  const sheets = sheetIndex === null ? day.sheets : day.sheets.slice(sheetIndex, sheetIndex + 1);
  if (exportMode) document.body.classList.add("is-export");
  else {
    const back = document.createElement("nav");
    back.className = "day-nav";
    back.innerHTML = `<a href="./">一覧に戻る</a>`;
    app.append(back);
  }

  const rendered = sheets.map((spec) => renderSheet(app, day, spec, { export: exportMode }));
  if (day.exception && !exportMode) {
    const note = document.createElement("p");
    note.className = "day-exception";
    note.textContent = `geo-ui の作法からの例外: ${day.exception}`;
    app.append(note);
  }
  await Promise.all(rendered.map((r) => r.ready));
  window.__sheetReady = true;
}

const dayParam = params.get("day");
if (dayParam === null) {
  renderIndex();
} else {
  const sheetParam = params.get("sheet");
  renderDay(Number(dayParam), sheetParam === null ? null : Number(sheetParam), params.has("export")).catch(
    (err: unknown) => {
      window.__sheetError = String(err);
      throw err;
    },
  );
}
