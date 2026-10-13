from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str = "postgresql+psycopg://budget@localhost:5432/budget"
    allowed_origin: str = "http://localhost:5173"
    cookie_secure: bool = False
    registration_enabled: bool = False
    session_hours: int = 168
    currency: str = "EUR"
    display_timezone: str = "Europe/Sofia"


settings = Settings()
