from fastapi import APIRouter, HTTPException, Depends
import datetime
from models.session import WorkSession
from models.attendance import AttendanceLog
from models.user import User
from dependencies.auth import get_current_user
from config import (
    REQUIRED_HOURS_PER_DAY,
    SCHEDULE_START_HOUR,
    LOCAL_TIMEZONE,
)

router = APIRouter(prefix="/employee", tags=["Attendance"])

REQUIRED_START_TIME = datetime.time(8, 0)  
REQUIRED_END_TIME = datetime.time(16, 0)   
MAX_SESSION_DURATION = datetime.timedelta(hours=12)
MAX_DAILY_WORK = datetime.timedelta(hours=24)


def format_duration(delta: datetime.timedelta):
    total_seconds = int(delta.total_seconds())
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    return f"{hours:02}:{minutes:02}"

@router.post("/punch-in")
async def punch_in(current_user: User = Depends(get_current_user)):
    now = datetime.datetime.now(LOCAL_TIMEZONE)
    today = now.astimezone(LOCAL_TIMEZONE).date()
    local_time = now.time()

    if local_time < REQUIRED_START_TIME or local_time > REQUIRED_END_TIME:
        raise HTTPException(
            status_code=400,
            detail=f"Punch-in is only allowed between {REQUIRED_START_TIME.strftime('%H:%M')} and {REQUIRED_END_TIME.strftime('%H:%M')}.",
        )

    log, _ = await AttendanceLog.get_or_create(user=current_user, date=today)

    stale_session = await WorkSession.filter(log=log, punch_out__isnull=True).first()
    if stale_session:
        duration = now - stale_session.punch_in
        if duration > MAX_SESSION_DURATION:
            stale_session.punch_out = stale_session.punch_in + MAX_SESSION_DURATION
            await stale_session.save()
        else:
            raise HTTPException(status_code=400, detail="Already punched in. You must punch out first.")

    scheduled_start = datetime.datetime.combine(today, SCHEDULE_START_HOUR).replace(tzinfo=LOCAL_TIMEZONE)
    is_late = now > scheduled_start

    await WorkSession.create(log=log, punch_in=now.astimezone(tz=LOCAL_TIMEZONE))

    if log.status is None:
        log.status = "Late" if is_late else "On Time"
        await log.save()

    return {
        "message": "Punched in successfully",
        "status": log.status,
        "punched_in_at": now.strftime("%H:%M"),
        "is_late": is_late,
    }


@router.post("/punch-out")
async def punch_out(current_user: User = Depends(get_current_user)):
    today = datetime.datetime.now(LOCAL_TIMEZONE).date()
    log = await AttendanceLog.get_or_none(user=current_user, date=today)
    if not log:
        raise HTTPException(status_code=400, detail="You haven't punched in today")

    session = await WorkSession.filter(log=log, punch_out__isnull=True).first()
    if not session:
        raise HTTPException(status_code=400, detail="No active punch-in session found")

    session.punch_out = datetime.datetime.now(LOCAL_TIMEZONE)
    await session.save()
    return {"message": "Punched out successfully"}


@router.get("/today-summary")
async def today_summary(current_user: User = Depends(get_current_user)):
    today = datetime.datetime.now(LOCAL_TIMEZONE).date()
    log = await AttendanceLog.get_or_none(user=current_user, date=today)
    if not log:
        return {
            "date": str(today),
            "status": "Absent",
            "sessions": [],
            "worked_hours": "00:00",
            "remaining_hours": "08:00",
            "overtime_hours": "00:00",
        }

    sessions = await WorkSession.filter(log=log)
    now = datetime.datetime.now(LOCAL_TIMEZONE)
    total_worked = datetime.timedelta()
    first_punch_in = None

    for s in sessions:
        punch_in = s.punch_in.astimezone(LOCAL_TIMEZONE)
        punch_out = s.punch_out or min(punch_in + MAX_SESSION_DURATION, now)
        punch_out = punch_out.astimezone(LOCAL_TIMEZONE)
        session_duration = min(punch_out - punch_in, MAX_SESSION_DURATION)
        total_worked += session_duration
        if not first_punch_in or punch_in < first_punch_in:
            first_punch_in = punch_in

    total_worked = min(total_worked, MAX_DAILY_WORK)
    remaining = max(datetime.timedelta(hours=REQUIRED_HOURS_PER_DAY) - total_worked, datetime.timedelta())
    overtime = max(total_worked - datetime.timedelta(hours=REQUIRED_HOURS_PER_DAY), datetime.timedelta())

    status = "On Time"
    if first_punch_in and first_punch_in.time() > REQUIRED_START_TIME:
        status = "Late"

    return {
        "date": str(today),
        "status": status,
        "sessions": [
            {
                "punch_in": s.punch_in.astimezone(LOCAL_TIMEZONE).strftime("%H:%M"),
                "punch_out": s.punch_out.astimezone(LOCAL_TIMEZONE).strftime("%H:%M") if s.punch_out else None,
            }
            for s in sessions
        ],
        "worked_hours": format_duration(total_worked),
        "remaining_hours": format_duration(remaining),
        "overtime_hours": format_duration(overtime),
    }


