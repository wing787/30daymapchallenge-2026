from shapely.geometry import MultiPolygon, Polygon, box

from common.frames import Bounds, load_frames
from common.land import clip_to_frame, dissolve, for_frame


def test_frames_json_is_shared_with_typescript() -> None:
    frames = load_frames()
    assert frames["japan"].bounds.as_tuple() == (122.5, 23.5, 149.0, 46.0)
    assert frames["kanto"].outsideNote is None


def test_dissolve_merges_adjacent_areas_into_one_polygon() -> None:
    land = dissolve([box(0, 0, 1, 1), box(1, 0, 2, 1), box(5, 5, 6, 6)])
    assert isinstance(land, MultiPolygon)
    assert land.is_valid
    assert len(land.geoms) == 2
    assert abs(land.area - 3.0) < 1e-12


def test_dissolve_repairs_invalid_input() -> None:
    bowtie = Polygon([(0, 0), (1, 1), (1, 0), (0, 1), (0, 0)])
    land = dissolve([bowtie, box(2, 0, 3, 1)])
    assert land.is_valid
    assert land.area > 1.0


def test_for_frame_clips_drops_small_islands_and_stays_valid() -> None:
    bounds = Bounds(west=0, south=0, east=10, north=10)
    island = box(3, 3, 3.001, 3.001)  # 面積 1e-6
    big = box(-5, 2, 5, 8)  # 図郭の外にはみ出す
    out = for_frame(MultiPolygon([big, island]), bounds, tolerance=0.01, min_area=1e-4)
    assert out.is_valid
    assert len(out.geoms) == 1
    minx, _, _, _ = out.bounds
    assert minx >= -0.1 - 1e-9  # 余白（tolerance × 10）より外は切られる


def test_clip_to_frame_drops_outside_geometries() -> None:
    bounds = Bounds(west=0, south=0, east=1, north=1)
    out = clip_to_frame([box(0.5, 0.5, 2, 2), box(5, 5, 6, 6)], bounds, margin=0.1)
    assert len(out) == 1
    assert out[0].bounds == (0.5, 0.5, 1.1, 1.1)


def test_dissolve_with_pre_simplify_closes_slivers_between_neighbours() -> None:
    # 単純化で境界がずれ、隣との間に 1e-4 の隙間ができた状態を模す
    left = box(0, 0, 1, 1)
    right = box(1.0001, 0, 2, 1)
    land = dissolve([left, right], pre_simplify=0.001)
    assert land.is_valid
    assert len(land.geoms) == 1
    assert len(land.geoms[0].interiors) == 0
    assert abs(land.area - 2.0) < 0.01
