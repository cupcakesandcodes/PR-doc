from celery import Celery
from app.config import get_settings

settings = get_settings()

celery_app = Celery(
    "prdoc",
    broker=settings.redis_url,
    backend=settings.redis_url,
    include=["app.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="UTC",
    enable_utc=True,
    # Prevent duplicate processing via task acknowledgement after completion
    task_acks_late=True,
    task_reject_on_worker_lost=True,
    # Retry policy
    task_default_retry_delay=30,
    task_max_retries=3,
    # Result expiry
    result_expires=86400,  # 24 hours
)
