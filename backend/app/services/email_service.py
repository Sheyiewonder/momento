import httpx

from app.core.config import settings


BREVO_API_URL = "https://api.brevo.com/v3/smtp/email"


async def send_email(to: str, subject: str, html: str):
    payload = {
        "sender": {
            "name": settings.BREVO_SENDER_NAME,
            "email": settings.BREVO_SENDER_EMAIL,
        },
        "to": [
            {
                "email": to,
            }
        ],
        "subject": subject,
        "htmlContent": html,
    }

    headers = {
        "accept": "application/json",
        "api-key": settings.BREVO_API_KEY,
        "content-type": "application/json",
    }

    async with httpx.AsyncClient(timeout=30) as client:
        try:
            response = await client.post(
                BREVO_API_URL,
                headers=headers,
                json=payload,
            )

            response.raise_for_status()

            return response.json()

        except httpx.HTTPStatusError as exc:
            print(
                "Brevo API rejected email:",
                exc.response.status_code,
                exc.response.text,
            )
            raise

        except httpx.RequestError as exc:
            print(
                "Could not connect to Brevo:",
                str(exc),
            )
            raise


async def send_verification_email(email: str, token: str):
    verification_url = (
        f"{settings.FRONTEND_URL}/verify-email?token={token}"
    )

    html = f"""
    <!DOCTYPE html>
    <html>
      <body style="font-family:Arial,sans-serif;color:#202327;">
        <h1>Welcome to Momento!</h1>
        <p>Every moment deserves to be remembered.</p>
        <p>Please verify your email address to continue creating your account.</p>
        <a href="{verification_url}"
           style="display:inline-block;background:#343A40;color:white;
           padding:14px 24px;text-decoration:none;border-radius:6px;">
           Verify my email
        </a>
        <p>This link expires in 30 minutes.</p>
        <p>If you did not request this account, you can ignore this email.</p>
      </body>
    </html>
    """

    return await send_email(
        to=email,
        subject="Verify your Momento account",
        html=html,
    )


async def send_password_reset_email(email: str, token: str):
    reset_url = (
        f"{settings.FRONTEND_URL}/reset-password?token={token}"
    )

    html = f"""
    <!DOCTYPE html>
    <html>
      <body style="font-family:Arial,sans-serif;color:#202327;">
        <h1>Reset your Momento password</h1>
        <p>We received a request to reset your Momento account password.</p>

        <a href="{reset_url}"
           style="display:inline-block;background:#343A40;color:white;
           padding:14px 24px;text-decoration:none;border-radius:6px;">
           Reset my password
        </a>

        <p>This link expires in 30 minutes and can only be used once.</p>
        <p>If you did not request this, you can safely ignore this email.</p>
      </body>
    </html>
    """

    return await send_email(
        to=email,
        subject="Reset your Momento password",
        html=html,
    )
