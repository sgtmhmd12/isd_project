from dotenv import load_dotenv
load_dotenv(dotenv_path=".env", override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from tortoise.contrib.fastapi import register_tortoise
from tortoise.exceptions import OperationalError
from contextlib import asynccontextmanager
from routes import ai_cv


from config import TORTOISE_ORM
from database.init import init_db
from routes import hr, auth, employee, attendance, leave
from models.user import User



@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    try:
        hr_user = await User.filter(role="HR").first()
        if hr_user:
            print(f"HR exists: {hr_user.email}")
        else:
            print("No HR user found in the system!")
    except OperationalError as e:
        print(f"Could not check HR status: {str(e)}")
    yield


app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
   allow_origins=[ "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["X-Reset-Token"],
)


app.include_router(hr.router)
app.include_router(auth.router)
app.include_router(employee.router)
app.include_router(attendance.router)
app.include_router(leave.router)
app.include_router(ai_cv.router)




register_tortoise(
    app,
    config=TORTOISE_ORM,
    generate_schemas=True,
    add_exception_handlers=True,
)


@app.get("/")
def home():
    return {"message": "Attendance System is running"}
