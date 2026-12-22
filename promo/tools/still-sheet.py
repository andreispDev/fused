"""One picture of stills: still-sheet.py out.jpg columns file..."""
import sys

from PIL import Image, ImageDraw

out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
W, H = 2400 // cols, 2400 // cols * 9 // 16
sheet = Image.new("RGB", (cols * W, (len(files) + cols - 1) // cols * H))
for i, f in enumerate(files):
    sheet.paste(Image.open(f).convert("RGB").resize((W - 4, H - 4)), (i % cols * W, i // cols * H))
    ImageDraw.Draw(sheet).text((i % cols * W + 6, i // cols * H + 4), f.split("/")[-1][:-4], fill="red")
sheet.save(out)
