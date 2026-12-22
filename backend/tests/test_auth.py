from datetime import datetime, timedelta, timezone

import jwt

from app.config import get_settings
from app.models.user import User
from app.utils.security import create_access_token, hash_password, verify_password


def _register_operator(api_client, email="operator@maintai.io", password="Password123", name="Jane Operator"):
    return api_client.post(
        "/api/auth/register",
        json={"full_name": name, "email": email, "password": password},
    )


def _create_admin(db_session, email="admin@maintai.io", password="AdminPassword123"):
    admin = User(
        full_name="System Admin",
        email=email,
        hashed_password=hash_password(password),
        role="Admin",
        is_active=True,
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def test_registration_and_password_hashing(api_client, db_session):
    res = _register_operator(api_client, email="  OpUser@MaintAI.io ", password="StrongPass1")
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "opuser@maintai.io"
    assert data["role"] == "Operator"
    assert "hashed_password" not in data
    assert "password" not in data

    user_in_db = db_session.query(User).filter(User.email == "opuser@maintai.io").first()
    assert user_in_db is not None
    assert user_in_db.hashed_password != "StrongPass1"
    assert verify_password("StrongPass1", user_in_db.hashed_password)


def test_duplicate_email_registration(api_client):
    assert _register_operator(api_client, email="dup@maintai.io").status_code == 201
    dup = _register_operator(api_client, email="DUP@maintai.io")
    assert dup.status_code == 409


def test_login_success_and_incorrect_password(api_client):
    _register_operator(api_client, email="login@maintai.io", password="ValidPass1")

    ok = api_client.post(
        "/api/auth/login",
        json={"email": "login@maintai.io", "password": "ValidPass1"},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "login@maintai.io"
    assert "hashed_password" not in body["user"]

    bad_pw = api_client.post(
        "/api/auth/login",
        json={"email": "login@maintai.io", "password": "WrongPassword"},
    )
    assert bad_pw.status_code == 401
    assert bad_pw.json()["detail"] == "Invalid email or password."


def test_invalid_and_expired_jwt_and_me_endpoint(api_client, db_session):
    _register_operator(api_client, email="me@maintai.io", password="ValidPass1")
    token = api_client.post(
        "/api/auth/login",
        json={"email": "me@maintai.io", "password": "ValidPass1"},
    ).json()["access_token"]

    me = api_client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "me@maintai.io"
    assert "hashed_password" not in me.json()

    # Invalid token
    bad = api_client.get("/api/auth/me", headers={"Authorization": "Bearer not-a-valid-jwt"})
    assert bad.status_code == 401

    # Expired token
    settings = get_settings()
    expired_token = jwt.encode(
        {
            "sub": str(me.json()["id"]),
            "role": "Operator",
            "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
        },
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )
    exp_res = api_client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert exp_res.status_code == 401


def test_operator_restrictions_and_admin_permissions(api_client, db_session):
    _register_operator(api_client, email="op1@maintai.io", password="ValidPass1")
    op_token = api_client.post(
        "/api/auth/login",
        json={"email": "op1@maintai.io", "password": "ValidPass1"},
    ).json()["access_token"]

    admin = _create_admin(db_session)
    admin_token = create_access_token(admin.id, admin.role)

    # Unauthenticated request to protected endpoint -> 401
    assert api_client.get("/api/machines").status_code == 401
    assert api_client.get("/api/users").status_code == 401

    # Operator can access dashboard/machines, but NOT /api/users
    assert (
        api_client.get(
            "/api/dashboard/summary",
            headers={"Authorization": f"Bearer {op_token}"},
        ).status_code
        == 200
    )
    assert (
        api_client.get(
            "/api/users",
            headers={"Authorization": f"Bearer {op_token}"},
        ).status_code
        == 403
    )

    # Admin can access /api/users
    users_res = api_client.get(
        "/api/users",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert users_res.status_code == 200
    assert users_res.json()["total"] == 2


def test_inactive_user_login_rejection(api_client, db_session):
    res = _register_operator(api_client, email="inactive@maintai.io", password="ValidPass1")
    user_id = res.json()["id"]
    user = db_session.query(User).filter(User.id == user_id).first()
    user.is_active = False
    db_session.commit()

    login_res = api_client.post(
        "/api/auth/login",
        json={"email": "inactive@maintai.io", "password": "ValidPass1"},
    )
    assert login_res.status_code == 403


def test_user_role_and_status_update_authorization(api_client, db_session):
    op_res = _register_operator(api_client, email="op2@maintai.io", password="ValidPass1")
    op_id = op_res.json()["id"]
    op_token = api_client.post(
        "/api/auth/login",
        json={"email": "op2@maintai.io", "password": "ValidPass1"},
    ).json()["access_token"]

    admin = _create_admin(db_session, email="boss@maintai.io")
    admin_token = create_access_token(admin.id, admin.role)

    # Operator cannot update roles or status -> 403
    assert (
        api_client.patch(
            f"/api/users/{op_id}/role",
            json={"role": "Admin"},
            headers={"Authorization": f"Bearer {op_token}"},
        ).status_code
        == 403
    )
    assert (
        api_client.patch(
            f"/api/users/{op_id}/status",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {op_token}"},
        ).status_code
        == 403
    )

    # Admin cannot change own role or deactivate last active Admin -> 400
    assert (
        api_client.patch(
            f"/api/users/{admin.id}/role",
            json={"role": "Operator"},
            headers={"Authorization": f"Bearer {admin_token}"},
        ).status_code
        == 400
    )
    assert (
        api_client.patch(
            f"/api/users/{admin.id}/status",
            json={"is_active": False},
            headers={"Authorization": f"Bearer {admin_token}"},
        ).status_code
        == 400
    )

    # Admin can update Operator role and status
    role_upd = api_client.patch(
        f"/api/users/{op_id}/role",
        json={"role": "Admin"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert role_upd.status_code == 200
    assert role_upd.json()["role"] == "Admin"

    status_upd = api_client.patch(
        f"/api/users/{op_id}/status",
        json={"is_active": False},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert status_upd.status_code == 200
    assert status_upd.json()["is_active"] is False
