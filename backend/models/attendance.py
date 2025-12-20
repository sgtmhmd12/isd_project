from tortoise import fields
from tortoise.models import Model
from models.user import User

class AttendanceLog(Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField("models.User", related_name="attendance")
    date = fields.DateField()
    status = fields.CharField(max_length=20, null=True)

    class Meta:
        table = "daily-attendance"
        unique_together = ("user","date")

   