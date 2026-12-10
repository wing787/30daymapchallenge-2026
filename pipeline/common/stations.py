"""駅（国土数値情報 鉄道 N02）の変換。純粋な関数だけを置く。

N02 の駅は点ではなく、ホームの範囲を表す線分（LineString）で、路線ごとに 1 件ある。
乗換駅は路線の数だけ重なって収録されている。
"""

from __future__ import annotations

import geopandas as gpd
import shapely

#: 事業者種別コード（N02_002）。KsjAppSchema-N02-v3_1.xsd の列挙で確認（2026-12-06）
OPERATOR_KINDS: dict[int, str] = {
    1: "新幹線",
    2: "JR在来線",
    3: "公営鉄道",
    4: "民営鉄道",
    5: "第三セクター",
}


def stations_to_points(gdf: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    """駅の線分を、線上の中点（長さの半分の位置）の点にする。

    重心ではなく線上の点にするのは、曲がったホームでも点が線路の上に乗るようにするため。
    返すのは kind（事業者種別コード）と点だけ。描画に要らない列は持たない（ファイルを小さく保つ）。
    """
    kind = gdf["N02_002"].astype(int)
    unknown = sorted(set(kind) - set(OPERATOR_KINDS))
    if unknown:
        raise ValueError(f"未知の事業者種別コード: {unknown}")
    points = shapely.line_interpolate_point(gdf.geometry.values, 0.5, normalized=True)
    return gpd.GeoDataFrame({"kind": kind.to_numpy()}, geometry=points, crs=gdf.crs)


def count_by_kind(points: gpd.GeoDataFrame) -> dict[int, int]:
    """種別ごとの件数（凡例に書く実測値）。全種別をキーに持つ。"""
    counts = points["kind"].value_counts()
    return {k: int(counts.get(k, 0)) for k in OPERATOR_KINDS}