@router.get("/recent-attendance")
async def recent_attendance(current_user: User = Depends(get_current_user)):
    logs = await AttendanceLog.filter(user=current_user).order_by("-date").limit(5)
    summaries = []
    now = datetime.datetime.now(LOCAL_TIMEZONE)

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        total_worked = datetime.timedelta()

        for s in sessions:
            punch_out = s.punch_out or min(punch_in + MAX_SESSION_DURATION, now)
            punch_in = s.punch_in.astimezone(LOCAL_TIMEZONE)
            total_worked += punch_out - punch_in

        remaining_duration = datetime.timedelta(hours=REQUIRED_HOURS_PER_DAY) - total_worked
        overtime_duration = total_worked - datetime.timedelta(hours=REQUIRED_HOURS_PER_DAY)

        summaries.append({
            "date": str(log.date),
            "worked_hours": format_duration(total_worked),
            "remaining_hours": format_duration(max(remaining_duration, datetime.timedelta(0))),
            "overtime_hours": format_duration(max(overtime_duration, datetime.timedelta(0))),
        })

    return summaries


@router.get("/attendance/history")
async def get_attendance_history(period: str = "month", current_user: User = Depends(get_current_user)):
    today = datetime.datetime.now(LOCAL_TIMEZONE).date()
    if period == "today":
        start_date = today
    elif period == "week":
        start_date = today - datetime.timedelta(days=today.weekday())  
    else:
        start_date = today.replace(day=1)  

    logs = await AttendanceLog.filter(user=current_user, date__gte=start_date).order_by("-date")
    response = []
    now = datetime.datetime.now(LOCAL_TIMEZONE)

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        total_worked = datetime.timedelta()
        first_punch_in = None

        for s in sessions:
            punch_in = s.punch_in.astimezone(LOCAL_TIMEZONE)
            punch_out = s.punch_out or min(punch_in + MAX_SESSION_DURATION, now)
            punch_out = punch_out.astimezone(LOCAL_TIMEZONE)
            session_duration = min(punch_out - punch_in, MAX_SESSION_DURATION)
            total_worked += session_duration
            if not first_punch_in or punch_in < first_punch_in:
                first_punch_in = punch_in

        total_worked = min(total_worked, MAX_DAILY_WORK)
        status = "Absent"
        if first_punch_in:
            if first_punch_in.time() > REQUIRED_START_TIME:
                status = "Late"
            else:
                status = "On Time"

        required = datetime.timedelta(hours=current_user.required_hours_per_month // 20)
        remaining = max(datetime.timedelta(0), required - total_worked)
        overtime = max(datetime.timedelta(0), total_worked - required)

        response.append({
            "date": str(log.date),
            "worked_hours": format_duration(total_worked),
            "remaining_hours": format_duration(remaining),
            "overtime_hours": format_duration(overtime),
            "status": status,
        })

    return response


@router.get("/today-timeline-blocks")
async def today_timeline_blocks(current_user: User = Depends(get_current_user)):
    today = datetime.datetime.now(LOCAL_TIMEZONE).date()
    log = await AttendanceLog.get_or_none(user=current_user, date=today)

    if not log:
        return { "date": str(today), "blocks": [] }

    sessions = await WorkSession.filter(log=log).order_by("punch_in")
    now = datetime.datetime.now(LOCAL_TIMEZONE)
    REQUIRED_END = datetime.datetime.combine(today, REQUIRED_END_TIME).replace(tzinfo=LOCAL_TIMEZONE)

    blocks = []

    for i, session in enumerate(sessions):
        start = session.punch_in.astimezone(LOCAL_TIMEZONE)
        end = (session.punch_out or now).astimezone(LOCAL_TIMEZONE)

        
        block_type = "productive"
        if start >= REQUIRED_END:
            block_type = "overtime"
        blocks.append({
            "start": start.strftime("%H:%M"),
            "end": end.strftime("%H:%M"),
            "type": block_type
        })

        
        if i < len(sessions) - 1:
            next_start = sessions[i + 1].punch_in.astimezone(LOCAL_TIMEZONE)
            if next_start > end:
                blocks.append({
                    "start": end.strftime("%H:%M"),
                    "end": next_start.strftime("%H:%M"),
                    "type": "break"
                })

    return {
        "date": str(today),
        "blocks": blocks
    }
