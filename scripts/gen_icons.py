#!/usr/bin/env python3
"""Generate Android launcher icons from resources/icon-raw.jpg in GitHub Actions."""
import os
from PIL import Image, ImageDraw

RAW_PATH = "resources/icon-raw.jpg"
RES_DIR = "android/app/src/main/res"

DENSITIES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}

FOREGROUND_DENSITIES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def crop_outer_black(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    # Find bounding box of non-near-black pixels
    left, top, right, bottom = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            r, g, b, _ = px[x, y]
            if r > 18 or g > 18 or b > 18:
                if x < left:
                    left = x
                if x > right:
                    right = x
                if y < top:
                    top = y
                if y > bottom:
                    bottom = y
    if right <= left or bottom <= top:
        return rgba
    # Make square around center of detected icon
    cx = (left + right) / 2.0
    cy = (top + bottom) / 2.0
    side = max(right - left, bottom - top) + 4
    x0 = max(0, int(round(cx - side / 2.0)))
    y0 = max(0, int(round(cy - side / 2.0)))
    x1 = min(w, int(round(cx + side / 2.0)))
    y1 = min(h, int(round(cy + side / 2.0)))
    return rgba.crop((x0, y0, x1, y1))


def make_rounded_icon(square: Image.Image, size: int, radius_ratio: float = 0.22) -> Image.Image:
    img = square.resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    r = int(round(size * radius_ratio))
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=r, fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def make_round_icon(square: Image.Image, size: int) -> Image.Image:
    img = square.resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, size - 1, size - 1), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def make_foreground(square: Image.Image, size: int) -> Image.Image:
    # Adaptive icon safe zone is ~66%-72% of the full canvas
    canvas = Image.new("RGBA", (size, size), (11, 7, 16, 255))
    inner = int(round(size * 0.72))
    icon = make_rounded_icon(square, inner, radius_ratio=0.22)
    pos = ((size - inner) // 2, (size - inner) // 2)
    canvas.paste(icon, pos, icon)
    return canvas


def main() -> None:
    if not os.path.exists(RAW_PATH):
        print(f"Skip icon generation: {RAW_PATH} not found")
        return
    raw = Image.open(RAW_PATH)
    cropped = crop_outer_black(raw)
    # Ensure square canvas
    cw, ch = cropped.size
    s = max(cw, ch)
    square = Image.new("RGBA", (s, s), (11, 7, 16, 255))
    square.paste(cropped, ((s - cw) // 2, (s - ch) // 2), cropped)

    for folder, size in DENSITIES.items():
        out_dir = os.path.join(RES_DIR, folder)
        os.makedirs(out_dir, exist_ok=True)
        make_rounded_icon(square, size).save(os.path.join(out_dir, "ic_launcher.png"))
        make_round_icon(square, size).save(os.path.join(out_dir, "ic_launcher_round.png"))

    for folder, size in FOREGROUND_DENSITIES.items():
        out_dir = os.path.join(RES_DIR, folder)
        os.makedirs(out_dir, exist_ok=True)
        make_foreground(square, size).save(os.path.join(out_dir, "ic_launcher_foreground.png"))

    values_dir = os.path.join(RES_DIR, "values")
    os.makedirs(values_dir, exist_ok=True)
    bg_xml = os.path.join(values_dir, "ic_launcher_background.xml")
    with open(bg_xml, "w", encoding="utf-8") as f:
        f.write(
            '<?xml version="1.0" encoding="utf-8"?>\n'
            '<resources>\n'
            '    <color name="ic_launcher_background">#0b0710</color>\n'
            '</resources>\n'
        )
    print("Android launcher icons generated successfully.")


if __name__ == "__main__":
    main()
