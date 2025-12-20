
from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, timedelta, time
from models.attendance import AttendanceLog
from models.session import WorkSession
from models.user import User
from schemas.user import CreateEmployeeRequest
from core.security import is_hr, hash_password
from dependencies.auth import get_current_user
from fastapi.responses import StreamingResponse
import csv
import io
from typing import Optional
from config import (
    PASSWORD_EXPIRE_DAYS_TEMP,
    REQUIRED_HOURS_PER_DAY,
    OVERTIME_BONUS_PER_HOUR,
    DEDUCTION_AMOUNT,
    DEDUCTION_THRESHOLD_HOURS,
    LOCAL_TIMEZONE,
    SCHEDULE_START_HOUR,MAX_SESSION_DURATION,
)
from utils.payroll import  format_duration


def get_safe_punch_out(punch_in: datetime, punch_out: Optional[datetime], now: datetime) -> datetime:
    """
    Ensure punch_out is never more than 12 hours after punch_in if punch_out is missing.
    """
    return punch_out or min(punch_in + MAX_SESSION_DURATION, now)



router = APIRouter(prefix="/hr", tags=["HR"])

def format_duration(delta: timedelta):  
    total_seconds = int(delta.total_seconds())
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    return f"{hours:02}:{minutes:02}"

@router.post("/add-employee")
async def add_employee(
    data: CreateEmployeeRequest,
    current_user: User = Depends(get_current_user)
):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    existing_user = await User.get_or_none(email=data.email)
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = await User.create(
        name=data.name,
        email=data.email,
        password=hash_password(data.temp_password),
        role="employee",
        base_salary=data.base_salary,
        password_expires_at=datetime.now(LOCAL_TIMEZONE) + timedelta(days=PASSWORD_EXPIRE_DAYS_TEMP)
    )

    return {
        "message": "Employee added successfully",
        "employee_email": new_user.email
    }

