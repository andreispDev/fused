"""Desktop entry point: one local server for the screens and the API (started by the Tauri app)."""

import argparse
import os
import sys
import threading
from pathlib import Path

import uvicorn
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.staticfiles import StaticFiles
from starlette.types import ASGIApp, Receive, Scope, Send

from app.api.middleware import SecurityHeadersMiddleware
from app.core.config import get_config
from app.core.constants import API_PREFIX, DESKTOP_HOST, UI_SECURITY_HEADERS
from app.main import app as api_app

# Where PyInstaller unpacks bundled files; in a source checkout, the frontend build.
_BUNDLE_DIR = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parents[2] / "frontend"))
DEFAULT_UI_DIR = _BUNDLE_DIR / "dist"


def build_ui_app(ui_dir: Path, allowed_hosts: list[str]) -> ASGIApp:
    """The built frontend as static files, with the same host check as the API."""
    ui: ASGIApp = StaticFiles(directory=ui_dir, html=True)
    ui = SecurityHeadersMiddleware(ui, UI_SECURITY_HEADERS)
    return TrustedHostMiddleware(ui, allowed_hosts=allowed_hosts)


def build_desktop_app(api: ASGIApp, ui: ASGIApp) -> ASGIApp:
    """Send /api and the app's startup/shutdown to the API; everything else to the screens."""

    async def desktop_app(scope: Scope, receive: Receive, send: Send) -> None:
        is_api = scope["type"] == "lifespan" or str(scope.get("path", "")).startswith(API_PREFIX)
        await (api if is_api else ui)(scope, receive, send)

    return desktop_app


def exit_when_parent_closes() -> None:
    """Stop the server when the desktop window's process ends (its end of stdin closes)."""

    def wait_for_eof() -> None:
        sys.stdin.buffer.read()
        os._exit(0)  # the parent is gone: no one is left to show answers to

    threading.Thread(target=wait_for_eof, daemon=True).start()


def main() -> None:
    """Parse the arguments and serve until stopped."""
    parser = argparse.ArgumentParser(description="Train of Thoughts desktop server")
    parser.add_argument("--port", type=int, required=True)
    parser.add_argument("--ui-dir", type=Path, default=DEFAULT_UI_DIR)
    parser.add_argument("--exit-with-parent", action="store_true")
    args = parser.parse_args()
    if args.exit_with_parent:
        exit_when_parent_closes()
    ui = build_ui_app(args.ui_dir, get_config().allowed_host_list)
    # log_config=None: keep the app's own logging setup instead of uvicorn's.
    uvicorn.run(build_desktop_app(api_app, ui), host=DESKTOP_HOST, port=args.port, log_config=None)


if __name__ == "__main__":
    main()
