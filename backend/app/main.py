
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import engine
from app.models import Base
from app.api.routes.auth import router as auth_router
from app.api.routes.occasions import router as occasions_router
from app.api.routes.public import router as public_router
from app.api.routes.dashboard import router as dashboard_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Development convenience. Use Alembic migrations
    # to manage schema changes in production.
    if settings.ENVIRONMENT == "development":
        async with engine.begin() as connection:
            await connection.run_sync(Base.metadata.create_all)

    yield

    await engine.dispose()


app = FastAPI(
    title="Momento API",
    description="""
    ## Every moment deserves to be remembered.

    Momento backend API.

    ### Modules
    - Authentication
    - User management
    - Occasions
    - Photos and galleries
    - Wishes
    - Notifications
    """,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL,
        "https://momento-omega-six.vercel.app",
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api")
app.include_router(occasions_router, prefix="/api")
app.include_router(public_router, prefix="/api")
app.include_router(dashboard_router, prefix="/api")

@app.get("/", tags=["General"])
async def root():
    return {
        "message": "Welcome to Momento API",
        "status": "running",
    }


@app.get("/health", tags=["General"])
async def health():
    return {"status": "healthy"}
