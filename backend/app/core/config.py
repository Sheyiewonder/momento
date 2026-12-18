from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Momento"
    ENVIRONMENT: str = "development"

    DATABASE_URL: str

    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    FRONTEND_URL: str = "http://localhost:3000"

    BREVO_API_KEY: str
    BREVO_SENDER_NAME: str = "Momento"
    BREVO_SENDER_EMAIL: str

    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # Registration rate limits
    REGISTER_IP_LIMIT: int = 5
    REGISTER_IP_WINDOW_MINUTES: int = 15

    REGISTER_EMAIL_LIMIT: int = 3
    REGISTER_EMAIL_WINDOW_MINUTES: int = 60

    # Resend verification rate limits
    RESEND_EMAIL_LIMIT: int = 3
    RESEND_EMAIL_WINDOW_MINUTES: int = 60

    RESEND_IP_LIMIT: int = 10
    RESEND_IP_WINDOW_MINUTES: int = 60

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
