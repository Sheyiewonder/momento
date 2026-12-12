
import hashlib
import hmac
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import case
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.rate_limit import RateLimitBucket


def make_bucket_key(scope: str, identifier: str) -> str:
    """
    Generate a keyed hash so raw identifiers are not stored.
    """
    value = f"{scope}:{identifier}".encode()

    return hmac.new(
        settings.SECRET_KEY.encode(),
        value,
        hashlib.sha256,
    ).hexdigest()


async def enforce_rate_limits(
    db: AsyncSession,
    limits: list[tuple[str, str, int, timedelta]],
):
    """
    Each entry:
        (scope, identifier, maximum_requests, window)

    Uses PostgreSQL ON CONFLICT to update counters atomically.
    """

    now = datetime.now(timezone.utc)
    exceeded_retry_after = 0

    for scope, identifier, maximum, window in limits:
        key = make_bucket_key(scope, identifier)
        cutoff = now - window

        reset_window = RateLimitBucket.window_started_at <= cutoff

        statement = (
            insert(RateLimitBucket)
            .values(
                key=key,
                count=1,
                window_started_at=now,
                updated_at=now,
            )
            .on_conflict_do_update(
                index_elements=[RateLimitBucket.key],
                set_={
                    "count": case(
                        (reset_window, 1),
                        else_=RateLimitBucket.count + 1,
                    ),
                    "window_started_at": case(
                        (reset_window, now),
                        else_=RateLimitBucket.window_started_at,
                    ),
                    "updated_at": now,
                },
            )
            .returning(
                RateLimitBucket.count,
                RateLimitBucket.window_started_at,
            )
        )

        result = await db.execute(statement)
        count, window_started_at = result.one()

        if count > maximum:
            if window_started_at.tzinfo is None:
                window_started_at = window_started_at.replace(
                    tzinfo=timezone.utc
                )

            remaining = window - (now - window_started_at)

            retry_after = max(
                1,
                int(remaining.total_seconds()) + 1,
            )

            exceeded_retry_after = max(
                exceeded_retry_after,
                retry_after,
            )

    # Persist counters even when a limit has been exceeded.
    await db.commit()

    if exceeded_retry_after:
        raise HTTPException(
            status_code=429,
            detail="Too many requests. Please try again later.",
            headers={
                "Retry-After": str(exceeded_retry_after),
            },
        )
