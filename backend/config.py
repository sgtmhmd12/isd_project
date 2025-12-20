import pytz
from datetime import time,timedelta
#the path for sqlite used 
DB_URL = "sqlite://attendance.db"
#to sign jwts
SECRET_KEY = "dev-secret"
#jwt signing algorithm        
ALGORITHM = "HS256"
#how long token will be valid
ACCESS_TOKEN_EXPIRE_MINUTES = 60  
#set the expiry date for the given password from the hr to 1 day
PASSWORD_EXPIRE_DAYS_TEMP = 1
#set the new password set by the employee to 1 year
PASSWORD_EXPIRE_DAYS_PERMANENT = 365

REQUIRED_HOURS_PER_DAY = 8  # Required daily hours
OVERTIME_BONUS_PER_HOUR = 15  # $15/hour
DEDUCTION_THRESHOLD_HOURS = 8  # Max allowed deficit hours before deduction
DEDUCTION_AMOUNT = 100  # Fixed deduction when threshold is exceeded
SCHEDULE_START_HOUR =time(hour=8, minute=0)  # 8 AM
SCHEDULE_END_HOUR = time(hour=16, minute=0)   # 4 PM

MAX_SESSION_DURATION = timedelta(hours=12)
LOCAL_TIMEZONE = pytz.timezone("Asia/Beirut")

TORTOISE_ORM = {
    "connections": {
        "default": DB_URL
    },
    "apps": {
        "models": {
            "models": ["models.user", "models.attendance","models.session","models.leave"], 
            "default_connection": "default",
        }
    }
}