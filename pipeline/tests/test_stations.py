import geopandas as gpd
import pytest
from shapely.geometry import LineString, Point

from common.stations import count_by_kind, stations_to_points


def _stations(rows: list[tuple[str, LineString]]) -> gpd.GeoDataFrame:
    return gpd.GeoDataFrame({"N02_002": [k for k, _ in rows]}, geometry=[g for _, g in rows], crs="EPSG:6668")


def test_point_is_on_the_line_at_half_length() -> None:
    # L 字のホーム: 重心は線の外に出るが、中点は線上にある
    bent = LineString([(0, 0), (2, 0), (2, 2)])
    pts = stations_to_points(_stations([("2", bent)]))
    p = pts.geometry.iloc[0]
    assert p.equals(Point(2, 0))
    assert bent.distance(p) < 1e-12
    assert pts.crs == "EPSG:6668"


def test_only_kind_column_is_kept_as_int() -> None:
    pts = stations_to_points(_stations([("1", LineString([(0, 0), (1, 0)]))]))
    assert list(pts.columns) == ["kind", "geometry"]
    assert pts["kind"].iloc[0] == 1


def test_unknown_kind_is_rejected() -> None:
    with pytest.raises(ValueError, match="未知"):
        stations_to_points(_stations([("9", LineString([(0, 0), (1, 0)]))]))


def test_count_by_kind_includes_zero_kinds() -> None:
    pts = stations_to_points(
        _stations([("2", LineString([(0, 0), (1, 0)])), ("2", LineString([(0, 1), (1, 1)]))])
    )
    assert count_by_kind(pts) == {1: 0, 2: 2, 3: 0, 4: 0, 5: 0}
