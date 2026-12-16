"""Reading a picture (an image file or a scanned page) into text that can be indexed."""

VISION_PROMPT = """Read this picture for a student who cannot see it.

1. First copy ALL the text you can see, exactly as written, line by line. Keep numbers,
   names and dates exactly as they are.
2. Then, under the heading "What the picture shows:", describe everything else in plain
   words: photos, drawings, charts (with their numbers), tables, diagrams and handwriting.

Only write what is really in the picture. Do not guess and do not explain it yet.
If there is no text, skip step 1."""
