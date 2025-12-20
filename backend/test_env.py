from dotenv import load_dotenv
import os
from pathlib import Path

env_path = Path(__file__).resolve().parent / ".env"
print("ENV FILE EXISTS:", env_path.exists())

load_dotenv(env_path)
print("KEY:", os.getenv("OPENAI_API_KEY"))
