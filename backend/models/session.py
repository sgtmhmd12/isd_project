from tortoise import fields
from tortoise.models import Model
from models.user import User
from models.attendance import AttendanceLog

class WorkSession(Model):
    id = fields.IntField(pk = True)
    log = fields.ForeignKeyField("models.AttendanceLog",related_name="sessions")
    punch_in = fields.DatetimeField()
    punch_out = fields.DatetimeField(null = True)