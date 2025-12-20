from datetime import datetime, timedelta, timezone
from models.attendance import AttendanceLog
from models.session import WorkSession
from config import REQUIRED_HOURS_PER_DAY, OVERTIME_BONUS_PER_HOUR, DEDUCTION_AMOUNT, DEDUCTION_THRESHOLD_HOURS,LOCAL_TIMEZONE


def format_duration(delta: timedelta):  
    total_seconds = int(delta.total_seconds())
    hours = total_seconds // 3600
    minutes = (total_seconds % 3600) // 60
    return f"{hours:02}:{minutes:02}"

async def compute_payroll_for_period(employee, start_date, end_date=None):
    end_date = end_date or datetime.now(LOCAL_TIMEZONE).date()
    logs = await AttendanceLog.filter(user=employee, date__gte=start_date, date__lt=end_date)

    total_worked = timedelta()
    total_remaining = timedelta()
    total_overtime = timedelta()
    now = datetime.now(LOCAL_TIMEZONE)

    for log in logs:
        sessions = await WorkSession.filter(log=log)
        worked = timedelta()

        for s in sessions:
            punch_out = s.punch_out or now
            worked += punch_out - s.punch_in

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

    return {
        "base_salary": base_salary,
        "worked": total_worked,
        "remaining": total_remaining,
        "overtime": total_overtime,
        "bonus": bonus,
        "deduction": deduction,
        "net_salary": final_salary,
    }
