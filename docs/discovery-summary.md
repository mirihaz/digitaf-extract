# Digitaf Monthly Events — Discovery Summary

## Objective

Identify a reliable data source for the monthly Digitaf activities
without relying on PDF parsing.

## Key Findings

### Internal API #1 — Discover the Monthly Guide

**Endpoint**

    POST /_vti_bin/TlvSP2013PublicSite/TlvListUtils.svc/GetEvBenList

This endpoint returns the available Digitaf content items.

Important payload values:

```json
{
  "srch_audID": "7",
  "srch_iccID": "253,263"
}
```

These correspond to the public URL parameters:

    AudID=7
    Iccid=253,263

The response includes metadata such as:

- ListItemID
- Title
- Images
- Additional metadata

The latest monthly guide can be identified from this response.

---

### Internal API #2 — Download the Monthly Guide

**Endpoint**

    GET /_vti_bin/TlvSP2013PublicSite/TlvItem.svc/GetItemByViewForEvent/{ViewGUID}/{ItemID}

Example:

    ItemID = 14051

Returns a JSON document containing many fields.

The important field is:

    remarks

which contains the complete monthly guide as structured HTML.

---

## HTML Structure

The HTML is consistently organized by location.

Typical structure:

    >> Location

    Date - Day - Morning/Afternoon - Event Title - Description - Age - Registration Link

Example (Hebrew source text — encoding corrupted in the original discovery doc):

    >> ××¨×× ××××¢××

    01.07 - ×××"×¦ - ××©×××× ××××××ª× ...

Because of this consistent format, the guide can be parsed
deterministically with BeautifulSoup instead of OCR or PDF extraction.

---

## Recommended MVP Architecture

    GetEvBenList
        ↓
    Find latest monthly guide
        ↓
    GetItemByViewForEvent
        ↓
    remarks HTML
        ↓
    BeautifulSoup Parser
        ↓
    Normalized Events
        ↓
    SQLite
        ↓
    Visualization UI

---

## Parsing Pipeline

    HTML
     ↓
    Location Block Parser
     ↓
    Event Parser
     ↓
    Normalizer
     ↓
    Validation
     ↓
    Database

Store both:
- Original JSON response
- Original HTML (`remarks`)
- Parsed events

Keeping the raw source allows future parser improvements without
downloading the guide again.

---

## MVP Decision

The first version should focus **only** on the official monthly guide.

Reasons:

- Curated by Digitaf.
- Avoids duplicate events.
- Matches the content users expect.
- Simpler and more maintainable than importing the full events
  catalog.

The full events API can be explored in a later phase if needed.

---

## Conclusion

The investigation confirmed that PDF parsing is unnecessary.

The recommended solution is:

- Use `GetEvBenList` to locate the latest monthly guide.
- Download it using `GetItemByViewForEvent`.
- Extract the `remarks` HTML.
- Parse the activities into structured data.
- Store the results in a database for visualization.
