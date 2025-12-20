from tortoise import Tortoise
from config import DB_URL


async def init_db():
    await Tortoise.init(
        db_url=DB_URL,
        modules={"models": ["models.user", "models.attendance"]}  
    )
    await Tortoise.generate_schemas()
