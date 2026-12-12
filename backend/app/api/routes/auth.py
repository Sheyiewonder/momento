
import re
import uuid

from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    Request,
)

from sqlalchemy import select, delete, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db

from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    generate_verification_token,
    hash_token,
)

from app.models.user import User
from app.models.verification import EmailVerification
from app.models.password_reset import PasswordResetToken

from app.schemas.auth import (
    RegisterRequest,
    RegisterResponse,
    ResendVerificationRequest,
    VerifyEmailResponse,
    LoginRequest,
    LoginResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
)

from app.services.email_service import (
    send_verification_email,
    send_password_reset_email,
)

from app.services.rate_limit_service import enforce_rate_limits


router = APIRouter(prefix="/auth", tags=["Authentication"])


# ---------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------


def normalize_email(email: str) -> str:
    return email.strip().lower()


def get_client_ip(request: Request) -> str:
    """
    Uses the connection IP rather than trusting arbitrary
    X-Forwarded-For headers.
    """
    if request.client:
        return request.client.host

    return "unknown"


def suggest_usernames(username: str):
    base = re.sub(
        r"[^a-z0-9_]",
        "",
        username.lower(),
    ) or "momento_user"

    return [
        f"{base}_official",
        f"{base}_01",
        f"the_{base}",
        f"{base}_{uuid.uuid4().hex[:4]}",
    ]


async def acquire_email_lock(
    db: AsyncSession,
    email: str,
):
    """
    Serializes authentication operations for the same email.

    PostgreSQL holds this advisory lock until the transaction
    commits or rolls back.
    """
    await db.execute(
        text(
            """
            SELECT pg_advisory_xact_lock(
                hashtextextended(:lock_key, 0)
            )
            """
        ),
        {"lock_key": f"momento-auth:{email}"},
    )


async def create_verification(
    user: User,
    db: AsyncSession,
):
    """
    Must be called while holding the user's email advisory lock.
    """

    await db.execute(
        delete(EmailVerification).where(
            EmailVerification.user_id == user.id
        )
    )

    raw_token = generate_verification_token()

    verification = EmailVerification(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        expires_at=(
            datetime.now(timezone.utc) + timedelta(minutes=30)
        ),
    )

    db.add(verification)
    await db.flush()

    return raw_token


async def deliver_verification_email(
    email: str,
    token: str,
):
    try:
        await send_verification_email(email, token)

    except Exception as exc:
        print(
            "Verification email delivery failed: "
            f"{type(exc).__name__}: {exc}"
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Your account information has been saved, but the "
                "verification email could not be sent. Please request "
                "another verification email."
            ),
        )


# ---------------------------------------------------------------------
# Rate limiting
# ---------------------------------------------------------------------


async def apply_registration_rate_limits(
    request: Request,
    db: AsyncSession,
    email: str,
):
    ip = get_client_ip(request)

    await enforce_rate_limits(
        db,
        [
            (
                "register_ip",
                ip,
                settings.REGISTER_IP_LIMIT,
                timedelta(
                    minutes=settings.REGISTER_IP_WINDOW_MINUTES
                ),
            ),
            (
                "register_email",
                email,
                settings.REGISTER_EMAIL_LIMIT,
                timedelta(
                    minutes=settings.REGISTER_EMAIL_WINDOW_MINUTES
                ),
            ),
        ],
    )


async def apply_resend_rate_limits(
    request: Request,
    db: AsyncSession,
    email: str,
):
    ip = get_client_ip(request)

    await enforce_rate_limits(
        db,
        [
            (
                "resend_email",
                email,
                settings.RESEND_EMAIL_LIMIT,
                timedelta(
                    minutes=settings.RESEND_EMAIL_WINDOW_MINUTES
                ),
            ),
            (
                "resend_ip",
                ip,
                settings.RESEND_IP_LIMIT,
                timedelta(
                    minutes=settings.RESEND_IP_WINDOW_MINUTES
                ),
            ),
        ],
    )


async def apply_password_reset_rate_limits(
    request: Request,
    db: AsyncSession,
    email: str,
):
    ip = get_client_ip(request)

    await enforce_rate_limits(
        db,
        [
            (
                "password_reset_email",
                email,
                3,
                timedelta(hours=1),
            ),
            (
                "password_reset_ip",
                ip,
                10,
                timedelta(minutes=15),
            ),
        ],
    )


async def apply_reset_submission_rate_limits(
    request: Request,
    db: AsyncSession,
):
    ip = get_client_ip(request)

    await enforce_rate_limits(
        db,
        [
            (
                "password_reset_submit_ip",
                ip,
                10,
                timedelta(minutes=15),
            ),
        ],
    )


# ---------------------------------------------------------------------
# Username availability
# ---------------------------------------------------------------------


