/**
 * 凡例を配色の配列から描く（地図と凡例で色を二重に定義しない。PLAN §3）。
 */
import type { LegendSpec } from "./types.ts";

const defaultFormat = (v: number): string => v.toLocaleString("ja-JP");

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function swatch(color: string): HTMLElement {
  const s = el("span", "legend-swatch");
  s.style.backgroundColor = color;
  return s;
}

export function renderLegend(spec: LegendSpec): HTMLElement {
  const root = el("section", "legend");
  const head = el("h2", "legend-title", spec.title);
  if ("unit" in spec && spec.unit) head.append(el("span", "legend-unit", `（${spec.unit}）`));
  root.append(head);

  switch (spec.type) {
    case "continuous": {
      const fmt = spec.format ?? defaultFormat;
      const bar = el("div", "legend-ramp");
      const min = spec.stops[0]![0];
      const max = spec.stops[spec.stops.length - 1]![0];
      const parts = spec.stops.map(([v, c]) => `${c} ${(((v - min) / (max - min)) * 100).toFixed(2)}%`);
      bar.style.backgroundImage = `linear-gradient(to right, ${parts.join(", ")})`;
      const labels = el("div", "legend-ramp-labels");
      labels.append(el("span", undefined, fmt(min)), el("span", undefined, fmt(max)));
      root.append(bar, labels);
      break;
    }
    case "classed":
    case "diverging": {
      const fmt = spec.format ?? defaultFormat;
      const list = el("ol", "legend-classes");
      spec.colors.forEach((color, i) => {
        const lo = i === 0 ? undefined : spec.edges[i - 1];
        const hi = spec.edges[i];
        const label =
          lo === undefined ? `${fmt(hi!)} 未満` : hi === undefined ? `${fmt(lo)} 以上` : `${fmt(lo)}〜${fmt(hi)}`;
        const item = el("li");
        item.append(swatch(color), el("span", undefined, label));
        list.append(item);
      });
      root.append(list);
      break;
    }
    case "categorical": {
      const list = el("ul", "legend-items");
      for (const { label, color } of spec.items) {
        const item = el("li");
        item.append(swatch(color), el("span", undefined, label));
        list.append(item);
      }
      root.append(list);
      break;
    }
    case "image":
      root.append(el("p", "legend-bands", spec.bands));
      break;
    case "note": {
      const list = el("ul", "legend-items");
      for (const { label, swatch: color } of spec.items) {
        const item = el("li");
        if (color) item.append(swatch(color));
        item.append(el("span", undefined, label));
        list.append(item);
      }
      root.append(list);
      break;
    }
  }
  return root;
}
