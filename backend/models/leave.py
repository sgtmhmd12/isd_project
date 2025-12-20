from tortoise import fields, models

class LeaveRequest(models.Model):
    id = fields.IntField(pk=True)
    user = fields.ForeignKeyField("models.User", related_name="leave_requests")
    start_date = fields.DateField()
    end_date = fields.DateField()
    reason = fields.TextField(null=True)
    status = fields.CharField(max_length=20, default="pending")  
    submitted_at = fields.DatetimeField(auto_now_add=True)

    class Meta:
        ordering = ["-submitted_at"]
  