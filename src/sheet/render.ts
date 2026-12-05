/**
 * 図葉を 1 枚描く（DESIGN-SYSTEM §7、PLAN §3）。
 * 地図は図郭の範囲にちょうど合わせる（範囲 → 縦横比 → ズーム）。目盛と縮尺は地図から計算する。
 */
import { Map as MapLibreMap, type LayerSpecification, type SourceSpecification } from "maplibre-gl";
import { FRAMES, fitZoom, frameAspect, frameCenter } from "./frames.ts";
import { chooseStep, formatLat, formatLon, tickValues } from "./graticule.ts";
import { metersPerPixel, niceScale } from "./scale.ts";
import { renderLegend } from "./legend.ts";
import type { DayMap, SheetSpec, Theme, UiColors } from "./types.ts";

const TICK_MAX = 6;
const SCALE_MAX_PX = 160;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** UI の色の実値を読む（DESIGN-SYSTEM §1: 要素に color を当てて getComputedStyle で読む） */
function readUiColors(scope: HTMLElement): UiColors {
  const probe = el("span");
  probe.style.display = "none";
  scope.append(probe);
  const read = (token: string): string => {
    probe.style.color = `var(${token})`;
    return getComputedStyle(probe).color;
  };
  const colors: UiColors = {
    water: read("--map-water"),
    land: read("--map-land"),
    coast: read("--map-coast"),
    casing: read("--map-casing"),
    selection: read("--map-selection"),
    ink: read("--text-primary"),
  };
  probe.remove();
  return colors;
}

/** 基図: 水域の地・陸（下）と海岸線（上）。陸は行政区域を溶かしたもの（PLAN §2） */
function basemapParts(spec: SheetSpec, ui: UiColors): {
  sources: Record<string, SourceSpecification>;
  under: LayerSpecification[];
  over: LayerSpecification[];
} {
  if (spec.basemap === "none") return { sources: {}, under: [], over: [] };
  const url = new URL(`data/base/land_${spec.frame}.geojson`, document.baseURI).href;
  return {
    sources: { "base-land": { type: "geojson", data: url } },
    under: [
      { id: "base-water", type: "background", paint: { "background-color": ui.water } },
      { id: "base-land", type: "fill", source: "base-land", paint: { "fill-color": ui.land } },
    ],
    over: [
      {
        id: "base-coast",
        type: "line",
        source: "base-land",
        paint: { "line-color": ui.coast, "line-width": 0.75 },
      },
    ],
  };
}

export interface RenderedSheet {
  readonly element: HTMLElement;
  /** フォントと地図の描画（idle）がそろったら解決する */
  readonly ready: Promise<void>;
  destroy(): void;
}

export interface RenderOptions {
  /** 書き出し用: 図葉の高さを画面に合わせ、地図を余白に収める */
  readonly fit: boolean;
}

export function renderSheet(host: HTMLElement, day: DayMap, spec: SheetSpec, opts: RenderOptions): RenderedSheet {
  const frame = FRAMES[spec.frame];
  const theme: Theme = spec.theme;

  const article = el("article", "sheet");
  article.dataset.theme = theme;
  if (opts.fit) article.classList.add("sheet--fit");

  const head = el("header", "sheet-head");
  head.append(
    el("p", "sheet-kicker", `Day ${day.day} · ${day.theme}`),
    el("h1", "sheet-title", day.title),
    el("p", "sheet-title-en", day.titleEn),
  );

  const slot = el("div", "sheet-slot");
  const framed = el("div", "sheet-frame");
  const mapEl = el("div", "sheet-map");
  const ticks = el("div", "sheet-ticks");
  ticks.setAttribute("aria-hidden", "true");
  framed.append(mapEl, ticks);
  slot.append(framed);

  const foot = el("footer", "sheet-foot");
  const meta = el("div", "sheet-meta");
  const scaleEl = el("div", "sheet-scale");
  const attribution = el("ul", "sheet-attribution");
  for (const line of [...spec.attribution, ...(frame.outsideNote ? [frame.outsideNote] : [])]) {
    attribution.append(el("li", undefined, line));
  }
  meta.append(scaleEl, attribution);
  if (spec.provenance) meta.append(el("p", "sheet-provenance", spec.provenance));
  foot.append(renderLegend(spec.legend), meta);

  article.append(head, slot, foot);
  host.append(article);

  const ui = readUiColors(article);
  const base = basemapParts(spec, ui);
  const aspect = frameAspect(frame.bounds);

  const size = (): { w: number; h: number } => {
    const cs = getComputedStyle(slot);
    const availW = slot.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const availH = slot.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    let w = availW;
    if (opts.fit) w = Math.min(w, availH / aspect);
    w = Math.floor(w);
    return { w, h: Math.round(w * aspect) };
  };

  const applySize = (): { w: number; h: number } => {
    const s = size();
    framed.style.width = `${s.w}px`;
    framed.style.height = `${s.h}px`;
    return s;
  };

  const initial = applySize();
  const map = new MapLibreMap({
    container: mapEl,
    style: {
      version: 8,
      sources: { ...base.sources, ...spec.sources },
      layers: [...base.under, ...spec.buildLayers(theme, ui), ...base.over],
    },
    center: frameCenter(frame.bounds),
    zoom: fitZoom(frame.bounds, initial.w),
    interactive: spec.interactive ?? false,
    attributionControl: false,
    renderWorldCopies: false,
  });

  const drawFurniture = (): void => {
    ticks.replaceChildren();
    const b = map.getBounds();
    const lonStep = chooseStep(b.getEast() - b.getWest(), TICK_MAX);
    const latStep = chooseStep(b.getNorth() - b.getSouth(), TICK_MAX);
    for (const lon of tickValues(b.getWest(), b.getEast(), lonStep)) {
      const x = map.project([lon, b.getNorth()]).x;
      for (const side of ["top", "bottom"] as const) {
        const t = el("span", `tick tick--${side}`);
        t.style.left = `${x}px`;
        if (side === "top") t.append(el("span", "tick-label", formatLon(lon)));
        ticks.append(t);
      }
    }
    for (const lat of tickValues(b.getSouth(), b.getNorth(), latStep)) {
      const y = map.project([b.getWest(), lat]).y;
      for (const side of ["left", "right"] as const) {
        const t = el("span", `tick tick--${side}`);
        t.style.top = `${y}px`;
        if (side === "left") t.append(el("span", "tick-label", formatLat(lat)));
        ticks.append(t);
      }
    }

    const center = map.getCenter();
    const bar = niceScale(metersPerPixel(center.lat, map.getZoom()), SCALE_MAX_PX);
    const line = el("span", "scale-bar");
    line.style.width = `${bar.px}px`;
    scaleEl.replaceChildren(line, el("span", "scale-label", `${bar.label}（北緯 ${center.lat.toFixed(0)}° で）`));
  };

  const onResize = (): void => {
    const s = applySize();
    map.resize();
    map.jumpTo({ center: frameCenter(frame.bounds), zoom: fitZoom(frame.bounds, s.w) });
    drawFurniture();
  };
  const observer = new ResizeObserver(() => onResize());

  const ready = new Promise<void>((resolve) => {
    map.once("load", () => {
      drawFurniture();
      observer.observe(slot);
      Promise.all([document.fonts.ready, new Promise<void>((r) => map.once("idle", () => r()))]).then(() => resolve());
    });
  });

  return {
    element: article,
    ready,
    destroy() {
      observer.disconnect();
      map.remove();
      article.remove();
    },
  };
}
