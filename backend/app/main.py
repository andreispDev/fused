"""create_app(): routers, middleware and error handlers. Nothing else."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.api.background import delete_expired_files_forever
from app.api.guard import require_unlocked
from app.api.middleware import (
    OriginCheckMiddleware,
    RateLimitMiddleware,
    SecurityHeadersMiddleware,
)
from app.api.rate_limit import FixedWindowLimiter
from app.api.routes import (
    changes,
    chat,
    cloud,
    conversations,
    dashboard,
    explain,
    export,
    files,
    folders,
    grammar,
    health,
    letters,
    lock,
    memory,
    models,
    notes,
    project_files,
    project_memory,
    reminders,
    roles,
    scans,
    search,
    settings,
    tasks,
    templates,
    workspace,
)
from app.core.config import EnvConfig, get_config
from app.core.constants import (
    API_PREFIX,
    AUTO_DELETE_CHECK_SECONDS,
    RATE_LIMIT_REQUESTS,
    RATE_LIMIT_WINDOW_SECONDS,
    SECURITY_HEADERS,
)
from app.core.container import get_container
from app.core.errors import AppError
from app.core.logging import configure_logging


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Build the container (creates the database) at startup; close resources at shutdown."""
    container = get_container()
    container.ingestion.fail_interrupted()
    container.scans.fail_interrupted()
    cleanup = asyncio.create_task(
        delete_expired_files_forever(container.maintenance, AUTO_DELETE_CHECK_SECONDS)
    )
    # Load the chat model in the background so startup is not blocked but the first answer is fast.
    warm_up = asyncio.create_task(container.models.warm_up(container.settings.get().model))
    yield
    warm_up.cancel()
    cleanup.cancel()
    await container.aclose()


def register_error_handlers(app: FastAPI) -> None:
    """Map every AppError to a JSON response with its status code."""

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code, content={"error": exc.code, "message": exc.message}
        )


def add_middleware(app: FastAPI, cfg: EnvConfig) -> None:
    """The last one added runs first: unknown hosts are refused before anything else."""
    app.add_middleware(SecurityHeadersMiddleware, headers=SECURITY_HEADERS)
    limiter = FixedWindowLimiter(RATE_LIMIT_REQUESTS, RATE_LIMIT_WINDOW_SECONDS)
    app.add_middleware(RateLimitMiddleware, limiter=limiter)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Content-Type", "Accept"],
    )
    app.add_middleware(OriginCheckMiddleware, allowed_origins=cfg.cors_origin_list)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=cfg.allowed_host_list)


def create_app() -> FastAPI:
    """Build the FastAPI application."""
    cfg = get_config()
    configure_logging(cfg.log_level)
    app = FastAPI(title="Train of Thoughts", lifespan=lifespan)
    add_middleware(app, cfg)
    register_error_handlers(app)
    # Reachable while locked; due reminders then hide their titles (the tray still reminds).
    for module in (health, lock, reminders):
        app.include_router(module.router, prefix=API_PREFIX)
    locked = (
        *(
            conversations,
            folders,
            project_files,
            project_memory,
            notes,
            tasks,
            roles,
            chat,
            search,
            memory,
            explain,
            settings,
        ),
        *(models, cloud, files, grammar, dashboard, letters, templates, export),
        *(workspace, changes, scans),
    )
    for module in locked:
        app.include_router(
            module.router, prefix=API_PREFIX, dependencies=[Depends(require_unlocked)]
        )
    return app


app = create_app()
