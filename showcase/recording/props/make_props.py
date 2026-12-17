"""Make the two demo props: class notes as a PDF, and a photo of a whiteboard."""
import pymupdf
from PIL import Image, ImageDraw, ImageFont, ImageFilter

PAGES = [
    ("Biology 101 - Chapter 3: Photosynthesis",
     "Photosynthesis is how green plants make their own food. It happens mostly in the leaves, "
     "inside tiny parts of the cell called chloroplasts. Chloroplasts contain chlorophyll, the green "
     "pigment that absorbs light energy."),
    ("3.1 What a plant needs",
     "A plant needs three things for photosynthesis: sunlight, water and carbon dioxide. "
     "Water comes up from the roots through the stem. Carbon dioxide enters the leaf through small "
     "openings called stomata. Sunlight is absorbed by chlorophyll."),
    ("3.2 What a plant makes",
     "Photosynthesis makes glucose and oxygen. Glucose is a sugar the plant uses for energy and "
     "growth; extra glucose is stored as starch. Oxygen is released into the air through the stomata.\n\n"
     "Word equation: carbon dioxide + water --(light)--> glucose + oxygen"),
    ("3.3 Light and dark stages",
     "Stage 1, the light reactions, happen in the thylakoids and need light. They split water and "
     "release oxygen. Stage 2, the Calvin cycle, happens in the stroma and does not need light "
     "directly. It uses carbon dioxide to build glucose.\n\nQuiz on Friday: know both stages."),
]
doc = pymupdf.open()
for title, body in PAGES:
    page = doc.new_page()
    page.insert_textbox(pymupdf.Rect(60, 60, 540, 110), title, fontsize=18, fontname="helv")
    page.insert_textbox(pymupdf.Rect(60, 120, 540, 780), body, fontsize=12, fontname="helv")
doc.save("biology-chapter-3.pdf")

W, H = 1600, 1000
img = Image.new("RGB", (W, H), (246, 246, 242))
d = ImageDraw.Draw(img)
d.rectangle([20, 20, W - 20, H - 20], outline=(180, 180, 175), width=14)
pen = ImageFont.truetype("C:/Windows/Fonts/segoepr.ttf", 64)
small = ImageFont.truetype("C:/Windows/Fonts/segoepr.ttf", 52)
d.text((110, 90), "Photosynthesis", font=ImageFont.truetype("C:/Windows/Fonts/segoeprb.ttf", 92), fill=(30, 60, 140))
d.line([110, 215, 760, 215], fill=(30, 60, 140), width=6)
d.text((110, 300), "light + water + CO2", font=pen, fill=(25, 25, 25))
d.text((110, 400), "        ->  glucose + O2", font=pen, fill=(25, 25, 25))
d.text((110, 560), "1. Light reactions (thylakoids)", font=small, fill=(150, 30, 30))
d.text((110, 650), "2. Calvin cycle (stroma)", font=small, fill=(150, 30, 30))
d.text((110, 790), "Quiz on Friday!", font=pen, fill=(20, 110, 50))
img = img.filter(ImageFilter.GaussianBlur(0.6))
img.save("whiteboard.png")
print("ok")
