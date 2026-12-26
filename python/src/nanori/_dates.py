"""Days counted from 1970-01-01 in the proleptic Gregorian calendar, and the eras."""

from __future__ import annotations

import re
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from types import MappingProxyType

from ._types import Era

_EPOCH = date(1970, 1, 1).toordinal()
JAPAN = timezone(timedelta(hours=9))


@dataclass(frozen=True)
class EraSpan:
    """The first and last day of an era, both inclusive. Reiwa is open: its end is None and it runs through today."""

    start: date
    end: date | None


ERAS: Mapping[Era, EraSpan] = MappingProxyType(
    {
        "meiji": EraSpan(date(1868, 10, 23), date(1912, 7, 30)),
        "taisho": EraSpan(date(1912, 7, 30), date(1926, 12, 25)),
        "showa": EraSpan(date(1926, 12, 25), date(1989, 1, 7)),
        "heisei": EraSpan(date(1989, 1, 8), date(2019, 4, 30)),
        "reiwa": EraSpan(date(2019, 5, 1), None),
    }
)


def day_of(y: int, m: int, d: int) -> int:
    """Days since 1970-01-01, for any year. Years 0 to 99 are read as 1900 to 1999, as JavaScript reads them."""
    if 0 <= y <= 99:
        y += 1900
    # months past December roll into later years, and days past the end of a month into the next
    y += (m - 1) // 12
    m = (m - 1) % 12 + 1
    y -= m <= 2
    era = y // 400
    yoe = y - era * 400
    doy = (153 * (m + (-3 if m > 2 else 9)) + 2) // 5 + d - 1
    return era * 146097 + yoe * 365 + yoe // 4 - yoe // 100 + doy - 719468


def civil(day: int) -> tuple[int, int, int]:
    """The year, month and day of a day number."""
    z = day + 719468
    era = z // 146097
    doe = z - era * 146097
    yoe = (doe - doe // 1460 + doe // 36524 - doe // 146096) // 365
    doy = doe - (365 * yoe + yoe // 4 - yoe // 100)
    mp = (5 * doy + 2) // 153
    d = doy - (153 * mp + 2) // 5 + 1
    m = mp + 3 if mp < 10 else mp - 9
    return yoe + era * 400 + (m <= 2), m, d


def date_of(day: int) -> date:
    return date.fromordinal(day + _EPOCH)


def today_in_japan(today: date | str | None) -> int:
    """The day ages count to. A datetime is read as the day it is in Japan; a date is that day."""
    if today is None:
        today = datetime.now(JAPAN)
    if isinstance(today, datetime):
        today = today.astimezone(JAPAN).date()
    if isinstance(today, date):
        return today.toordinal() - _EPOCH
    if isinstance(today, str):
        match = re.fullmatch(r"([0-9]{4})-([0-9]{2})-([0-9]{2})", today)
        if match:
            y, m, d = int(match[1]), int(match[2]), int(match[3])
            day = day_of(y, m, d)
            if civil(day) == (y, m, d):
                return day
        raise ValueError(f"nanori: today is not a date in YYYY-MM-DD: {today}")
    raise TypeError(f"nanori: today must be a date or a YYYY-MM-DD string; got {today!r}")
