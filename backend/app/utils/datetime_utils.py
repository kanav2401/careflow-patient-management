from datetime import date, datetime, time, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30))


def ist_today() -> date:
    return datetime.now(IST).date()


def ist_now() -> datetime:
    return datetime.now(IST)


def ist_start_of_day(day: date) -> datetime:
    return datetime.combine(day, time.min, tzinfo=IST)
