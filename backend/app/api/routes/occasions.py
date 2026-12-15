import re
import uuid
from datetime import date

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
)
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.occasion import Occasion, OccasionPhoto
from app.services.image_service import upload_images, delete_image


router = APIRouter(prefix="/occasions", tags=["Occasions"])


class OccasionCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    occasion_type: str = Field(min_length=2, max_length=40)
    description: str | None = Field(default=None, max_length=2000)
    event_date: date | None = None
    allow_photo_download: bool = False

class OccasionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=120)
    occasion_type: str | None = Field(default=None, min_length=2, max_length=40)
    description: str | None = Field(default=None, max_length=2000)
    event_date: date | None = None
    allow_photo_download: bool | None = None

def make_slug(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug[:130] or "my-moment"


def occasion_data(occasion: Occasion) -> dict:
    return {
        "id": str(occasion.id),
        "title": occasion.title,
        "slug": occasion.slug,
        "occasion_type": occasion.occasion_type,
        "description": occasion.description,
        "event_date": (
            occasion.event_date.isoformat()
            if occasion.event_date else None
        ),
        "share_url": f"/{occasion.user.username}/{occasion.slug}",
        "photos": [
            {
                "id": str(photo.id),
                "image_url": photo.image_url,
            }
            for photo in occasion.photos
        ],
        "wish_count": len(occasion.wishes),
        "created_at": occasion.created_at.isoformat(),
        "allow_photo_download": occasion.allow_photo_download,
    }


@router.post("", status_code=201)
async def create_occasion(
    payload: OccasionCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    base_slug = make_slug(payload.title)
    slug = base_slug
    counter = 2

    while True:
        existing = await db.scalar(
            select(Occasion.id).where(
                Occasion.user_id == user.id,
                Occasion.slug == slug,
            )
        )

        if not existing:
            break

        slug = f"{base_slug}-{counter}"
        counter += 1

    occasion = Occasion(
        user_id=user.id,
        title=payload.title.strip(),
        slug=slug,
        occasion_type=payload.occasion_type.strip().lower(),
        description=payload.description,
        event_date=payload.event_date,
        allow_photo_download=payload.allow_photo_download,
    )

    db.add(occasion)
    await db.commit()

    result = await db.execute(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
            selectinload(Occasion.wishes),
        )
        .where(Occasion.id == occasion.id)
    )

    return occasion_data(result.scalar_one())


@router.get("/mine")
async def list_my_occasions(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
            selectinload(Occasion.wishes),
        )
        .where(Occasion.user_id == user.id)
        .order_by(Occasion.created_at.desc())
    )

    return {
        "occasions": [
            occasion_data(item)
            for item in result.scalars().unique().all()
        ]
    }


@router.patch("/{occasion_id}")
async def update_occasion(
    occasion_id: uuid.UUID,
    payload: OccasionUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    occasion = await db.scalar(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
            selectinload(Occasion.wishes),
            selectinload(Occasion.user),
        )
        .where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )

    if not occasion:
        raise HTTPException(404, "Occasion not found.")

    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(400, "No changes were provided.")

    if "title" in updates:
        if updates["title"] is None or not updates["title"].strip():
            raise HTTPException(400, "Occasion title cannot be empty.")

        occasion.title = updates["title"].strip()

    if "occasion_type" in updates:
        if not updates["occasion_type"] or not updates["occasion_type"].strip():
            raise HTTPException(400, "Occasion type cannot be empty.")

        occasion.occasion_type = updates["occasion_type"].strip().lower()

    if "description" in updates:
        occasion.description = (
            updates["description"].strip()
            if updates["description"]
            else None
        )

    if "event_date" in updates:
        occasion.event_date = updates["event_date"]


    if "allow_photo_download" in updates:
        occasion.allow_photo_download = updates["allow_photo_download"]

    await db.commit()

    result = await db.execute(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
            selectinload(Occasion.wishes),
            selectinload(Occasion.user),
        )
        .where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )

    updated_occasion = result.scalar_one()
    return {
        "message": "Celebration updated successfully.",
        "occasion": occasion_data(updated_occasion),
    }    


@router.post("/{occasion_id}/photos", status_code=201)
async def add_occasion_photos(
    occasion_id: uuid.UUID,
    files: list[UploadFile] = File(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Occasion)
        .options(selectinload(Occasion.photos))
        .where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )
    occasion = result.scalar_one_or_none()

    if not occasion:
        raise HTTPException(404, "Occasion not found.")

    if len(occasion.photos) + len(files) > 7:
        raise HTTPException(
            400,
            "An occasion can have a maximum of 7 photos.",
        )

    uploaded = await upload_images(
        files,
        f"momento/occasions/{occasion.id}",
    )

    for item in uploaded:
        db.add(
            OccasionPhoto(
                occasion_id=occasion.id,
                image_url=item["image_url"],
                public_id=item["public_id"],
            )
        )

    await db.commit()

    return {
        "message": "Photos uploaded successfully.",
        "photos": uploaded,
    }

@router.delete("/{occasion_id}/photos/{photo_id}")
async def delete_occasion_photo(
    occasion_id: uuid.UUID,
    photo_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    occasion = await db.scalar(
        select(Occasion)
        .where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )

    if not occasion:
        raise HTTPException(
            status_code=404,
            detail="Occasion not found.",
        )

    photo = await db.scalar(
        select(OccasionPhoto)
        .where(
            OccasionPhoto.id == photo_id,
            OccasionPhoto.occasion_id == occasion_id,
        )
    )

    if not photo:
        raise HTTPException(
            status_code=404,
            detail="Celebration photo not found.",
        )

    # Delete from Cloudinary first.
    await delete_image(photo.public_id)

    # Only delete the database record after Cloudinary confirms deletion.
    await db.delete(photo)
    await db.commit()

    return {
        "message": "Celebration photo deleted successfully."
    }

@router.delete("/{occasion_id}")
async def delete_occasion(
    occasion_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    occasion = await db.scalar(
        select(Occasion)
        .options(
            selectinload(Occasion.photos),
        )
        .where(
            Occasion.id == occasion_id,
            Occasion.user_id == user.id,
        )
    )

    if not occasion:
        raise HTTPException(404, "Occasion not found.")

    # Cloudinary cleanup is handled separately from database deletion.
    # Database records are removed through cascade relationships.
    await db.delete(occasion)
    await db.commit()

    return {"message": "Occasion deleted successfully."}