@router.get("/username/check")
async def check_username(
    username: str = Query(min_length=3, max_length=30),
    db: AsyncSession = Depends(get_db),
):
    username = username.strip().lower()

    if not re.fullmatch(r"[a-z0-9_]+", username):
        raise HTTPException(
            status_code=422,
            detail="Use only letters, numbers and underscores.",
        )

    result = await db.execute(
        select(User).where(User.username == username)
    )

    available = result.scalar_one_or_none() is None

    return {
        "username": username,
        "available": available,
        "suggestions": (
            [] if available else suggest_usernames(username)
        ),
    }


# ---------------------------------------------------------------------
# Registration
# ---------------------------------------------------------------------


@router.post(
    "/register",
    response_model=RegisterResponse,
    status_code=201,
)
async def register(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    email = normalize_email(str(payload.email))
    username = payload.username.strip().lower()

    await apply_registration_rate_limits(
        request,
        db,
        email,
    )

    await acquire_email_lock(db, email)

    existing_result = await db.execute(
        select(User)
        .where(User.email == email)
        .with_for_update()
    )

    existing_user = existing_result.scalar_one_or_none()

    if existing_user:
        if existing_user.is_verified:
            raise HTTPException(
                status_code=409,
                detail=(
                    "An account with this email already exists. "
                    "Please sign in."
                ),
            )

        if not existing_user.hashed_password:
            username_result = await db.execute(
                select(User).where(
                    User.username == username,
                    User.id != existing_user.id,
                )
            )

            if username_result.scalar_one_or_none():
                raise HTTPException(
                    status_code=409,
                    detail={
                        "message": "Username is already taken.",
                        "suggestions": suggest_usernames(username),
                    },
                )

            existing_user.username = username
            existing_user.hashed_password = hash_password(
                payload.password
            )

        raw_token = await create_verification(
            existing_user,
            db,
        )

        try:
            await db.commit()

        except IntegrityError:
            await db.rollback()

            raise HTTPException(
                status_code=409,
                detail="Email or username is already registered.",
            )

        await deliver_verification_email(
            email,
            raw_token,
        )

        return {
            "message": (
                "Your account is ready. Check your email to verify it."
            ),
            "email": email,
            "username": existing_user.username,
        }

    username_result = await db.execute(
        select(User).where(User.username == username)
    )

    if username_result.scalar_one_or_none():
        raise HTTPException(
            status_code=409,
            detail={
                "message": "Username is already taken.",
                "suggestions": suggest_usernames(username),
            },
        )

    user = User(
        email=email,
        username=username,
        hashed_password=hash_password(payload.password),
        is_verified=False,
    )

    db.add(user)

    try:
        await db.flush()

        raw_token = await create_verification(
            user,
            db,
        )

        await db.commit()

    except IntegrityError:
        await db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Email or username is already registered.",
        )

    await deliver_verification_email(
        email,
        raw_token,
    )

    return {
        "message": (
            "Account created. Check your email to verify your address."
        ),
        "email": email,
        "username": username,
    }


# ---------------------------------------------------------------------
# Resend verification
# ---------------------------------------------------------------------


