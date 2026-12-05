"""基図の陸を作る（PLAN §2）。全日共通。1 回だけ作ってコミットする。

    uv run python base_land.py raw/n03/N03-20260101_prefecture.shp

入力: 国土数値情報 行政区域（N03-2026、CC BY 4.0）の都道府県単位のポリゴン。
出力: public/data/base/land_{japan,kanto}.geojson と、件数・所要時間の実測値（land_meta.json）。
"""

from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import geopandas as gpd
from pydantic import BaseModel

from common.frames import FrameName, load_frames
from common.land import clip_to_frame, dissolve, for_frame

OUT_DIR = Path(__file__).resolve().parents[1] / "public" / "data" / "base"


class FrameParams(BaseModel):
    """度の単位。tolerance は 2 倍解像度の書き出しで 1 画素を下回る程度にする。"""

    tolerance: float
    min_area: float
    precision: int
    #: 溶かす前の単純化（common.land.dissolve）。None なら正確に溶かす
    pre_simplify: float | None = None


PARAMS: dict[FrameName, FrameParams] = {
    "japan": FrameParams(tolerance=0.005, min_area=2.5e-5, precision=4, pre_simplify=0.001),
    "kanto": FrameParams(tolerance=0.0005, min_area=2.5e-7, precision=5),
}


def main(src: Path) -> None:
    t0 = time.perf_counter()
    gdf = gpd.read_file(src)
    if gdf.crs is None or gdf.crs.to_epsg() != 6668:
        # JGD2011（EPSG:6668）以外なら止める。座標の単位が度である前提で tolerance を決めている
        raise SystemExit(f"想定外の CRS: {gdf.crs}")
    t_read = time.perf_counter() - t0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    meta: dict[str, object] = {
        "source": src.name,
        "input_features": len(gdf),
        "crs": "JGD2011 (EPSG:6668)",
        "read_s": round(t_read, 2),
        "frames": {},
    }
    frames = load_frames()
    for name, frame in frames.items():
        p = PARAMS[name]
        t2 = time.perf_counter()
        parts = clip_to_frame(list(gdf.geometry), frame.bounds, margin=p.tolerance * 20)
        land = dissolve(parts, p.pre_simplify)
        t_dissolve = time.perf_counter() - t2
        geom = for_frame(land, frame.bounds, p.tolerance, p.min_area)
        out = OUT_DIR / f"land_{name}.geojson"
        gpd.GeoDataFrame(geometry=[geom], crs=gdf.crs).to_file(
            out, driver="GeoJSON", layer_options={"COORDINATE_PRECISION": p.precision, "RFC7946": "NO"}
        )
        meta["frames"][name] = {  # type: ignore[index]
            "parts": len(geom.geoms),
            "dissolve_s": round(t_dissolve, 2),
            "total_s": round(time.perf_counter() - t2, 2),
            "bytes": out.stat().st_size,
            **p.model_dump(),
        }
        print(f"{out.name}: {len(geom.geoms)} parts, {out.stat().st_size / 1e6:.2f} MB")

    (OUT_DIR / "land_meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
