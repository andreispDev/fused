"""Reading a picture (an image file or a scanned page) into text that can be indexed."""

VISION_PROMPT = """Read this picture for a student who cannot see it. Your answer has two parts.

Part 1, under the heading "Text in the picture:": copy ALL the text you can see, exactly as
written, line by line. Keep numbers, names and dates exactly as they are. If there is no
text, write "(none)".

Part 2, under the heading "What the picture shows:": ALWAYS describe the rest in plain words:
photos, drawings, shapes and their colours, charts (with their numbers), tables, diagrams
and handwriting.

Only write what is really in the picture. Do not guess and do not explain it yet."""
