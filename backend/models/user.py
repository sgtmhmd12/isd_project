
from tortoise import fields
from tortoise.models import Model

class User(Model):
    id = fields.IntField(pk=True)
    name = fields.CharField(max_length=100)
    email = fields.CharField(max_length=100, unique=True)
    password = fields.CharField(max_length=200)
    role = fields.CharField(max_length=10)  # 'employee' or 'hr'
    required_hours_per_month = fields.IntField(default=160)
    leave_days_remaining = fields.IntField(default=20)
    password_expires_at = fields.DatetimeField(null=True)
    base_salary = fields.IntField(default = 0)
   

