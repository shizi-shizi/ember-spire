#!/usr/bin/env python3
"""Decode v17 FX screenshots for dimensions and pixel variation only."""
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageStat

ROOT = Path(__file__).resolve().parent.parent
mode = sys.argv[1] if len(sys.argv) > 1 else "after"
if mode not in {"before", "after"}:
    raise SystemExit("usage: python3 tools/v17-fx-pixel-audit.py before|after")
source = ROOT / "reports" / f"v17-fx-{mode}-shots.json"
report = json.loads(source.read_text())
rows = []
for case in report.get("cases", []):
    path = ROOT / case["file"]
    with Image.open(path) as image:
        image.verify()
    with Image.open(path) as image:
        rgb = image.convert("RGB")
        pixels = np.asarray(rgb, dtype=np.uint8)
        stats = ImageStat.Stat(rgb)
        luma = pixels[:, :, 0] * 0.2126 + pixels[:, :, 1] * 0.7152 + pixels[:, :, 2] * 0.0722
        rows.append({
            "file": case["file"],
            "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "width": rgb.width,
            "height": rgb.height,
            "channelStdDev": [round(v, 3) for v in stats.stddev],
            "lumaStdDev": round(float(luma.std()), 3),
            "nonUniformPixels": int(np.count_nonzero(np.any(pixels != pixels[0, 0], axis=2))),
            "matchesCapture": rgb.width == case["width"] and rgb.height == case["height"],
        })
result = {
    "test": "v17 FX screenshot PNG decode and pixel-variance audit",
    "mode": mode,
    "sourceReport": str(source.relative_to(ROOT)),
    "cases": rows,
    "pass": len(rows) == 8 and all(r["matchesCapture"] and r["bytes"] > 4000 and r["lumaStdDev"] > 8 and r["nonUniformPixels"] > 10000 for r in rows),
}
output = ROOT / "reports" / f"v17-fx-{mode}-pixel-audit.json"
output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + chr(10))
print(json.dumps({"report": str(output.relative_to(ROOT)), "pass": result["pass"], "cases": len(rows)}))
if not result["pass"]:
    raise SystemExit(1)
