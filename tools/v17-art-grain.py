"""Generate a tiny, static, tileable Ember Spire grain texture (seed 17017)."""
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/textures/v17-ember-grain.svg'
RNG = random.Random(17017)
COLORS = ['#d7c59b', '#8ba49b', '#e59a62', '#22352f']
marks = []
for _ in range(270):
    x, y = RNG.randrange(128), RNG.randrange(128)
    color = RNG.choice(COLORS)
    opacity = RNG.choice(['.12', '.16', '.2', '.25', '.3'])
    if RNG.random() < .78:
        size = RNG.choice([1, 1, 2])
        marks.append(f'<rect x="{x}" y="{y}" width="{size}" height="1" fill="{color}" opacity="{opacity}"/>')
    else:
        marks.append(f'<circle cx="{x}" cy="{y}" r=".7" fill="{color}" opacity="{opacity}"/>')
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">' + ''.join(marks) + '</svg>\n')
print(f'{OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes; static vector marks, no filters')
