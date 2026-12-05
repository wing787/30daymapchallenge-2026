/**
 * Day 17 · Light & dark ★
 * 同じ列島を light と dark の 2 枚で。陰影だけで描き、データの色は使わない（PLAN §6）。
 */
import type { LayerSpecification } from "maplibre-gl";
import { registerGsiDemProtocol } from "../lib/gsidemProtocol.ts";
import type { DayMap, SheetSpec, Theme } from "../sheet/types.ts";

/** 光源の方位（度、北から時計回り）。地図の慣例どおり北西 */
const LIGHT_AZIMUTH = 315;

/** 陰影の色。light は影をインク寄りに、dark は光の当たる面を明るいグレーにする */
const SHADE: Record<Theme, { shadow: string; highlight: string }> = {
  light: { shadow: "rgba(17, 17, 17, 0.55)", highlight: "rgba(255, 255, 255, 0)" },
  dark: { shadow: "rgba(0, 0, 0, 0)", highlight: "rgba(240, 240, 240, 0.5)" },
};

const ATTRIBUTION = [
  "出典：地理院タイル（https://maps.gsi.go.jp/development/ichiran.html）",
  "地理院タイル（標高タイル（基盤地図情報数値標高モデル））を加工して作成",
  "陸地：国土数値情報（行政区域データ）（国土交通省）を加工して作成",
];

export function buildLayers(theme: Theme): LayerSpecification[] {
  const { shadow, highlight } = SHADE[theme];
  return [
    {
      id: "d17-hillshade",
      type: "hillshade",
      source: "dem",
      paint: {
        "hillshade-illumination-direction": LIGHT_AZIMUTH,
        "hillshade-illumination-anchor": "map",
        "hillshade-exaggeration": 0.6,
        "hillshade-shadow-color": shadow,
        "hillshade-highlight-color": highlight,
        "hillshade-accent-color": "rgba(0, 0, 0, 0)",
      },
    },
  ];
}

function sheet(theme: Theme): SheetSpec {
  const { shadow, highlight } = SHADE[theme];
  return {
    theme,
    frame: "japan",
    sources: {
      dem: {
        type: "raster-dem",
        tiles: ["gsidem://{z}/{x}/{y}"],
        tileSize: 256,
        minzoom: 1,
        maxzoom: 14,
        encoding: "terrarium",
      },
    },
    buildLayers,
    legend: {
      type: "note",
      title: theme === "light" ? "影で描く" : "光で描く",
      items: [
        theme === "light"
          ? { label: "影の斜面", swatch: shadow.replace(/[\d.]+\)$/, "1)") }
          : { label: "光の当たる斜面", swatch: highlight.replace(/[\d.]+\)$/, "1)") },
        { label: `光源の方位 ${LIGHT_AZIMUTH}°（北西）` },
      ],
    },
    attribution: ATTRIBUTION,
    provenance: "",
  };
}

const day: DayMap = {
  day: 17,
  theme: "Light & dark",
  title: "光で描く列島、影で描く列島",
  titleEn: "The archipelago drawn in light, and in shadow",
  sheets: [sheet("light"), sheet("dark")],
  prepare: registerGsiDemProtocol,
};

export default day;
