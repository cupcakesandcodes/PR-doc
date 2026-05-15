import sentry_sdk
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.celery import CeleryIntegration

from app.config import get_settings
from app.routers import webhooks, drafts

settings = get_settings()

# ── Sentry ────────────────────────────────────────────────────────────────────
if settings.sentry_dsn:
    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        environment=settings.environment,
        integrations=[FastApiIntegration(), CeleryIntegration()],
        traces_sample_rate=0.2,
    )

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="PRDoc API",
    description="AI-powered documentation that writes itself when you merge a PR.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(webhooks.router, prefix="/api")
app.include_router(drafts.router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "ok", "service": "prdoc-api"}
