"""Contact sheet of a recorded clip: 12 frames spread over time, each stamped with its time."""
import json, sys
from PIL import Image, ImageDraw
name = sys.argv[1]; times = [float(x) for x in sys.argv[2:]]
d = json.load(open(f"clips/{name}/frames.json")); f = d["frames"]; t0 = f[0]["t"]
end = f[-1]["t"] - t0
if not times: times = [end * i / 11 for i in range(12)]
for e in d["events"]:
    if e["kind"] != "scroll": print(round(e["t"] - t0, 2), e["kind"], e.get("text", "")[:40], round(e.get("x", 0)), round(e.get("y", 0)))
print("end", round(end, 1))
W, H = 720, 450; cols = 4; rows = (len(times) + cols - 1) // cols
sheet = Image.new("RGB", (W * cols, H * rows), "white")
for i, T in enumerate(times):
    fr = min(f, key=lambda x: abs(x["t"] - t0 - T))
    im = Image.open(f"clips/{name}/{fr['file']}").resize((W, H))
    ImageDraw.Draw(im).rectangle([0, 0, 90, 30], fill="black"); ImageDraw.Draw(im).text((6, 8), f"{T:.1f}s", fill="white")
    sheet.paste(im, ((i % cols) * W, (i // cols) * H))
sheet.save(f"clips/{name}-sheet.jpg", quality=80)