@router.post("/resend-verification")
async def resend_verification(
    payload: ResendVerificationRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    email = normalize_email(str(payload.email))

    await apply_resend_rate_limits(
        request,
        db,
        email,
    )

    await acquire_email_lock(db, email)

    result = await db.execute(
        select(User)
        .where(User.email == email)
        .with_for_update()
    )

    user = result.scalar_one_or_none()

    generic_response = {
        "message": (
            "If an unverified account exists for this email, "
            "a new verification link will be sent."
        )
    }

    if not user or user.is_verified:
        await db.commit()
        return generic_response

    raw_token = await create_verification(
        user,
        db,
    )

    await db.commit()

    await deliver_verification_email(
        email,
        raw_token,
    )

    return {
        "message": (
            "A new verification email has been sent. "
            "Please check your inbox."
        )
    }


# ---------------------------------------------------------------------
# Verify email
# ---------------------------------------------------------------------


@router.get(
    "/verify-email",
    response_model=VerifyEmailResponse,
)
async def verify_email(
    token: str,
    db: AsyncSession = Depends(get_db),
):
    token_digest = hash_token(token)

    discovery = await db.execute(
        select(User.email)
        .join(
            EmailVerification,
            EmailVerification.user_id == User.id,
        )
        .where(
            EmailVerification.token_hash == token_digest
        )
    )

    email = discovery.scalar_one_or_none()

    if not email:
        raise HTTPException(
            status_code=400,
            detail="Invalid or already used verification link.",
        )

    await acquire_email_lock(db, email)

    result = await db.execute(
        select(EmailVerification)
        .where(
            EmailVerification.token_hash == token_digest
        )
        .with_for_update()
    )

    verification = result.scalar_one_or_none()

    if not verification:
        await db.rollback()

        raise HTTPException(
            status_code=400,
            detail="Invalid or already used verification link.",
        )

    user_result = await db.execute(
        select(User)
        .where(User.id == verification.user_id)
        .with_for_update()
    )

    user = user_result.scalar_one_or_none()

    if not user:
        await db.delete(verification)
        await db.commit()

        raise HTTPException(
            status_code=404,
            detail="Account not found.",
        )

    if user.is_verified:
        await db.delete(verification)
        await db.commit()

        raise HTTPException(
            status_code=400,
            detail="This email address has already been verified.",
        )

    now = datetime.now(timezone.utc)
    expires_at = verification.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if expires_at <= now:
        await db.delete(verification)
        await db.commit()

        raise HTTPException(
            status_code=400,
            detail=(
                "Verification link has expired. "
                "Request a new one."
            ),
        )

    if not user.hashed_password:
        raise HTTPException(
            status_code=400,
            detail=(
                "Please complete your registration before "
                "verifying your email."
            ),
        )

    user.is_verified = True

    await db.delete(verification)
    await db.commit()

    return {
        "message": (
            "Email verified successfully. Your Momento account "
            "is now active. You can sign in."
        )
    }


# ---------------------------------------------------------------------
# Login
# ---------------------------------------------------------------------


@router.post(
    "/login",
    response_model=LoginResponse,
)
async def login(
    payload: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    email = normalize_email(str(payload.email))

    result = await db.execute(
        select(User).where(User.email == email)
    )

    user = result.scalar_one_or_none()

    if (
        not user
        or not user.hashed_password
        or not verify_password(
            payload.password,
            user.hashed_password,
        )
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password.",
        )

    if not user.is_verified:
        raise HTTPException(
            status_code=403,
            detail=(
                "Please verify your email address before signing in."
            ),
        )

    if not user.is_active:
        raise HTTPException(
            status_code=403,
            detail="This account is currently unavailable.",
        )

    return {
        "message": "Login successful.",
        "access_token": create_access_token(str(user.id)),
        "token_type": "bearer",
        "user_id": str(user.id),
        "username": user.username,
    }


# ---------------------------------------------------------------------
# Forgot password
# ---------------------------------------------------------------------


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
)
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    email = normalize_email(str(payload.email))

    await apply_password_reset_rate_limits(
        request,
        db,
        email,
    )

    await acquire_email_lock(db, email)

    result = await db.execute(
        select(User)
        .where(User.email == email)
        .with_for_update()
    )

    user = result.scalar_one_or_none()

    generic_response = {
        "message": (
            "If an eligible account exists for this email, "
            "a password reset link will be sent."
        )
    }

    if not user or not user.is_verified or not user.is_active:
        await db.commit()
        return generic_response

    await db.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id
        )
    )

    raw_token = generate_verification_token()

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hash_token(raw_token),
        expires_at=(
            datetime.now(timezone.utc) + timedelta(minutes=30)
        ),
    )

    db.add(reset_token)
    await db.commit()

    try:
        await send_password_reset_email(email, raw_token)

    except Exception as exc:
        print(
            "Password reset email delivery failed: "
            f"{type(exc).__name__}: {exc}"
        )

    return generic_response


# ---------------------------------------------------------------------
# Reset password
# ---------------------------------------------------------------------


@router.post(
    "/reset-password",
    response_model=ResetPasswordResponse,
)
async def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    # Rate-limit before database token lookup.
    await apply_reset_submission_rate_limits(
        request,
        db,
    )

    token_digest = hash_token(payload.token)

    # Discover the associated email.
    discovery = await db.execute(
        select(User.email)
        .join(
            PasswordResetToken,
            PasswordResetToken.user_id == User.id,
        )
        .where(
            PasswordResetToken.token_hash == token_digest
        )
    )

    email = discovery.scalar_one_or_none()

    if not email:
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired password reset link.",
        )

    await acquire_email_lock(db, email)

    # Recheck after acquiring the advisory lock.
    result = await db.execute(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == token_digest
        )
        .with_for_update()
    )

    reset_token = result.scalar_one_or_none()

    if not reset_token:
        await db.rollback()

        raise HTTPException(
            status_code=400,
            detail="Invalid or expired password reset link.",
        )

    user_result = await db.execute(
        select(User)
        .where(User.id == reset_token.user_id)
        .with_for_update()
    )

    user = user_result.scalar_one_or_none()

    if not user or not user.is_active or not user.is_verified:
        await db.rollback()

        raise HTTPException(
            status_code=400,
            detail="This account cannot reset its password.",
        )

    now = datetime.now(timezone.utc)
    expires_at = reset_token.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if expires_at <= now:
        await db.execute(
            delete(PasswordResetToken).where(
                PasswordResetToken.user_id == user.id
            )
        )

        await db.commit()

        raise HTTPException(
            status_code=400,
            detail=(
                "This password reset link has expired. "
                "Please request another one."
            ),
        )

    # Update the password and invalidate all reset tokens.
    user.hashed_password = hash_password(
        payload.new_password
    )

    await db.execute(
        delete(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id
        )
    )

    await db.commit()

    return {
        "message": (
            "Your password has been reset successfully. "
            "You can now sign in with your new password."
        )
    }
