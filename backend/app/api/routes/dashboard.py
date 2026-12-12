from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.occasion import Occasion
from app.models.wish import Wish


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
async def dashboard_summary(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    occasion_count = await db.scalar(
        select(func.count(Occasion.id)).where(
            Occasion.user_id == user.id
        )
    )

    wish_count = await db.scalar(
        select(func.count(Wish.id))
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .where(Occasion.user_id == user.id)
    )

    # photo_count = await db.scalar(
    #     select(func.count(Occasion.id))
    #     .where(Occasion.user_id == user.id)
    # )

    # Count occasion photos and wish photos separately.
    from app.models.occasion import OccasionPhoto
    from app.models.wish import WishPhoto

    occasion_photo_count = await db.scalar(
        select(func.count(OccasionPhoto.id))
        .join(Occasion, OccasionPhoto.occasion_id == Occasion.id)
        .where(Occasion.user_id == user.id)
    )

    wish_photo_count = await db.scalar(
        select(func.count(WishPhoto.id))
        .join(Wish, WishPhoto.wish_id == Wish.id)
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .where(Occasion.user_id == user.id)
    )

    recent_result = await db.execute(
        select(Wish)
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .options(
            selectinload(Wish.photos),
            selectinload(Wish.occasion),
        )
        .where(Occasion.user_id == user.id)
        .order_by(Wish.created_at.desc())
        .limit(6)
    )

    recent_wishes = [
        {
            "id": str(wish.id),
            "sender_name": wish.sender_name,
            "message": wish.message,
            "occasion_title": wish.occasion.title,
            "created_at": wish.created_at.isoformat(),
            "photos": [
                photo.image_url for photo in wish.photos
            ],
        }
        for wish in recent_result.scalars().unique().all()
    ]

    occasions_result = await db.execute(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
            selectinload(Occasion.wishes),
        )
        .where(Occasion.user_id == user.id)
        .order_by(Occasion.created_at.desc())
    )

    occasions = [
        {
            "id": str(item.id),
            "title": item.title,
            "slug": item.slug,
            "occasion_type": item.occasion_type,
            "event_date": (
                item.event_date.isoformat()
                if item.event_date else None
            ),
            "share_url": f"/{user.username}/{item.slug}",
            "wish_count": len(item.wishes),
            "photos": [
                photo.image_url for photo in item.photos
            ],
        }
        for item in occasions_result.scalars().unique().all()
    ]

    return {
        "user": {
            "username": user.username,
            "email": user.email,
        },
        "stats": {
            "occasion_count": occasion_count or 0,
            "wish_count": wish_count or 0,
            "photo_count": (
                (occasion_photo_count or 0)
                + (wish_photo_count or 0)
            ),
        },
        "occasions": occasions,
        "recent_wishes": recent_wishes,
    }