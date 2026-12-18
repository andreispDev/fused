# PyInstaller recipe: the backend and the built screens as one folder (no Python needed).
# Run by build.ps1. A folder, not one .exe: a one-file build unpacks itself on every start
# (slow) and runs as two processes, so closing the app could leave the server running.
from pathlib import Path

from PyInstaller.utils.hooks import collect_all, collect_submodules

ROOT = Path(SPECPATH).parent
BACKEND = ROOT / "backend"

# Chroma loads its parts by name at run time, so static analysis can't find them.
chroma_datas, chroma_binaries, chroma_imports = collect_all("chromadb")
# python-pptx ships XML templates; the Anthropic SDK imports its sign-in helpers lazily.
pptx_datas, _, pptx_imports = collect_all("pptx")
anthropic_imports = collect_submodules("anthropic")
# Bandit finds its checks through package metadata (entry points) at run time.
bandit_datas, _, bandit_imports = collect_all("bandit")

analysis = Analysis(
    [str(BACKEND / "app" / "desktop.py")],
    pathex=[str(BACKEND)],
    binaries=chroma_binaries,
    datas=[(str(ROOT / "frontend" / "dist"), "dist"), *chroma_datas, *pptx_datas, *bandit_datas],
    hiddenimports=[
        *chroma_imports,
        *pptx_imports,
        *anthropic_imports,
        *bandit_imports,
        *collect_submodules("app"),
    ],
    # Chroma's own embedding models are never used (Ollama embeds), and tests stay out.
    excludes=["onnxruntime", "tokenizers", "torch", "tensorflow", "pytest", "respx", "tkinter"],
)
pyz = PYZ(analysis.pure)
exe = EXE(
    pyz,
    analysis.scripts,
    exclude_binaries=True,
    name="train-of-thoughts-backend",
    console=True,  # the desktop app starts it hidden; a console keeps stdout/stderr working
)
COLLECT(exe, analysis.binaries, analysis.datas, name="train-of-thoughts-backend")
