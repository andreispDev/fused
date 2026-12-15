"""create_app(): routers, middleware and error handlers. Nothing else."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import health
from app.core.config import get_config
from app.core.constants import API_PREFIX
from app.core.container import get_container
from app.core.errors import AppError
from app.core.logging import configure_logging


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Close shared resources when the server stops."""
    yield
    await get_container().aclose()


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
    app.include_router(health.router, prefix=API_PREFIX)
    return app


app = create_app()
