/**
 * Day 1 · Points
 * 全国の駅 10,234 件を、事業者種別の 5 色で。乗換駅は路線の数だけ点が重なる。
 */
import type { ExpressionSpecification, LayerSpecification } from "maplibre-gl";
import { categorical } from "@wing787/geo-ui/palettes";
import meta from "./meta/d01.json" with { type: "json" };
import type { DayMap, Hex, Theme, UiColors } from "../sheet/types.ts";

/** 事業者種別コード（N02_002）。色は分類に固定で割り当てる（DESIGN-SYSTEM §3） */
const KINDS = [
  { code: 1, label: "新幹線" },
  { code: 2, label: "JR在来線" },
  { code: 3, label: "公営鉄道" },
  { code: 4, label: "民営鉄道" },
  { code: 5, label: "第三セクター" },
] as const;

const THEME: Theme = "light";
const counts = meta.counts as Record<string, number>;
const fmt = (n: number): string => n.toLocaleString("ja-JP");

function colorOf(theme: Theme, code: number): Hex {
  return categorical[theme][code - 1]!;
}

export function buildLayers(theme: Theme, ui: UiColors): LayerSpecification[] {
  // 種別コード 1〜5 → 配色の 0〜4 番目。凡例と同じ配列を引く
  const color: ExpressionSpecification = [
    "to-color",
    ["at", ["-", ["get", "kind"], 1], ["literal", KINDS.map((k) => colorOf(theme, k.code))]],
  ];
  return [
    {
      id: "d01-stations",
      type: "circle",
      source: "stations",
      layout: {
        // 件数の多い種別ほど下に描く（JR在来線が民営鉄道を隠さないように）。キーが大きいほど上になる
        "circle-sort-key": ["at", ["-", ["get", "kind"], 1], ["literal", KINDS.map((k) => -(counts[k.label] ?? 0))]],
      },
      paint: {
        "circle-radius": 1.8,
        "circle-color": color,
        "circle-stroke-color": ui.casing,
        "circle-stroke-width": 0.5,
      },
    },
  ];
}

const day: DayMap = {
  day: 1,
  theme: "Points",
  title: "全国の駅 10,234 点",
  titleEn: "Every railway station in Japan, as 10,234 points",
  sheets: [
    {
      theme: THEME,
      frame: "japan",
      sources: {
        stations: { type: "geojson", data: new URL("data/d01/stations.geojson", document.baseURI).href },
      },
      buildLayers,
      legend: {
        type: "categorical",
        title: "事業者種別（駅の件数）",
        items: KINDS.map((k) => ({
          label: `${k.label}（${fmt(counts[k.label] ?? 0)}）`,
          color: colorOf(THEME, k.code),
        })),
      },
      attribution: [
        "出典：国土数値情報（鉄道データ）（国土交通省）を加工して作成",
        "陸地：国土数値情報（行政区域データ）（国土交通省）を加工して作成",
      ],
      provenance: `N02-25／${fmt(meta.features)} 駅（路線ごと）／${meta.crs}／${meta.tool} で ${meta.seconds} 秒`,
    },
  ],
};

export default day;
