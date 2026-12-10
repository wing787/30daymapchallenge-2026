# 30DayMapChallenge 2026

[#30DayMapChallenge](https://30daymapchallenge.com/) 2026 の地図と、その作り方。

Thirty maps for the 2026 challenge, all drawn inside the same two map frames — Japan and the Kanto region.

## 趣向

- **同じ図郭を 30 回描く。** 図郭は「全国図」と「関東図」の 2 つだけ。枠と目盛の位置は変えず、データだけを替える。
- **整飾にデータの素性を 1 行書く。** データ名と版、件数、CRS、処理の道具と時間。数字は実測値。
- 見た目は自作のデザインシステム [geo-ui](https://github.com/wing787/geo-ui) の「図葉」。UI は無彩色で、色はすべてデータに使う。

## 地図

| 日 | テーマ | 地図 | データ |
|---|---|---|---|
| 1 | Points | [全国の駅 10,234 点](out/d01.png) | 国土数値情報 鉄道 N02-25（CC BY 4.0） |

## 作り方

データ処理は Python（uv）、描画は Vite + MapLibre GL JS、画像の書き出しは Playwright。

```sh
nvm use                 # Node 26（Vite 8 は 22.12 以上が必要）
npm ci
npm run dev             # 一覧。?day=17 で 1 日分（拡大・移動できるウェブ地図。範囲は図郭の内側だけ）
npm test                # 図郭・目盛・縮尺・標高の変換のテスト
npm run export -- 17    # out/d17.png（1200×1500 CSS px の 2 倍）。手元の Chrome を使う

cd pipeline
uv sync
uv run pytest
# 基図: 国土数値情報 行政区域（N03-2026）を pipeline/raw/n03/ に置いて展開してから
uv run python base_land.py raw/n03/N03-20260101_prefecture.shp
```

## データと出典

使用許諾が CC BY 4.0 か商用可のデータだけを使う。各地図の出典は、地図の出典欄と上の表に書く。
元データはコミットしない（取得スクリプトで再現する）。

## AI の使い方

公式の行動規範に従って開示する。図葉の部品と雛形は AI（Claude）が書いた。
各日の説明に、その日 AI を何に使ったかを書く。Day 10（Prompting only）は全部 AI で作る。

## ライセンス

- コード: MIT（[LICENSE](LICENSE)）
- 地図の画像（`out/`）: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- 元データと配色には、それぞれの配布元の条件がある。各地図の出典欄に書く。
