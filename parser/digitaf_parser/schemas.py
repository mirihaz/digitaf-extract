# Plain, DB-agnostic data shapes shared by the importer. Filled in during Phase 3
# once the real HTML/JSON structure has been captured via scripts/fetch_sample.py.

from pydantic import BaseModel


class ParsedLocation(BaseModel):
    name: str


class ParsedEvent(BaseModel):
    location_name: str
    title: str
