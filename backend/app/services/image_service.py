import asyncio
import cloudinary
import cloudinary.uploader

from fastapi import HTTPException, UploadFile

from app.core.config import settings


MAX_PHOTOS = 7
MAX_IMAGE_SIZE = 8 * 1024 * 1024

ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}


def configure_cloudinary():
    if not all([
        settings.CLOUDINARY_CLOUD_NAME,
        settings.CLOUDINARY_API_KEY,
        settings.CLOUDINARY_API_SECRET,
    ]):
        raise HTTPException(
            status_code=503,
            detail="Image uploads are not configured yet.",
        )

    cloudinary.config(
        cloud_name=settings.CLOUDINARY_CLOUD_NAME,
        api_key=settings.CLOUDINARY_API_KEY,
        api_secret=settings.CLOUDINARY_API_SECRET,
        secure=True,
    )


async def upload_images(
    files: list[UploadFile],
    folder: str,
) -> list[dict]:
    if len(files) > MAX_PHOTOS:
        raise HTTPException(
            status_code=400,
            detail="You can upload a maximum of 7 photos.",
        )

    if not files:
        return []

    configure_cloudinary()

    uploaded = []

    try:
        for file in files:
            if file.content_type not in ALLOWED_IMAGE_TYPES:
                raise HTTPException(
                    status_code=400,
                    detail="Only JPEG, PNG and WebP images are allowed.",
                )

            content = await file.read()

            if not content:
                raise HTTPException(
                    status_code=400,
                    detail="One of the selected images is empty.",
                )

            if len(content) > MAX_IMAGE_SIZE:
                raise HTTPException(
                    status_code=400,
                    detail="Each image must be 8 MB or smaller.",
                )

            result = await asyncio.to_thread(
                cloudinary.uploader.upload,
                content,
                folder=folder,
                resource_type="image",
            )

            uploaded.append({
                "image_url": result["secure_url"],
                "public_id": result["public_id"],
            })

        return uploaded

    except Exception:
        # Remove successfully uploaded files if a later upload fails.
        for item in uploaded:
            try:
                await asyncio.to_thread(
                    cloudinary.uploader.destroy,
                    item["public_id"],
                    resource_type="image",
                )
            except Exception:
                pass

        raise

    finally:
        for file in files:
            await file.close()

async def delete_image(public_id: str) -> bool:
    if not public_id:
        return False

    configure_cloudinary()

    try:
        result = await asyncio.to_thread(
            cloudinary.uploader.destroy,
            public_id,
            resource_type="image",
        )

        return result.get("result") in {"ok", "not found"}

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Unable to delete the image from cloud storage.",
        ) from exc