"""図郭の範囲（PLAN §2）。正本は src/sheet/frames.json で、TypeScript と同じファイルを読む。"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict

FrameName = Literal["japan", "kanto"]

FRAMES_JSON = Path(__file__).resolve().parents[2] / "src" / "sheet" / "frames.json"


class Bounds(BaseModel):
    model_config = ConfigDict(frozen=True)

    west: float
    south: float
    east: float
    north: float

    def as_tuple(self) -> tuple[float, float, float, float]:
        return (self.west, self.south, self.east, self.north)


class Frame(BaseModel):
    model_config = ConfigDict(frozen=True)

    label: str
    bounds: Bounds
    outsideNote: str | None = None


def load_frames(path: Path = FRAMES_JSON) -> dict[FrameName, Frame]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {"japan": Frame.model_validate(raw["japan"]), "kanto": Frame.model_validate(raw["kanto"])}
