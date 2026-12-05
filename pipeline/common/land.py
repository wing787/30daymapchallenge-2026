"""基図の陸（PLAN §2）。行政区域のポリゴンを溶かし、図郭ごとに整える。純粋な関数だけを置く。

海岸線のデータは非商用なので使わない。行政区域（CC BY 4.0）の外形を陸とみなす。
"""

from __future__ import annotations

from collections.abc import Sequence

import shapely
from shapely.geometry import MultiPolygon, Polygon
from shapely.geometry.base import BaseGeometry

from common.frames import Bounds


def _polygons(geom: BaseGeometry) -> list[Polygon]:
    """GeometryCollection などから面だけを取り出す。"""
    if isinstance(geom, Polygon):
        return [] if geom.is_empty else [geom]
    if isinstance(geom, MultiPolygon):
        return [p for p in geom.geoms if not p.is_empty]
    if hasattr(geom, "geoms"):
        return [p for g in geom.geoms for p in _polygons(g)]
    return []


def dissolve(geoms: Sequence[BaseGeometry], pre_simplify: float | None = None) -> MultiPolygon:
    """隣り合う行政区域を 1 つの陸に溶かす。

    coverage_union_all は使わない。N03-2026 の都道府県ポリゴン（12 万件）では、
    coverage_is_valid だけで 6 分を超えた（2026-12-06 実測）。union_all なら関東の範囲で 1.4 秒。
    ただし全国（頂点 1,100 万）をそのまま union_all すると 10 分を超える。

    pre_simplify（度）を渡すと、各ポリゴンを先に単純化してから溶かす。隣どうしを別々に単純化すると
    境界に細い隙間ができるので、pre_simplify だけ膨らませて縮める（クロージング）で埋める。
    pre_simplify × 2 より狭い海峡も閉じるので、それが見えない縮尺でだけ使う。
    """
    arr = shapely.make_valid(list(geoms))
    if pre_simplify is None:
        return MultiPolygon(_polygons(shapely.union_all(arr)))
    simplified = shapely.simplify(arr, pre_simplify, preserve_topology=True)
    merged = shapely.union_all(simplified)
    closed = shapely.buffer(shapely.buffer(merged, pre_simplify, quad_segs=2), -pre_simplify, quad_segs=2)
    return MultiPolygon(_polygons(closed))


def clip_to_frame(geoms: Sequence[BaseGeometry], bounds: Bounds, margin: float) -> list[BaseGeometry]:
    """図郭より margin 度だけ広く切り抜く。溶かす前にかけて、溶かす量を減らす。"""
    w, s, e, n = bounds.as_tuple()
    clipped = shapely.clip_by_rect(list(geoms), w - margin, s - margin, e + margin, n + margin)
    return [g for g in clipped if not g.is_empty]


def for_frame(land: BaseGeometry, bounds: Bounds, tolerance: float, min_area: float) -> MultiPolygon:
    """図郭用に整える: 少し広めに切り抜き → 単純化 → 小さすぎる島を落とす → 座標を丸める。

    tolerance と min_area は度の単位（JGD2011 の経緯度のまま扱う）。
    座標の丸めは tolerance の 1/10 の格子にする（見た目は変わらず、ファイルが小さくなる）。
    """
    margin = tolerance * 10
    w, s, e, n = bounds.as_tuple()
    clipped = shapely.clip_by_rect(land, w - margin, s - margin, e + margin, n + margin)
    simplified = shapely.simplify(clipped, tolerance, preserve_topology=True)
    kept = [p for p in _polygons(simplified) if p.area >= min_area]
    gridded = shapely.set_precision(MultiPolygon(kept), tolerance / 10)
    return MultiPolygon([p for p in _polygons(gridded) if p.area >= min_area])
