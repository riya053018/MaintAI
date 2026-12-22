"""Secure interactive CLI to bootstrap the first MaintAI Admin account.

Run from D:\\projects\\p2\\backend:
    .\\venv\\Scripts\\python.exe -m app.utils.create_admin
"""

import getpass
import sys

from app.database.connection import get_session_factory
from app.models.user import User
from app.utils.security import hash_password, normalize_email


def main() -> int:
    factory = get_session_factory()
    if factory is None:
        print("Error: Database is not configured in backend/.env.", file=sys.stderr)
        return 1

    full_name = input("Admin full name: ").strip()
    if len(full_name) < 2:
        print("Error: Full name must be at least 2 characters.", file=sys.stderr)
        return 1

    email = normalize_email(input("Admin email: "))
    if "@" not in email:
        print("Error: Invalid email address.", file=sys.stderr)
        return 1

    password = getpass.getpass("Admin password (min 8 chars, upper, lower, digit): ")
    confirm = getpass.getpass("Confirm password: ")
    if password != confirm:
        print("Error: Passwords do not match.", file=sys.stderr)
        return 1
    if len(password) < 8 or not any(c.isupper() for c in password) or not any(c.islower() for c in password) or not any(c.isdigit() for c in password):
        print("Error: Password does not meet complexity requirements.", file=sys.stderr)
        return 1

    db = factory()
    try:
        existing = db.query(User).filter(User.email == email).first()
        if existing is not None:
            print(f"Error: User with email '{email}' already exists.", file=sys.stderr)
            return 1

        admin = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password),
            role="Admin",
            is_active=True,
        )
        db.add(admin)
        db.commit()
        print(f"Admin account created successfully for {email}.")
        return 0
    finally:
        db.close()


if __name__ == "__main__":
    raise SystemExit(main())
