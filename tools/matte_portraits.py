#!/usr/bin/env python3
"""Re-matte the 28 approved portraits. Requires rembg, onnxruntime, Pillow, NumPy, SciPy."""
from __future__ import annotations
import argparse
import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import distance_transform_edt
ROOT = Path(__file__).resolve().parents[1]
os.environ.setdefault("REMBG_HOME", str(ROOT / "tools/.models"))
os.environ.setdefault("OMP_NUM_THREADS", "2")
try:
    from rembg import new_session, remove
except Exception:  # pragma: no cover - exercised only on machines without rembg
    new_session = remove = None
RAW = ROOT.parent / "art5/assets/raw"
OUT = ROOT / "assets/portraits-ai"
HERO_RAW = {"warden": "hero-shenjin-v2", "herbalist": "hero-suheng-v2", "lamplighter": "hero-azhu-v2"}
PORTRAITS = sorted(p.stem for p in OUT.glob("*.webp"))

def source_for(name: str) -> Path:
    if name in HERO_RAW:
        key = f"media-generation-{HERO_RAW[name]}-0-*.webp"
    elif name == "wolf":
        key = "media-generation-enemy-draw1-porcelain-dog-0-*.webp"
    elif name in ("kiln", "empress"):
        key = f"media-generation-boss-{name}-0-*.webp"
    else:
        key = f"media-generation-enemy-{name}-0-*.webp"
    matches = sorted(RAW.glob(key))
    if len(matches) != 1:
        raise FileNotFoundError(f"Expected one raw source for {name}: {key} ({len(matches)} found)")
    return matches[0]

def unmatte_dark_fringe(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """Remove sampled background color from partially covered edge pixels."""
    a = alpha.astype(np.float32) / 255.0
    background, foreground = a <= 0.035, a >= 0.93
    if not background.any() or not foreground.any():
        return rgb
    _, bg_idx = distance_transform_edt(~background, return_indices=True)
    _, fg_idx = distance_transform_edt(~foreground, return_indices=True)
    bg = rgb[bg_idx[0], bg_idx[1]].astype(np.float32)
    edge_fg = rgb[fg_idx[0], fg_idx[1]].astype(np.float32)
    color = rgb.astype(np.float32)
    clean = np.clip((color - bg * (1.0 - a[..., None])) / np.maximum(a[..., None], 0.055), 0, 255)
    bleed = np.clip((0.42 - a) / 0.42, 0, 1)[..., None] * 0.48
    clean = clean * (1.0 - bleed) + edge_fg * bleed
    edge = (a > 0.035) & (a < 0.96)
    out = rgb.copy()
    out[edge] = np.rint(clean[edge]).astype(np.uint8)
    return out

def luminance_key(source: Image.Image) -> Image.Image:
    """Conservative local-background key used only when rembg/model loading fails."""
    rgb = np.asarray(source.convert("RGB"), dtype=np.float32)
    h, w = rgb.shape[:2]
    edge = max(2, min(h, w) // 28)
    border = np.concatenate((rgb[:edge].reshape(-1, 3), rgb[-edge:].reshape(-1, 3),
                             rgb[:, :edge].reshape(-1, 3), rgb[:, -edge:].reshape(-1, 3)))
    bg = np.median(border, axis=0)
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    bg_lum = float(bg @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))
    score = np.linalg.norm(rgb - bg, axis=2) + 0.35 * np.abs(lum - bg_lum)
    border_score = np.concatenate((score[:edge].ravel(), score[-edge:].ravel(),
                                   score[:, :edge].ravel(), score[:, -edge:].ravel()))
    center = float(np.median(border_score))
    spread = float(np.percentile(border_score, 90) - center)
    threshold = center + max(8.0, spread * 2.2)
    alpha = np.clip((score - threshold) / max(18.0, threshold * 0.9), 0.0, 1.0)
    alpha[:edge] *= 0.2; alpha[-edge:] *= 0.2; alpha[:, :edge] *= 0.2; alpha[:, -edge:] *= 0.2
    return Image.fromarray(np.rint(alpha * 255).astype(np.uint8), "L")

def matte_one(name: str, sessions) -> tuple[Path, int, int]:
    path = source_for(name)
    source = Image.open(path).convert("RGB")
    if name == "empress":
        # The original game silhouette includes the loom as part of her authored portrait.
        matte = Image.open(ROOT / "tools/empress-guide.png").convert("L")
    else:
        # ISNet keeps the moth's wide translucent wings; U2Net sees only its hot abdomen.
        model = "isnet-general-use" if name in ("paper", "moth") else "u2net"
        try:
            if remove is None or new_session is None:
                raise RuntimeError("rembg is unavailable")
            if model not in sessions:
                sessions[model] = new_session(model)
            matte = remove(source, session=sessions[model], only_mask=True).convert("L")
        except Exception as exc:
            print(f"{name}: rembg unavailable ({exc}); using luminance-key fallback")
            matte = luminance_key(source)
    width = 416
    height = max(1, round(source.height * width / source.width))
    source = source.resize((width, height), Image.Resampling.LANCZOS)
    matte = matte.resize((width, height), Image.Resampling.LANCZOS)
    rgb = np.asarray(source, dtype=np.uint8).copy()
    alpha = np.asarray(matte, dtype=np.uint8).copy()
    rgb = unmatte_dark_fringe(rgb, alpha)
    alpha = np.asarray(Image.fromarray(alpha, "L").filter(ImageFilter.GaussianBlur(1.5)), dtype=np.uint8).copy()
    alpha[alpha < 3] = 0
    solid = alpha >= 238
    if solid.any():
        distances, fg_idx = distance_transform_edt(~solid, return_indices=True)
        bleed = (alpha <= 2) & (distances <= 2.5)
        rgb[bleed] = rgb[fg_idx[0][bleed], fg_idx[1][bleed]]
    result = Image.fromarray(np.dstack((rgb, alpha)), "RGBA")
    output = OUT / f"{name}.webp"
    result.save(output, "WEBP", quality=93, method=6, exact=True, alpha_quality=100)
    return output, source.width, source.height

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--ids", help="Comma-separated portrait ids; default processes all 28")
    args = parser.parse_args()
    names = [x.strip() for x in args.ids.split(",") if x.strip()] if args.ids else PORTRAITS
    missing = sorted(set(names) - set(PORTRAITS))
    if missing:
        raise SystemExit("Unknown portrait id(s): " + ", ".join(missing))
    sessions = {}
    for name in names:
        output, width, height = matte_one(name, sessions)
        print(f"{name}: {width}x{height} → {output.stat().st_size:,} bytes")

if __name__ == "__main__":
    main()
