#!/usr/bin/env python3
"""Render all shipped alpha portraits over a checkerboard for edge review."""
from pathlib import Path
import math
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
PORTRAITS = ROOT / "assets/portraits-ai"
CELL_W, CELL_H = 280, 520
COLS = 7
HEADER = 25
PAD = 8
DETAIL = {"moth", "paper", "warden", "herbalist", "lamplighter"}

files = sorted(PORTRAITS.glob("*.webp"))

def checker_composite(portrait: Image.Image, tile: int) -> Image.Image:
    checker = Image.new("RGB", portrait.size)
    checker_draw = ImageDraw.Draw(checker)
    for cy in range(0, portrait.height, tile):
        for cx in range(0, portrait.width, tile):
            color = (174, 174, 174) if (cx // tile + cy // tile) % 2 == 0 else (112, 112, 112)
            checker_draw.rectangle((cx, cy, cx + tile - 1, cy + tile - 1), fill=color)
    checker.paste(portrait, (0, 0), portrait.getchannel("A"))
    return checker

(ROOT / "shots").mkdir(parents=True, exist_ok=True)
for sheet_index in range(2):
    page = files[sheet_index * 14 : (sheet_index + 1) * 14]
    rows = math.ceil(len(page) / COLS)
    canvas = Image.new("RGB", (COLS * CELL_W, rows * CELL_H), (24, 27, 26))
    draw = ImageDraw.Draw(canvas)
    for index, path in enumerate(page):
        x, y = (index % COLS) * CELL_W, (index // COLS) * CELL_H
        draw.rectangle((x, y, x + CELL_W - 1, y + HEADER - 1), fill=(37, 41, 39))
        draw.text((x + PAD, y + 7), path.stem, fill=(239, 231, 207))
        portrait = Image.open(path).convert("RGBA")
        portrait.thumbnail((CELL_W - 2 * PAD, CELL_H - HEADER - PAD), Image.Resampling.LANCZOS)
        checker = checker_composite(portrait, 18)
        px = x + (CELL_W - portrait.width) // 2
        py = y + HEADER + (CELL_H - HEADER - portrait.height) // 2
        canvas.paste(checker, (px, py))
    output = ROOT / f"shots/v6-matte-checker-{sheet_index + 1}.png"
    canvas.save(output, optimize=True)
    print(f"sheet {sheet_index + 1}: {len(page)} portraits · {output.stat().st_size:,} bytes")

for name in sorted(DETAIL):
    portrait = Image.open(PORTRAITS / f"{name}.webp").convert("RGBA")
    checker = checker_composite(portrait, 24)
    output = ROOT / f"shots/v6-matte-close-{name}.png"
    checker.save(output, optimize=True)
    print(f"close-up {name}: {portrait.width}x{portrait.height} · {output.stat().st_size:,} bytes")
