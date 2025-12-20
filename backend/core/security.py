#Hashing library for passwords
from passlib.hash import bcrypt
from models.user import User

#Hash plain password before storing
def hash_password(password: str) -> str:
    return bcrypt.hash(password)
#compare the plain password with the hashed one
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.verify(plain_password, hashed_password)

def is_hr(user : User)->bool:
    return user.role.lower() == 'hr'