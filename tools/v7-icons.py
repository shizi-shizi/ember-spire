#!/usr/bin/env python3
"""Original 24px etched pictograms; one dark ground and a two-pixel warm stroke."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'assets/icons/v7'; OUT.mkdir(parents=True,exist_ok=True)
icons={
'attack':'<path d="M6 18 18 6l1-3-3 1L5 15m-2-1 7 7m-5-2-3 3"/>',
'guard':'<path d="m12 3 8 3-1 9-7 6-7-6-1-9zM12 7v10M8 11h8"/>',
'charge':'<path d="M6 3h12M6 21h12M7 4c0 5 10 11 10 16M17 4c0 5-10 11-10 16M8 17h8"/>',
'buff':'<path d="m12 3 3 6 6 3-6 3-3 6-3-6-6-3 6-3zM12 8v8M8 12h8"/>',
'debuff':'<path d="M5 6h14v6l-7 8-7-8zM8 10h8M9 14h6"/>',
'junk':'<path d="m5 3 14 2-1 16-14-2zM8 7l7 1M8 11l5 1M8 15l6 1M16 3l-3 5 3 4-4 8"/>',
'summon':'<path d="m12 2 2 6 6 2-6 2-2 6-2-6-6-2 6-2zM4 18l-1 3m17-4 1 4m-9 0v1"/>',
'burn':'<path d="M13 2c2 7 7 8 7 13a8 8 0 0 1-16 0c0-4 3-7 5-9l1 7c3-2 3-6 3-11zM12 15c-4 4-1 7 2 5 2-1 0-4-2-5z"/>',
'poison':'<path d="M10 3h4M10 3v6L4 17q-2 4 3 4h10q5 0 3-4l-6-8V3M7 15h10M10 18h1m3-1h1"/>',
'weak':'<path d="m5 4 6 6-4 2 7 8M19 4l-6 6 4 2-7 8M3 12h3m12 0h3"/>',
'vulnerable':'<path d="m12 2 9 10-9 10L3 12zM13 6l-4 6 6-1-4 7"/>',
'strength':'<path d="m5 14 3-7 3 1 1-4 3 1 1 7 4 1-2 7H7zM8 14h7"/>',
'dex':'<path d="M19 3C8 4 5 8 5 18l-2 3M6 17l8-10M7 12l4 1m0-5 3 1M9 17c7 1 11-6 10-14"/>',
'thorns':'<path d="M5 21 17 3M7 18l-4-5 7 1m2-4-3-6 7 2m-5 10 7 1-2-7"/>',
'regen':'<path d="M5 11a7 7 0 1 1 2 7M3 5v6h6M12 8v8M8 12h8"/>',
'ritual':'<path d="M4 20h16M6 16h12M8 12h8M10 8h4M12 2v3M4 7l2 2m14-2-2 2"/>',
'retain':'<path d="M6 10V7a6 6 0 0 1 12 0v3M4 10h16v11H4zM12 14v3"/>',
'elite':'<path d="m12 2 3 5 6 1-3 6 1 7-7-3-7 3 1-7-3-6 6-1zM9 11l6 6m0-6-6 6"/>',
'boss':'<path d="M4 20h16M6 20V8l6-6 6 6v12M3 9h18M8 14h8M12 10v10"/>',
'event':'<path d="M7 7a5 5 0 1 1 9 3l-4 3v3M12 20h.01M3 3h2m14 18h2"/>',
'shop':'<path d="M4 9h16l-2-6H6zM5 9v12h14V9M9 21v-7h6v7M3 9q3 5 6 0 3 5 6 0 3 5 6 0"/>',
'rest':'<path d="M4 19h16M7 22l10-6M7 16l10 6M12 2c3 5 6 5 6 9a6 6 0 0 1-12 0c0-3 2-5 4-6l1 5z"/>',
'chest':'<path d="M3 9h18v12H3zM4 9V4h16v5M3 13h18M10 11h4v5h-4z"/>',
'ember':'<path d="M8 4h8l2 4-2 11H8L6 8zM5 4h14M7 21h10M12 1v3M12 8c-5 6 3 7 0 0z"/>',
'neutral':'<path d="m12 2 7 5v10l-7 5-7-5V7zM8 8h8v8H8z"/>'
}
for name,body in icons.items():
    (OUT/(name+'.svg')).write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" rx="3" fill="#14201f"/><g fill="none" stroke="#e3c18c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+body+'</g></svg>')
css=['/* Original pictograms; same silhouettes in route, intent and status views. */']
for name in ['attack','guard','charge','buff','debuff','junk','summon']:
    css.append('.intent[data-intent="'+name+'"]{--intent-icon:url("../assets/icons/v7/'+name+'.svg")}')
for name in ['burn','poison','weak','vulnerable','strength','dex','thorns','regen','ritual','retain','chargedDamage','block']:
    file={'chargedDamage':'charge','block':'guard'}.get(name,name)
    css.append('.status-icon[data-status="'+name+'"]{--status-icon:url("../assets/icons/v7/'+file+'.svg")}')
for name in ['fight','elite','boss','event','shop','rest','chest']:
    file={'fight':'attack'}.get(name,name)
    css.append('.map-node.'+name+'{--node-icon:url("../assets/icons/v7/'+file+'.svg")}')
(ROOT/'tools/v7-icons.css').write_text('\n'.join(css)+'\n')
print('Generated',len(icons),'pictograms')
