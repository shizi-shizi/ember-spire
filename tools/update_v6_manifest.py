#!/usr/bin/env python3
"""Refresh provenance, dimensions, byte counts, and hashes for v6 portrait assets."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT.parent / "art5/assets/raw"
MANIFEST = ROOT / "assets/manifest.json"
HERO_RAW = {
    "warden": "hero-shenjin-v2",
    "herbalist": "hero-suheng-v2",
    "lamplighter": "hero-azhu-v2",
}


def raw_source(name: str) -> Path:
    if name in HERO_RAW:
        pattern = f"media-generation-{HERO_RAW[name]}-0-*.webp"
    elif name == "wolf":
        pattern = "media-generation-enemy-draw1-porcelain-dog-0-*.webp"
    elif name in ("kiln", "empress"):
        pattern = f"media-generation-boss-{name}-0-*.webp"
    else:
        pattern = f"media-generation-enemy-{name}-0-*.webp"
    matches = sorted(RAW.glob(pattern))
    if len(matches) != 1:
        raise FileNotFoundError(f"{name}: expected one raw source matching {pattern}; found {len(matches)}")
    return matches[0]


def technique(name: str) -> str:
    if name == "empress":
        return "supervisor guide silhouette; softened alpha edge and edge color decontamination; alpha WebP"
    if name in ("paper", "moth"):
        return "ISNet general foreground matte; softened alpha edge and edge color decontamination; alpha WebP"
    return "U2-Net foreground matte; softened alpha edge and edge color decontamination; alpha WebP"


def main() -> None:
    data = json.loads(MANIFEST.read_text())
    entries = [item for item in data["assets"] if item.get("id", "").startswith("portraits-ai.")]
    expected = {path.stem for path in (ROOT / "assets/portraits-ai").glob("*.webp")}
    found = {item["id"].split(".", 1)[1] for item in entries}
    if found != expected:
        raise ValueError(f"Portrait manifest mismatch: missing={sorted(expected - found)}, stale={sorted(found - expected)}")

    for item in entries:
        name = item["id"].split(".", 1)[1]
        path = ROOT / item["path"]
        source = raw_source(name)
        item["purpose"] = "v6 rematted approved portrait"
        item["version"] = "6.0.0"
        item["source"] = source.name
        item["technique"] = technique(name)
        item["bytes"] = path.stat().st_size
        with Image.open(path) as image:
            item["dimensions"] = list(image.size)
        item["sha256"] = hashlib.sha256(path.read_bytes()).hexdigest()

    MANIFEST.write_text(json.dumps(data, ensure_ascii=False, indent=2) + chr(10))
    print(f"Updated {len(entries)} portrait records with raw-source provenance and current file data.")


if __name__ == "__main__":
    main()
