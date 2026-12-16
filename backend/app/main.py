"""create_app(): routers, middleware and error handlers. Nothing else."""

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.background import delete_expired_files_forever
from app.api.routes import (
    chat,
    conversations,
    dashboard,
    files,
    folders,
    grammar,
    health,
    models,
    settings,
)
from app.core.config import get_config
from app.core.constants import API_PREFIX, AUTO_DELETE_CHECK_SECONDS
from app.core.container import get_container
from app.core.errors import AppError
from app.core.logging import configure_logging


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Build the container (creates the database) at startup; close resources at shutdown."""
    container = get_container()
    container.ingestion.fail_interrupted()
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


def create_app() -> FastAPI:
    """Build the FastAPI application."""
    cfg = get_config()
    configure_logging(cfg.log_level)
    app = FastAPI(title="Train of Thoughts", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.cors_origin_list,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    routers = (health, conversations, folders, chat, settings, models, files, grammar, dashboard)
    for module in routers:
        app.include_router(module.router, prefix=API_PREFIX)
    return app


app = create_app()
