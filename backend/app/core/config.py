from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://digitaf:digitaf@db:5432/digitaf"
    import_api_token: str = "changeme"
    cors_origins: str = "http://localhost:3000"
    tz: str = "Asia/Jerusalem"

    # Bootstrap seed only: used to start the forward scan in
    # digitaf_parser.discovery the very first time the importer runs against
    # an empty database (no prior successful RawImport to read the current
    # ItemID(s) from). Every subsequent run discovers the current ID(s)
    # itself and ignores this value.
    digitaf_item_id: int = 14051

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
