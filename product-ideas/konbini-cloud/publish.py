"""Builds the copy of Konbini Cloud that goes online. Nothing here is changed.
   python publish.py <empty output folder>
The lane (store-c.html) becomes the home page, the gallery becomes gallery.html, and PNGs become smaller WebPs."""
import re, shutil, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

src, out = Path(__file__).resolve().parent, Path(sys.argv[1]).resolve()
if out.exists() and any(p.name != '.git' for p in out.iterdir()): sys.exit(f'{out} is not empty')
PAGES = 'bento dev-bio dev-bio-b dev-bio-c flyer game index kitchen pairing shelf social store store-b store-c'.split()
NAMES = {'index.html': 'gallery.html', 'store-c.html': 'index.html'}
PNG = re.compile(r'''((?:assets|previews|mockups)/[^"'`)\s<>]*?)\.png''')

def text(f, to):
    t = f.read_text(encoding='utf8')
    t = re.sub(r'(?<![\w/.-])(index|store-c)\.html', lambda m: NAMES[m[0]], t)
    t = PNG.sub(r'\1.webp', t)
    t = t.replace('`}.png"', '`}.webp"') # the flyer picks between two folders
    to.parent.mkdir(parents=True, exist_ok=True); to.write_bytes(t.encode())

def picture(f):
    to = (out / f.relative_to(src)).with_suffix('.webp'); to.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(f) as im: im.convert('RGBA').save(to, 'WEBP', quality=88, method=4)

for n in PAGES: text(src / f'{n}.html', out / NAMES.get(f'{n}.html', f'{n}.html'))
text(src / 'backs.js', out / 'backs.js')
for f in (src / 'boards').rglob('*'):
    if f.suffix in ('.html', '.css'): text(f, out / f.relative_to(src))
with ThreadPoolExecutor(4) as pool:
    list(pool.map(picture, [*(src / 'assets').glob('*.png'), *(src / 'previews').rglob('*.png'), *(src / 'mockups').glob('*.png')]))
shutil.copytree(src / 'assets/icons', out / 'assets/icons')
for f in (src / 'fonts').rglob('*'):
    if f.suffix in ('.css', '.woff2'): to = out / f.relative_to(src); to.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(f, to)
(out / '.nojekyll').touch()
(out / 'README.md').write_bytes('''# Konbini Cloud

A pretend Japanese convenience store where every product is a cloud service.

Open it: https://fptstuden.github.io/konbini-cloud/

These files are built by `product-ideas/konbini-cloud/publish.py` in [tiny-duty-free](https://github.com/FPTSTUDEN/tiny-duty-free). Change them there, not here.

Nothing is for sale. Service names belong to their owners, who aren't involved. The gopher charm is redrawn from the [Go gopher](https://go.dev/blog/gopher) by Renee French, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Fonts: Dela Gothic One and Zen Kaku Gothic New, SIL Open Font License 1.1.
'''.encode())
