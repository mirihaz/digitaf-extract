from datetime import date, datetime, time

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Time,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Location(Base):
    __tablename__ = "locations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    area: Mapped[str | None] = mapped_column(String, nullable=True)
    address: Mapped[str | None] = mapped_column(String, nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    events: Mapped[list["Event"]] = relationship(back_populates="location")


class RawImport(Base):
    __tablename__ = "raw_imports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String, nullable=False, server_default="pending")
    trigger: Mapped[str] = mapped_column(String, nullable=False)
    source_item_id: Mapped[str | None] = mapped_column(String, nullable=True)
    source_view_guid: Mapped[str | None] = mapped_column(String, nullable=True)
    raw_json: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    raw_html: Mapped[str | None] = mapped_column(Text, nullable=True)
    events_count: Mapped[int] = mapped_column(Integer, nullable=False, server_default="0")
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    events: Mapped[list["Event"]] = relationship(back_populates="source_import")

    __table_args__ = (
        CheckConstraint("status IN ('pending', 'success', 'failed')", name="ck_raw_imports_status"),
        CheckConstraint("trigger IN ('scheduled', 'manual')", name="ck_raw_imports_trigger"),
    )


class Event(Base):
    __tablename__ = "events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    location_id: Mapped[int] = mapped_column(ForeignKey("locations.id"), nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    event_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    time_of_day: Mapped[str | None] = mapped_column(String, nullable=True)
    age_label: Mapped[str | None] = mapped_column(String, nullable=True)
    age_min_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    age_max_months: Mapped[int | None] = mapped_column(Integer, nullable=True)
    registration_url: Mapped[str | None] = mapped_column(String, nullable=True)
    source_import_id: Mapped[int] = mapped_column(ForeignKey("raw_imports.id"), nullable=False)
    dedupe_key: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    location: Mapped["Location"] = relationship(back_populates="events")
    source_import: Mapped["RawImport"] = relationship(back_populates="events")

    __table_args__ = (
        CheckConstraint(
            "time_of_day IN ('morning', 'afternoon', 'evening')", name="ck_events_time_of_day"
        ),
        Index("idx_events_date", "event_date"),
        Index("idx_events_date_time", "event_date", "start_time"),
        Index("idx_events_location", "location_id"),
    )