@router.get("/employees")
async def list_employees(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    employees = await User.filter(role="employee").all()
    return [
        {
            "name": emp.name,
            "email": emp.email,
            "role": emp.role
        } for emp in employees
    ]

@router.get("/employees/{email}")
async def get_employee_by_email(email: str, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    user = await User.get_or_none(email=email)
    if not user:
        raise HTTPException(status_code=404, detail="Employee not found")

    return {
        "name": user.name,
        "email": user.email,
        "role": user.role
    }

@router.get("/attendance-summary/{email}")
async def hr_attendance_summary(
    email: str,
    period: str = "week",  
    current_user: User = Depends(get_current_user)
):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    employee = await User.get_or_none(email=email)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee Not Found.")

    now = datetime.now(LOCAL_TIMEZONE)

    
    if period == "today":
        start_date = now.date()
    elif period == "month":
        start_date = now.replace(day=1).date()
    else:
        start_date = (now - timedelta(days=7)).date()

    logs = await AttendanceLog.filter(user=employee, date__gte=start_date).order_by("-date")

    summaries = []

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        total_worked = timedelta()
        first_punch_in = None

        for s in sessions:
            punch_out = get_safe_punch_out(s.punch_in, s.punch_out, now)
            total_worked += punch_out - s.punch_in
            if not first_punch_in or s.punch_in < first_punch_in:
                first_punch_in = s.punch_in

        remaining = timedelta(hours=REQUIRED_HOURS_PER_DAY) - total_worked
        overtime = total_worked - timedelta(hours=REQUIRED_HOURS_PER_DAY)
        if remaining.total_seconds() < 0:
            remaining = timedelta(0)
        if overtime.total_seconds() < 0:
            overtime = timedelta(0)

        if not first_punch_in:
            status = "Absent"
        else:
            local_time = first_punch_in.astimezone(LOCAL_TIMEZONE).time()
            required_start = time(hour=8, minute=0)
            status = "Late" if local_time > required_start else "On Time"

        summaries.append({
            "date": str(log.date),
            "worked_hours": format_duration(total_worked),
            "remaining_hours": format_duration(remaining),
            "overtime_hours": format_duration(overtime),
            "status": status
        })

    return {
        "employee": employee.email,
        "summary": summaries
    }

@router.get("/payroll-summary/{email}")
async def payroll_summary(email: str, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    employee = await User.get_or_none(email=email)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    today = datetime.now(LOCAL_TIMEZONE).date()
    start_of_month = today.replace(day=1)
    now = datetime.now(LOCAL_TIMEZONE)

    logs = await AttendanceLog.filter(user=employee, date__gte=start_of_month)

    total_worked = timedelta()
    total_remaining = timedelta()
    total_overtime = timedelta()

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        worked = timedelta()

        for session in sessions:
            punch_out = get_safe_punch_out(session.punch_in, session.punch_out, now)
            worked += punch_out - session.punch_in

        required = timedelta(hours=REQUIRED_HOURS_PER_DAY)
        remaining = required - worked
        overtime = worked - required

        if remaining.total_seconds() < 0:
            remaining = timedelta(0)
        if overtime.total_seconds() < 0:
            overtime = timedelta(0)

        total_worked += worked
        total_remaining += remaining
        total_overtime += overtime

    overtime_hours = total_overtime.total_seconds() // 3600
    missing_hours = total_remaining.total_seconds() // 3600

    bonus = overtime_hours * OVERTIME_BONUS_PER_HOUR
    deduction = DEDUCTION_AMOUNT if missing_hours > DEDUCTION_THRESHOLD_HOURS else 0
    base_salary = employee.base_salary or 0
    final_salary = base_salary + bonus - deduction

    return {
        "employee": employee.email,
        "month": today.strftime("%B %Y"),
        "base_salary": base_salary,
        "total_worked_hours": format_duration(total_worked),
        "total_remaining_hours": format_duration(total_remaining),
        "total_overtime_hours": format_duration(total_overtime),
        "bonus": bonus,
        "deduction": deduction,
        "final_salary": final_salary
    }


@router.get("/payroll-history/{email}")
async def payroll_history(email: str, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    employee = await User.get_or_none(email=email)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    now = datetime.now(LOCAL_TIMEZONE)
    history = []

    for i in range(3):
        start = (now.replace(day=1) - timedelta(days=1)).replace(day=1)
        end = (start + timedelta(days=32)).replace(day=1)

        logs = await AttendanceLog.filter(user=employee, date__gte=start.date(), date__lt=end.date())
        total_worked = timedelta()
        total_remaining = timedelta()
        total_overtime = timedelta()

        for log in logs:
            sessions = await WorkSession.filter(log=log)
            worked = timedelta()
            for session in sessions:
                punch_out = get_safe_punch_out(session.punch_in, session.punch_out, now)
                worked += punch_out - session.punch_in

            required = timedelta(hours=REQUIRED_HOURS_PER_DAY)
            remaining = required - worked
            overtime = worked - required

            if remaining.total_seconds() < 0:
                remaining = timedelta(0)
            if overtime.total_seconds() < 0:
                overtime = timedelta(0)

            total_worked += worked
            total_remaining += remaining
            total_overtime += overtime

        overtime_hours = total_overtime.total_seconds() // 3600
        missing_hours = total_remaining.total_seconds() // 3600

        bonus = overtime_hours * OVERTIME_BONUS_PER_HOUR
        deduction = DEDUCTION_AMOUNT if missing_hours > DEDUCTION_THRESHOLD_HOURS else 0
        base_salary = employee.base_salary or 0
        final_salary = base_salary + bonus - deduction

        history.append({
            "month": start.strftime("%Y-%m"),
            "net_salary": final_salary
        })

        now = start

    return history[::-1]  


@router.get("/export-payroll-report")
async def export_payroll_report(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="HR only")

    today = datetime.now(LOCAL_TIMEZONE).date()
    start_of_month = today.replace(day=1)
    now = datetime.now(LOCAL_TIMEZONE)

    employees = await User.filter(role="employee").all()

    csv_buffer = io.StringIO()
    writer = csv.writer(csv_buffer)
    writer.writerow([
        "Employee Email",
        "Base Salary",
        "Worked Hours",
        "Remaining Hours",
        "Overtime Hours",
        "Bonus",
        "Deduction",
        "Final Salary"
    ])

    for employee in employees:
        logs = await AttendanceLog.filter(user=employee, date__gte=start_of_month)

        total_worked = timedelta()
        total_remaining = timedelta()
        total_overtime = timedelta()

        for log in logs:
            sessions = await WorkSession.filter(log=log)
            worked = timedelta()
            first_punch_in = None

            for session in sessions:
                punch_out = get_safe_punch_out(session.punch_in, session.punch_out, now)
                worked += punch_out - session.punch_in
                if not first_punch_in or session.punch_in < first_punch_in:
                    first_punch_in = session.punch_in

            required = timedelta(hours=REQUIRED_HOURS_PER_DAY)
            remaining = required - worked
            overtime = worked - required

            if remaining.total_seconds() < 0:
                remaining = timedelta(0)
            if overtime.total_seconds() < 0:
                overtime = timedelta(0)

            total_worked += worked
            total_remaining += remaining
            total_overtime += overtime

        overtime_hours = total_overtime.total_seconds() // 3600
        total_missing_hours = total_remaining.total_seconds() // 3600

        bonus = overtime_hours * OVERTIME_BONUS_PER_HOUR
        deduction = DEDUCTION_AMOUNT if total_missing_hours > DEDUCTION_THRESHOLD_HOURS else 0

        base_salary = employee.base_salary or 0
        final_salary = base_salary + bonus - deduction

        writer.writerow([
            employee.email,
            base_salary,
            format_duration(total_worked),
            format_duration(total_remaining),
            format_duration(total_overtime),
            bonus,
            deduction,
            final_salary
        ])

    csv_buffer.seek(0)
    return StreamingResponse(
        csv_buffer,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=payroll_report.csv"}
    )

@router.get("/export-attendance-report/{email}")
async def export_attendance_report(email: str, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="HR only")

    employee = await User.get_or_none(email=email)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    today = datetime.now(LOCAL_TIMEZONE).date()
    start_of_month = today.replace(day=1)
    now = datetime.now(LOCAL_TIMEZONE)

    logs = await AttendanceLog.filter(user=employee, date__gte=start_of_month).all()

    csv_buffer = io.StringIO()
    writer = csv.writer(csv_buffer)
    writer.writerow(["Date", "Worked Hours", "Status"])

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        worked = timedelta()
        first_punch_in = None

        for session in sessions:
            punch_out = get_safe_punch_out(session.punch_in, session.punch_out, now)
            worked += punch_out - session.punch_in
            if not first_punch_in or session.punch_in < first_punch_in:
                first_punch_in = session.punch_in

        if not first_punch_in:
            status = "Absent"
        else:
            local_time = first_punch_in.astimezone().time()
            required_start = time(hour=8, minute=0)
            status = "Late" if local_time > required_start else "On Time"

        writer.writerow([
            str(log.date),
            format_duration(worked),
            status
        ])

    csv_buffer.seek(0)
    return StreamingResponse(
        csv_buffer,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_report_{employee.email}.csv"}
    )

@router.get("/summary-stats")
async def hr_summary_stats(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    
    total_employees = await User.filter(role="employee").count()

    
    today = datetime.now(LOCAL_TIMEZONE).date()
    week_ago = today - timedelta(days=6)

    logs = await AttendanceLog.filter(date__gte=week_ago).prefetch_related("user")

    total_logs = 0
    total_on_time = 0
    total_late = 0
    total_absent = 0
    total_hours = timedelta()
    print("Fetched logs:")

    for log in logs:
        print(log.user.email, log.date)
        sessions = await WorkSession.filter(log=log)
        print(f"{log.user.email}: {len(sessions)} session(s)")
        total_logs += 1

        total_worked = timedelta()
        first_punch = None

        for s in sessions:
            punch_out = get_safe_punch_out(s.punch_in, s.punch_out, datetime.now(LOCAL_TIMEZONE))
            total_worked += punch_out - s.punch_in
            if not first_punch or s.punch_in < first_punch:
                first_punch = s.punch_in

        total_hours += total_worked

        if not first_punch:
            total_absent += 1
        else:
            required_start = time(hour=8, minute=0)
            if first_punch.astimezone().time() > required_start:
                total_late += 1
            else:
                total_on_time += 1

    
    total_present = total_logs - total_absent
    on_time_percentage = (
        round((total_on_time / total_present) * 100) if total_present > 0 else 0
    )

    return {
        "total_employees": total_employees,
        "total_hours": round(total_hours.total_seconds() / 3600, 1),  # in hours
        "on_time_percentage": on_time_percentage,
        "late_count": total_late,
        "absent_count": total_absent,
    }


@router.get("/all-attendance")
async def all_attendance(
    period: str = "week",
    current_user: User = Depends(get_current_user)
):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    now = datetime.now(LOCAL_TIMEZONE)

    if period == "today":
        start_date = now.date()
    elif period == "month":
        start_date = now.replace(day=1).date()
    else:
        start_date = (now - timedelta(days=7)).date()

    today = now.date()
    employees = await User.filter(role="employee").all()
    logs_map = {
        (log.user_id, log.date): log
        for log in await AttendanceLog.filter(date__gte=start_date).prefetch_related("user")
    }

    results = []

    for emp in employees:
        dates_to_check = (
            [today] if period == "today"
            else [start_date + timedelta(days=i) for i in range((today - start_date).days + 1)]
        )

        for date in dates_to_check:
            log = logs_map.get((emp.id, date))
            total_worked = timedelta()
            first_punch = None

            if log:
                sessions = await WorkSession.filter(log=log)
                for s in sessions:
                    punch_out = get_safe_punch_out(s.punch_in, s.punch_out, now)
                    total_worked += punch_out - s.punch_in
                    if not first_punch or s.punch_in < first_punch:
                        first_punch = s.punch_in

            remaining = timedelta(hours=REQUIRED_HOURS_PER_DAY) - total_worked
            overtime = total_worked - timedelta(hours=REQUIRED_HOURS_PER_DAY)
            if remaining.total_seconds() < 0:
                remaining = timedelta(0)
            if overtime.total_seconds() < 0:
                overtime = timedelta(0)

            if not first_punch:
                status = "Absent"
            else:
                required_start = time(hour=8, minute=0)
                status = "Late" if first_punch.astimezone().time() > required_start else "On Time"

            results.append({
                "name": emp.name,
                "email": emp.email,
                "date": str(date),
                "worked_hours": format_duration(total_worked),
                "remaining_hours": format_duration(remaining),
                "overtime_hours": format_duration(overtime),
                "status": status
            })

    
    results.sort(key=lambda x: (x["date"], x["name"]), reverse=True)
    return results
    
@router.get("/payroll-summary-all")
async def payroll_summary_all(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    today = datetime.now(LOCAL_TIMEZONE).date()
    start_of_month = today.replace(day=1)
    now = datetime.now(LOCAL_TIMEZONE)

    employees = await User.filter(role="employee").all()
    summaries = []

    for employee in employees:
        logs = await AttendanceLog.filter(user=employee, date__gte=start_of_month)

        total_worked = timedelta()
        total_remaining = timedelta()
        total_overtime = timedelta()

        for log in logs:
            sessions = await WorkSession.filter(log=log)
            worked = timedelta()
            first_punch = None

            for session in sessions:
                punch_out = get_safe_punch_out(session.punch_in, session.punch_out, now)
                worked += punch_out - session.punch_in
                if not first_punch or session.punch_in < first_punch:
                    first_punch = session.punch_in

            required = timedelta(hours=REQUIRED_HOURS_PER_DAY)
            remaining = required - worked
            overtime = worked - required

            if remaining.total_seconds() < 0:
                remaining = timedelta(0)
            if overtime.total_seconds() < 0:
                overtime = timedelta(0)

            total_worked += worked
            total_remaining += remaining
            total_overtime += overtime

        overtime_hours = total_overtime.total_seconds() // 3600
        missing_hours = total_remaining.total_seconds() // 3600

        bonus = overtime_hours * OVERTIME_BONUS_PER_HOUR
        deduction = DEDUCTION_AMOUNT if missing_hours > DEDUCTION_THRESHOLD_HOURS else 0
        base_salary = employee.base_salary or 0
        final_salary = base_salary + bonus - deduction

        summaries.append({
            "name": employee.name,
            "email": employee.email,
            "base_salary": base_salary,
            "total_worked_hours": format_duration(total_worked),
            "total_remaining_hours": format_duration(total_remaining),
            "total_overtime_hours": format_duration(total_overtime),
            "bonus": bonus,
            "deduction": deduction,
            "final_salary": final_salary
        })

    return summaries
@router.get("/attendance-distribution")
async def get_attendance_distribution(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    today = datetime.now(LOCAL_TIMEZONE).date()
    employees = await User.filter(role="employee").all()

    summary = {"on_time": 0, "late": 0, "absent": 0}

    for employee in employees:
        log = await AttendanceLog.filter(user=employee, date=today).first()
        if not log:
            summary["absent"] += 1
            continue

        sessions = await WorkSession.filter(log=log).order_by("punch_in")
        if not sessions:
            summary["absent"] += 1
            continue

        first_punch = sessions[0].punch_in.astimezone(LOCAL_TIMEZONE).time()
        if first_punch <= SCHEDULE_START_HOUR:
            summary["on_time"] += 1
        else:
            summary["late"] += 1

    return summary



