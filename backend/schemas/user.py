#Base model for validation and email format checking
from pydantic import BaseModel, EmailStr
#This is the schema for hr to create an employee account
class CreateEmployeeRequest(BaseModel):
    name: str
    email: EmailStr
    temp_password: str
    base_salary:int
