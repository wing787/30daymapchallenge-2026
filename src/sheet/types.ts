import type { LayerSpecification, SourceSpecification } from "maplibre-gl";
import type { Hex, Theme } from "@wing787/geo-ui/palettes";
import type { FrameName } from "./frames.ts";

export type { Hex, Theme, FrameName };

/** UI の色の実値（DESIGN-SYSTEM §1 の方法で読んだ rgb() 文字列）。地図レイヤに渡す用 */
export interface UiColors {
  readonly water: string;
  readonly land: string;
  readonly coast: string;
  readonly casing: string;
  readonly selection: string;
  readonly ink: string;
}

/** 凡例（DESIGN-SYSTEM §7 の 5 型 + 注記）。色は palettes から作った配列をそのまま渡す */
export type LegendSpec =
  | {
      readonly type: "continuous";
      readonly title: string;
      readonly unit: string;
      readonly stops: ReadonlyArray<readonly [number, Hex]>;
      readonly format?: (v: number) => string;
    }
  | {
      readonly type: "classed" | "diverging";
      readonly title: string;
      readonly unit: string;
      readonly edges: readonly number[];
      readonly colors: readonly Hex[];
      readonly format?: (v: number) => string;
    }
  | {
      readonly type: "categorical";
      readonly title: string;
      readonly items: ReadonlyArray<{ readonly label: string; readonly color: Hex }>;
    }
  | { readonly type: "image"; readonly title: string; readonly bands: string }
  | {
      readonly type: "note";
      readonly title: string;
      readonly items: ReadonlyArray<{ readonly label: string; readonly swatch?: string }>;
    };

export interface SheetSpec {
  readonly theme: Theme;
  /** 図郭は 2 つだけ（PLAN §2） */
  readonly frame: FrameName;
  /** 基図（行政区域を溶かした陸）。"under" = 水域の地 → 陸 → データ → 海岸線の順。既定 "under" */
  readonly basemap?: "under" | "none";
  readonly sources: Record<string, SourceSpecification>;
  /** 純粋な関数（DESIGN-SYSTEM §7） */
  buildLayers(theme: Theme, ui: UiColors): LayerSpecification[];
  readonly legend: LegendSpec;
  /** データと配色の両方 */
  readonly attribution: readonly string[];
  /** データの素性の 1 行（PLAN §2 趣向 D）。実測値だけ。未計測のあいだは空にしておく */
  readonly provenance: string;
  /** ウェブで操作できる地図にするか。既定 true。PNG の書き出しではいつも静的 */
  readonly interactive?: boolean;
}

export interface DayMap {
  /** 1〜30 */
  readonly day: number;
  /** 公式のテーマ名 */
  readonly theme: string;
  readonly title: string;
  /** 題の英語（PLAN §8-5） */
  readonly titleEn: string;
  readonly sheets: readonly SheetSpec[];
  /** geo-ui のルールから外した点と理由 */
  readonly exception?: string;
  /** 地図を作る前に 1 回だけ呼ぶ（プロトコルの登録など） */
  prepare?(): void | Promise<void>;
}
