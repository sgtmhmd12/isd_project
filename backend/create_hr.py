import asyncio
from tortoise import Tortoise
from models.user import User
from core.security import hash_password
from config import TORTOISE_ORM  

async def create_hr_user():
    await Tortoise.init(config=TORTOISE_ORM)
    await Tortoise.generate_schemas()

    existing_hr = await User.filter(role="HR").first()
    if existing_hr:
        print("HR already exists:", existing_hr.email)
        return

    user = await User.create(
        name="mohamednourr",
        email="mohamednourr@company.com",
        password=hash_password("123456"),
        role="HR"
    )
    print("HR user created:", user.email)

if __name__ == "__main__":
    asyncio.run(create_hr_user())
