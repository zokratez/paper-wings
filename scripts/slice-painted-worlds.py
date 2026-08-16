from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
CONCEPTS = {
    "wetland": "wetland-dawn.png",
    "patchwork": "patchwork-valley.png",
    "canyon": "canyon-dusk.png",
    "blossom": "blossom-overlook.png",
}

# Each range is expressed as a fraction of image height. Wide feathering keeps
# the extracted painted pixels soft when the layers move independently in 3D.
LAYERS = {
    "sky": (0.00, 1.00, 0.00),
    "clouds": (0.00, 0.46, 0.10),
    "far-mountains": (0.18, 0.67, 0.10),
    "mist": (0.42, 0.70, 0.08),
    "shore": (0.54, 1.00, 0.12),
}


def band_alpha(y: int, height: int, start: float, end: float, feather: float) -> int:
    normalized = y / max(height - 1, 1)
    if normalized < start or normalized > end:
        return 0
    if feather <= 0:
        return 255
    lower = min(1.0, (normalized - start) / feather)
    upper = min(1.0, (end - normalized) / feather)
    return round(255 * min(lower, upper))


def main() -> None:
    destination = ROOT / "art" / "world-layers"
    for concept, filename in CONCEPTS.items():
        source = Image.open(ROOT / "art" / "concepts" / filename).convert("RGBA")
        output_dir = destination / concept
        output_dir.mkdir(parents=True, exist_ok=True)
        for name, (start, end, feather) in LAYERS.items():
            layer = source.copy()
            alpha = Image.new("L", source.size)
            alpha.putdata(
                [
                    band_alpha(y, source.height, start, end, feather)
                    for y in range(source.height)
                    for _ in range(source.width)
                ]
            )
            layer.putalpha(alpha)
            layer.save(output_dir / f"{name}.png", optimize=True)

    crane = Image.open(ROOT / "art" / "concepts" / "crane-sprites.png").convert("RGBA")
    transparent = (0, 0, 0, 0)
    edge_seeds = [
        (0, 0),
        (crane.width - 1, 0),
        (0, crane.height - 1),
        (crane.width - 1, crane.height - 1),
        (crane.width // 2, 0),
        (crane.width // 2, crane.height - 1),
    ]
    for seed in edge_seeds:
        ImageDraw.floodfill(crane, seed, transparent, thresh=16)
    crane.save(destination / "crane-sprites-alpha.png", optimize=True)


if __name__ == "__main__":
    main()
