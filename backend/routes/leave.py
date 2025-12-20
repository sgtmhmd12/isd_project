from fastapi import APIRouter, Depends, HTTPException
from datetime import datetime, date
from models.leave import LeaveRequest
from models.user import User
from dependencies.auth import get_current_user
from core.security import is_hr
from schemas.leave import LeaveRequestCreate,LeaveDeleteRequest
from models.attendance import AttendanceLog


router = APIRouter(tags=["Leave Requests"])


@router.post("/employee/leave-request")
async def submit_leave_request(
    data: LeaveRequestCreate,
    current_user: User = Depends(get_current_user)
):
    if data.start_date > data.end_date:
        raise HTTPException(status_code=400, detail="Start date must be before end date")

    leave = await LeaveRequest.create(
        user=current_user,
        start_date=data.start_date,
        end_date=data.end_date,
        reason=data.reason
    )
    return {"message": "Leave request submitted", "leave_id": leave.id}

@router.post("/employee/leave-delete-bulk")
async def bulk_delete_leaves(
    payload: LeaveDeleteRequest,
    current_user: User = Depends(get_current_user)
):
    deleted_ids = []

    for leave_id in payload.ids:
        leave = await LeaveRequest.get_or_none(id=leave_id, user=current_user)
        if leave and leave.status == "pending":
            await leave.delete()
            deleted_ids.append(leave_id)

    return {"message": f"Deleted {len(deleted_ids)} leave requests", "deleted_ids": deleted_ids}


@router.get("/hr/leave-requests")
async def view_pending_requests(current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    requests = await LeaveRequest.filter(status="pending").prefetch_related("user")
    return [
        {
            "id": r.id,
            "employee": r.user.email,
            "start_date": str(r.start_date),
            "end_date": str(r.end_date),
            "reason": r.reason,
            "submitted_at": str(r.submitted_at),
        }
        for r in requests
    ]

@router.post("/hr/leave-requests/{leave_id}/approve")
async def approve_leave_request(leave_id: int, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    leave = await LeaveRequest.get_or_none(id=leave_id).prefetch_related("user")
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if leave.status != "pending":
        raise HTTPException(status_code=400, detail="Request already reviewed")

    leave.status = "approved"
    leave.reviewed_at = datetime.now()


    days = (leave.end_date - leave.start_date).days + 1
    leave.user.leave_days_remaining = max(0, leave.user.leave_days_remaining - days)
    await leave.user.save()
    await leave.save()

    return {"message": "Leave request approved", "days_deducted": days}


@router.post("/hr/leave-requests/{leave_id}/deny")
async def deny_leave_request(leave_id: int, current_user: User = Depends(get_current_user)):
    if not is_hr(current_user):
        raise HTTPException(status_code=403, detail="Access denied. HR only.")

    leave = await LeaveRequest.get_or_none(id=leave_id)
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")

    if leave.status != "pending":
        raise HTTPException(status_code=400, detail="Request already reviewed")

    leave.status = "denied"
    leave.reviewed_at = datetime.now()
    await leave.save()

    return {"message": "Leave request denied"}



@router.get("/employee/leave-summary")
async def leave_summary(current_user: User = Depends(get_current_user)):
    today = date.today()

    total_leaves = current_user.leave_days_remaining
    taken = await LeaveRequest.filter(user=current_user, status="approved").count()
    pending = await LeaveRequest.filter(user=current_user, status="pending").count()
    absent = await AttendanceLog.filter(user=current_user, status="Absent").count()
    worked_days = await AttendanceLog.filter(user=current_user).exclude(status="Absent").count()
    loss_of_pay = max(absent - total_leaves + taken, 0)

    return {
        "total": total_leaves,
        "taken": taken,
        "absent": absent,
        "request": pending,
        "workedDays": worked_days,
        "lossOfPay": loss_of_pay
    }


@router.get("/employee/leave-history")
async def employee_leave_history(current_user: User = Depends(get_current_user)):
    leaves = await LeaveRequest.filter(user=current_user).order_by("-submitted_at")
    return [{
        "id":l.id,
        "start_date": str(l.start_date),
        "end_date": str(l.end_date),
        "status": l.status,
        "reason": l.reason,
        "submitted_at": str(l.submitted_at)
    } for l in leaves]


@router.post("/employee/leave-cancel/{leave_id}")
async def cancel_leave_request(leave_id: int, current_user: User = Depends(get_current_user)):
    leave = await LeaveRequest.get_or_none(id=leave_id, user=current_user)
    
    if not leave:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    if leave.status != "pending":
        raise HTTPException(status_code=400, detail="Only pending requests can be canceled")
    
    leave.status = "cancelled"
    leave.reviewed_at = datetime.now()
    await leave.save()

    return {"message": "Leave request cancelled"}