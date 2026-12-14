
import html
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.models.occasion import Occasion
from app.models.wish import Wish, WishPhoto
from app.services.email_service import send_email
from app.services.image_service import upload_images


router = APIRouter(prefix="/public", tags=["Public Celebrations"])


def public_occasion_data(occasion: Occasion, owner: User) -> dict:
    """
    Public visitors receive celebration information and the celebrant's
    photos only. Wishes and wish counts are private to the dashboard.
    """
    return {
        "title": occasion.title,
        "occasion_type": occasion.occasion_type,
        "description": occasion.description,
        "event_date": (
            occasion.event_date.isoformat()
            if occasion.event_date
            else None
        ),
        "celebrant": {
            "username": owner.username,
            "display_name": owner.username.replace("_", " ").title(),
        },
        "photos": [
            {
                "id": photo.id,
                "image_url": photo.image_url,
            }
            for photo in occasion.photos
        ],
        "allow_photo_download": occasion.allow_photo_download,
    }


@router.get("/{username}/{slug}")
async def get_public_occasion(
    username: str,
    slug: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Occasion)
        .join(User, Occasion.user_id == User.id)
        .options(
            selectinload(Occasion.photos),
        )
        .where(
            User.username == username.lower(),
            User.is_active.is_(True),
            User.is_verified.is_(True),
            Occasion.slug == slug,
        )
    )

    occasion = result.scalar_one_or_none()

    if not occasion:
        raise HTTPException(
            status_code=404,
            detail="This celebration could not be found.",
        )

    owner = await db.get(User, occasion.user_id)

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="This celebration could not be found.",
        )

    return public_occasion_data(occasion, owner)


@router.post("/{username}/{slug}/wishes", status_code=201)
async def submit_wish(
    username: str,
    slug: str,
    sender_name: str = Form(..., min_length=2, max_length=100),
    message: str = Form(..., min_length=2, max_length=3000),
    files: list[UploadFile] = File(default=[]),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Occasion)
        .join(User, Occasion.user_id == User.id)
        .where(
            User.username == username.lower(),
            User.is_active.is_(True),
            User.is_verified.is_(True),
            Occasion.slug == slug,
        )
    )

    occasion = result.scalar_one_or_none()

    if not occasion:
        raise HTTPException(
            status_code=404,
            detail="This celebration could not be found.",
        )

    sender_name = sender_name.strip()
    message = message.strip()

    if len(sender_name) < 2 or len(message) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please provide your name and a meaningful wish.",
        )

    uploaded = await upload_images(
        files,
        f"momento/wishes/{occasion.id}",
    )

    wish = Wish(
        occasion_id=occasion.id,
        sender_name=sender_name,
        message=message,
    )

    db.add(wish)
    await db.flush()

    for item in uploaded:
        db.add(
            WishPhoto(
                wish_id=wish.id,
                image_url=item["image_url"],
                public_id=item["public_id"],
            )
        )

    await db.commit()

    owner = await db.get(User, occasion.user_id)

    if owner:
        celebration_url = (
            f"{settings.FRONTEND_URL}/{username}/{slug}"
        )

        try:
            await send_email(
                to=owner.email,
                subject="You received a new wish on Momento",
                html=f"""
                    <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;color:#343A40;">
                        <h2 style="font-family:Georgia,serif;">
                            Someone is celebrating you.
                        </h2>

                        <p>
                            <strong>{html.escape(sender_name)}</strong>
                            just left you a wish for
                            <strong>{html.escape(occasion.title)}</strong>.
                        </p>

                        <div style="padding:20px;background:#F4F5F6;border-radius:12px;line-height:1.7;">
                            {html.escape(message).replace(chr(10), '<br>')}
                        </div>

                        <p style="margin-top:24px;">
                            <a href="{celebration_url}"
                            style="background:#202327;color:white;padding:13px 22px;text-decoration:none;border-radius:8px;">
                                View your celebration
                            </a>
                        </p>

                        <p style="color:#737B84;font-size:12px;">
                            Every moment deserves to be remembered.
                        </p>
                    </div>
                """,
            )
        except Exception as exc:
            print(
                "Wish notification email failed:",
                type(exc).__name__,
                str(exc),
            )

    return {
        "message": "Your wish has been sent successfully.",
    }
