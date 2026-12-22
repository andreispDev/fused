# Joins stills into one contact sheet: python tools/sheet.py out/sheet.jpg a.png b.png …
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).convert("RGB") for f in files]
w, h = ims[0].size
cols = 3
rows = (len(ims) + cols - 1) // cols
sheet = Image.new("RGB", (cols * w, rows * (h + 28)), "#222")
d = ImageDraw.Draw(sheet)
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * w, (i // cols) * (h + 28)
    sheet.paste(im, (x, y + 28))
    d.text((x + 8, y + 6), f.split("/")[-1], fill="#fff")
sheet.save(out, quality=85)
