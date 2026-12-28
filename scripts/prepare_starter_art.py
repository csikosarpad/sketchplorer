"""Extract the approved starter artwork into one transparent Phaser atlas."""

import json
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / "plan" / "graphics"
OUTPUT = ROOT / "src" / "assets" / "sprites"


def remove_background(image: Image.Image) -> Image.Image:
    image = image.convert("RGBA")
    pixels = image.load()
    width, height = image.size
    background: set[tuple[int, int]] = set()
    queue = deque(
        [(x, 0) for x in range(width)]
        + [(x, height - 1) for x in range(width)]
        + [(0, y) for y in range(height)]
        + [(width - 1, y) for y in range(height)]
    )
    while queue:
        x, y = queue.popleft()
        if (x, y) in background:
            continue
        red, green, blue, _ = pixels[x, y]
        if min(red, green, blue) < 225 or max(red, green, blue) - min(red, green, blue) > 25:
            continue
        background.add((x, y))
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < width and 0 <= ny < height and (nx, ny) not in background:
                queue.append((nx, ny))
    for x, y in background:
        pixels[x, y] = (0, 0, 0, 0)
    # Remove the white fringe without making enclosed paper highlights transparent.
    for x in range(width):
        for y in range(height):
            red, green, blue, alpha = pixels[x, y]
            if not alpha or min(red, green, blue) < 160:
                continue
            if any((nx, ny) in background for nx, ny in
                   ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1))):
                opacity = min(1.0, (255 - min(red, green, blue)) / 95)
                if opacity > 0:
                    channels = [
                        max(0, min(255, round((channel - 255 * (1 - opacity)) / opacity)))
                        for channel in (red, green, blue)
                    ]
                    pixels[x, y] = (*channels, round(255 * opacity))
    return image


def extract(
    source: str,
    box: tuple[int, int, int, int],
    frame_size: tuple[int, int],
    polygon: list[tuple[int, int]] | None = None,
    padding: int = 4,
) -> Image.Image:
    with Image.open(SOURCES / source) as original:
        crop = original.crop(box).convert("RGBA")
    if polygon:
        mask = Image.new("L", crop.size)
        ImageDraw.Draw(mask).polygon(
            [(x - box[0], y - box[1]) for x, y in polygon], fill=255
        )
        crop.putalpha(mask)
    else:
        crop = remove_background(crop)
    crop.thumbnail((frame_size[0] - padding * 2, frame_size[1] - padding * 2), Image.Resampling.LANCZOS)
    frame = Image.new("RGBA", frame_size)
    frame.alpha_composite(crop, ((frame.width - crop.width) // 2, (frame.height - crop.height) // 2))
    return frame


def main() -> None:
    frames = {
        "key": extract("dungeon-tileset-02.jpg", (52, 810, 184, 952), (128, 128)),
        "scroll": extract("dungeon-tileset-02.jpg", (194, 807, 339, 954), (128, 128)),
        "potion": extract("dungeon-tileset-02.jpg", (359, 807, 486, 954), (128, 128)),
        "chest": extract("dungeon-tileset-02.jpg", (333, 590, 500, 728), (128, 128)),
        "switch-off": extract(
            "light-switch.jpg", (280, 390, 430, 610), (128, 176),
            [(304, 422), (400, 422), (400, 547), (357, 547), (332, 583),
             (317, 594), (300, 590), (292, 577), (297, 562), (311, 540), (304, 540)],
        ),
        "switch-on": extract(
            "light-switch.jpg", (920, 390, 1070, 610), (128, 176),
            [(943, 420), (975, 420), (975, 406), (981, 399), (997, 400),
             (1006, 409), (1009, 420), (1038, 420), (1057, 423), (1068, 432),
             (1068, 444), (1060, 452), (1040, 469), (1040, 549), (943, 549)],
        ),
        "explorer": extract("explorer-starter.jpg", (145, 585, 407, 960), (128, 176)),
        "gate-closed": extract("dungeon-tileset-02.jpg", (28, 361, 266, 487), (128, 80)),
        "gate-open": extract("dungeon-tileset-02.jpg", (275, 361, 513, 487), (128, 80)),
        "wall": extract("dungeon-tileset-02.jpg", (526, 130, 657, 211), (128, 80), padding=0),
    }
    atlas = Image.new("RGBA", (512, ((len(frames) + 3) // 4) * 192))
    data = {"frames": {}, "meta": {"image": "starter-art.png", "size": {"w": atlas.width, "h": atlas.height}, "scale": "1"}}
    for index, (name, frame) in enumerate(frames.items()):
        x, y = index % 4 * 128, index // 4 * 192
        atlas.alpha_composite(frame, (x, y))
        data["frames"][name] = {
            "frame": {"x": x, "y": y, "w": frame.width, "h": frame.height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": frame.width, "h": frame.height},
            "sourceSize": {"w": frame.width, "h": frame.height},
        }
    OUTPUT.mkdir(parents=True, exist_ok=True)
    atlas.save(OUTPUT / "starter-art.png", optimize=True)
    (OUTPUT / "starter-art.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"Prepared {len(frames)} frames in {atlas.width}x{atlas.height} starter-art.png")


if __name__ == "__main__":
    main()
