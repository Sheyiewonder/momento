import uuid
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.occasion import Occasion
from app.models.wish import Wish, WishPhoto


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def serialize_wish(wish: Wish):
    return {
        "id": str(wish.id),
        "sender_name": wish.sender_name,
        "message": wish.message,
        "occasion_title": wish.occasion.title,
        "created_at": wish.created_at.isoformat(),
        "photos": [
            {
                "id": str(photo.id),
                "image_url": photo.image_url,
            }
            for photo in wish.photos
        ],
    }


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

    wish_photo_count = await db.scalar(
        select(func.count(WishPhoto.id))
        .join(Wish, WishPhoto.wish_id == Wish.id)
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .where(Occasion.user_id == user.id)
    )

    # Only the five newest wishes appear in the Recent Wishes section.
    recent_result = await db.execute(
        select(Wish)
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .options(
            selectinload(Wish.photos),
            selectinload(Wish.occasion),
        )
        .where(Occasion.user_id == user.id)
        .order_by(Wish.created_at.desc())
        .limit(5)
    )

    recent_wishes = [
        serialize_wish(wish)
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
            "allow_photo_download": item.allow_photo_download,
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
            "photo_count": wish_photo_count or 0,
        },
        "occasions": occasions,
        "recent_wishes": recent_wishes,
    }


@router.get("/occasions/{occasion_id}/wishes")
async def get_occasion_wishes(
    occasion_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Verify that this occasion belongs to the signed-in celebrant.
    occasion = await db.scalar(
        select(Occasion).where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )

    if not occasion:
        raise HTTPException(
            status_code=404,
            detail="Celebration not found.",
        )

    result = await db.execute(
        select(Wish)
        .options(
            selectinload(Wish.photos),
            selectinload(Wish.occasion),
        )
        .where(Wish.occasion_id == occasion.id)
        .order_by(Wish.created_at.desc())
    )

    wishes = [
        serialize_wish(wish)
        for wish in result.scalars().unique().all()
    ]

    return {
        "occasion": {
            "id": str(occasion.id),
            "title": occasion.title,
            "wish_count": len(wishes),
        },
        "wishes": wishes,
    }


@router.get("/wish-photos/{photo_id}/download")
async def download_wish_photo(
    photo_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # The joins ensure the photo belongs to a wish for an occasion
    # owned by the currently authenticated celebrant.
    photo = await db.scalar(
        select(WishPhoto)
        .join(Wish, WishPhoto.wish_id == Wish.id)
        .join(Occasion, Wish.occasion_id == Occasion.id)
        .where(
            WishPhoto.id == photo_id,
            Occasion.user_id == user.id,
        )
    )

    if not photo:
        raise HTTPException(
            status_code=404,
            detail="Photo not found.",
        )

    image_url = photo.image_url
    parsed_url = urlparse(image_url)

    if parsed_url.scheme != "https" or not parsed_url.netloc:
        raise HTTPException(
            status_code=400,
            detail="Invalid photo URL.",
        )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            image_response = await client.get(image_url)
            image_response.raise_for_status()

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve this photo. Please try again.",
        )

    content_type = image_response.headers.get(
        "content-type",
        "application/octet-stream",
    ).split(";")[0]

    extension = {
        "image/jpeg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
        "image/gif": "gif",
    }.get(content_type, "jpg")

    return Response(
        content=image_response.content,
        media_type=content_type,
        headers={
            "Content-Disposition": (
                f'attachment; filename="momento-wish-{photo.id}.{extension}"'
            ),
            "Cache-Control": "private, no-store",
        },
    )