"""Day 1 · Points: 全国の駅。

    uv run python -m days.d01_stations raw/n02/N02-25_GML/UTF-8/N02-25_Station.shp

入力: 国土数値情報 鉄道（N02-25、CC BY 4.0）の駅。
出力: public/data/d01/stations.geojson と、件数・所要時間の実測値（src/days/meta/d01.json）。
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import geopandas as gpd

from common.stations import OPERATOR_KINDS, count_by_kind, stations_to_points

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = ROOT / "public" / "data" / "d01"
#: 地図側（TypeScript）が import する実測値。public の中は Vite が JS から import させないので src に置く
META = ROOT / "src" / "days" / "meta" / "d01.json"


def main(src: Path) -> None:
    t0 = time.perf_counter()
    # .cpg がないので文字コードを明示する（指定しないと文字化けする）
    gdf = gpd.read_file(src, encoding="utf-8")
    if gdf.crs is None or gdf.crs.to_epsg() != 6668:
        raise SystemExit(f"想定外の CRS: {gdf.crs}")
    points = stations_to_points(gdf)
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / "stations.geojson"
    points.to_file(out, driver="GeoJSON", layer_options={"COORDINATE_PRECISION": 5, "RFC7946": "NO"})
    seconds = time.perf_counter() - t0

    meta = {
        "source": "N02-25",
        "features": len(points),
        "crs": "JGD2011",
        "tool": "GeoPandas",
        "seconds": round(seconds, 2),
        "bytes": out.stat().st_size,
        "counts": {OPERATOR_KINDS[k]: n for k, n in count_by_kind(points).items()},
    }
    META.parent.mkdir(parents=True, exist_ok=True)
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
