"""Transforma a folha do Ion (public/cyborg-1.png) em mapas de regiao + luz usados pelos NPCs.

Cada quadro sai na mesma escala em que o personagem aparece no jogo (46 px de altura). Cada pixel guarda
a que parte pertence (cabelo, pele, camisa...) e o quanto e claro, para client/figures.js pintar outra
pessoa com o mesmo traco. Uso: python scripts/bake-figures.py
"""
import colorsys, os
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
im = Image.open(os.path.join(ROOT, "public/cyborg-1.png")).convert("RGBA")
F = [[83,22,162,283],[395,22,160,283],[701,22,159,283],[1012,22,160,283],[82,323,158,294],[390,323,171,296],[707,323,159,294],[1018,323,159,294],[78,638,169,294],[389,638,158,293],[700,638,164,293],[1007,638,163,293],[75,953,187,281],[390,950,176,284],[688,948,185,285],[1006,948,179,286]]
K = 46 / 294

def region(r, g, b, y, H, front):
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255); h *= 360
    m = max(r, g, b)
    if m < 58: return "k"
    if g > 150 and b > 170 and r < 130: return "c"          # implante ciano
    if 195 <= h <= 250 and s > .42: return "P" if y > H*.5 else "i"
    if 140 <= h <= 215 and s <= .42 and l < .58 and y > H*.36: return "T"
    if s < .3 and l > .28: return "M" if y > H*.42 or not front else "w"
    if h < 48 or h > 330:
        if y > H*.8: return "B"
        if m > 185 and l > .5: return "S"
        if y < H*.44: return "H" if m < 188 else "S"
        return "S"
    return "k"

out = []
for n, (x, y, w, h) in enumerate(F):
    W, HH = round(w*K), round(h*K)
    c = im.crop((x, y, x+w, y+h)).resize((W, HH), Image.NEAREST)
    regs, lums = [], []
    for j in range(HH):
        a = b = ""
        for i in range(W):
            p = c.getpixel((i, j))
            if p[3] < 128: a += "."; b += "0"; continue
            raised = n >= 12
            reg = region(*p[:3], j, HH, n < 4 or raised)
            if raised and reg == "w" and not (HH*.24 < j < HH*.4 and W*.32 < i < W*.68): reg = "M"
            if raised and reg == "H" and (i < W*.25): reg = "S"
            l = .3*p[0] + .59*p[1] + .11*p[2]
            a += reg; b += str(min(9, int(l/25.6)))
        regs.append(a); lums.append(b)
    out.append((W, HH, regs, lums))
with open(os.path.join(ROOT, "client/figure-data.js"), "w", encoding="utf-8", newline="\n") as f:
    f.write("// Gerado por scripts/bake-figures.py a partir de public/cyborg-1.png. Nao editar a mao.\n")
    f.write("// k contorno, H cabelo, S pele, T camisa, P calca, B bota, M metal, w branco do olho, i iris, c implante.\n")
    f.write("export const FIGURE_FRAMES = [\n")
    for W, HH, r, l in out:
        f.write("  { w: %d, h: %d, part: [%s], light: [%s] },\n" % (W, HH, ",".join('"%s"' % s for s in r), ",".join('"%s"' % s for s in l)))
    f.write("];\n")
for q in (0, 4, 12):
    print("\n".join(out[q][2])); print()
