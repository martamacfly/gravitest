"""Genera los iconos PNG de Gravitest a partir de icons/logo.svg.

Uso: python tools/make_icons.py
Necesita Chrome o Edge instalado (lo usa en modo headless para pintar el SVG) y Pillow.
Los PNG salen a sangre (sin esquinas redondeadas): el sistema del móvil ya recorta la forma.
"""
import shutil
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent.parent
icons = root / "icons"
svg = (icons / "logo.svg").read_text(encoding="utf-8")
full_bleed = svg.replace('rx="230"', 'rx="0"')

browsers = [
    shutil.which("chrome"), shutil.which("msedge"),
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    shutil.which("google-chrome"), shutil.which("chromium"),
]
browser = next(b for b in browsers if b and Path(b).exists())

with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    page = tmp / "logo.html"
    page.write_text(
        "<!doctype html><style>html,body{margin:0}svg{display:block;width:1024px;height:1024px}</style>"
        + full_bleed, encoding="utf-8")
    shot = tmp / "logo.png"
    subprocess.run([browser, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                    "--window-size=1024,1024", f"--screenshot={shot}", page.as_uri()],
                   check=True, capture_output=True)
    img = Image.open(shot).convert("RGB").crop((0, 0, 1024, 1024))

for n in (512, 192):
    img.resize((n, n), Image.LANCZOS).save(icons / f"icon-{n}.png", optimize=True)
img.resize((180, 180), Image.LANCZOS).save(icons / "apple-touch-icon.png", optimize=True)
print("ok", icons)
