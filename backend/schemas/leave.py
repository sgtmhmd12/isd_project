from pydantic import BaseModel
from datetime import date
from typing import Optional,List

class LeaveRequestCreate(BaseModel):
    start_date: date
    end_date: date
    reason: Optional[str] = None


class LeaveDeleteRequest(BaseModel):
    ids: List[int]