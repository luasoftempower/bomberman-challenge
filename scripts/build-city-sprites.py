"""Gera os sprites dos prédios de Ampéria em public/city/ a partir das artes originais.

Tira o fundo branco (só o que está ligado à borda da imagem, para não apagar
paredes brancas), recorta, reduz e salva em PNG com paleta de 256 cores.

Uso: python scripts/build-city-sprites.py <pasta-com-as-artes>
Precisa do Pillow (pip install pillow).
"""
import os
import sys
from collections import deque

from PIL import Image

# arquivo original -> nome do sprite no jogo
SPRITES = {
    "2.webp": "house-garden",
    "3.webp": "house-dome",
    "4.webp": "house-balcony",
    "9.webp": "house-modern",
    "7.webp": "lab",
    "8.webp": "recharge-center",
    "10.webp": "tower-hq",
    "11.webp": "tower-oval",
    "5.webp": "tower-spire",
    "6.webp": "tower-twist",
}
MAX_SIZE = 640


def is_background(pixel):
    r, g, b, a = pixel
    return a < 20 or (min(r, g, b) >= 232 and max(r, g, b) - min(r, g, b) <= 22)


def cutout(image):
    image = image.convert("RGBA")
    width, height = image.size
    pixels = image.load()
    removed = bytearray(width * height)
    queue = deque()
    for x in range(width):
        queue.extend(((x, 0), (x, height - 1)))
    for y in range(height):
        queue.extend(((0, y), (width - 1, y)))
    while queue:
        x, y = queue.popleft()
        index = y * width + x
        if removed[index] or not is_background(pixels[x, y]):
            continue
        removed[index] = 1
        pixels[x, y] = (0, 0, 0, 0)
        if x > 0: queue.append((x - 1, y))
        if x < width - 1: queue.append((x + 1, y))
        if y > 0: queue.append((x, y - 1))
        if y < height - 1: queue.append((x, y + 1))
    # Pixels claros colados no fundo viram semitransparentes (sem halo branco).
    for y in range(1, height - 1):
        for x in range(1, width - 1):
            r, g, b, a = pixels[x, y]
            if a and min(r, g, b) > 200 and any(removed[(y + dy) * width + x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                pixels[x, y] = (r, g, b, 90)
    return image.crop(image.getbbox())


def main():
    source = sys.argv[1]
    target = os.path.join(os.path.dirname(__file__), "..", "public", "city")
    os.makedirs(target, exist_ok=True)
    for original, name in SPRITES.items():
        image = cutout(Image.open(os.path.join(source, original)))
        scale = MAX_SIZE / max(image.size)
        image = image.resize((round(image.width * scale), round(image.height * scale)), Image.LANCZOS)
        image = image.quantize(256, method=Image.Quantize.FASTOCTREE)
        path = os.path.join(target, f"{name}.png")
        image.save(path, optimize=True)
        print(f"{name}.png {image.size} {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    main()
