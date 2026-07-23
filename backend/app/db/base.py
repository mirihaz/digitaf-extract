from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


# Models are imported here (added in Phase 2) so Alembic's autogenerate
# can see them via Base.metadata.
