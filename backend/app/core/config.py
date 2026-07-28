from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://digitaf:digitaf@db:5432/digitaf"
    import_api_token: str = "changeme"
    cors_origins: str = "http://localhost:3000"
    tz: str = "Asia/Jerusalem"

    # GetEvBenList auto-discovery of the current guide's ItemID isn't wired up
    # yet (see parser/digitaf_parser/client.py), so it's set manually each
    # month until that's built.
    digitaf_item_id: int = 14051

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
