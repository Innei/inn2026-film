"""Read explicit OpenType outlines. No host font matching or substitution."""
import json
import os
import sys
from pathlib import Path
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

root = Path(os.environ.get("FONT_DIR", Path.home() / "Library/Fonts"))
serif = "NotoSerifCJKsc-Medium.otf"
bold = "SourceHanSerifCN-Bold.ttf"
files = dict(serif=serif, bold=bold, chapter=bold, title=bold, outline=bold, pencil=serif,
             ui="HarmonyOS_Sans_SC_Regular.ttf", mono="RobotoMono[wght].ttf")
out = {}
for face, chars in json.load(sys.stdin).items():
    with TTFont(root / files[face]) as font:
        cmap = font.getBestCmap()
        missing = [c for c in chars if ord(c) not in cmap]
        if missing:
            raise ValueError(f"{files[face]} lacks {missing}")
        glyphs = font.getGlyphSet(location={"wght": 600} if face == "mono" else None)
        out[face] = {}
        for c in chars:
            glyph = glyphs[cmap[ord(c)]]
            path = SVGPathPen(glyphs)
            bounds = BoundsPen(glyphs)
            glyph.draw(path)
            glyph.draw(bounds)
            out[face][c] = [font["head"].unitsPerEm, glyph.width, bounds.bounds, path.getCommands()]
json.dump(out, sys.stdout)
