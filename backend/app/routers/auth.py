"""Authentication router: register, login, profile updates, and account deletion."""

from __future__ import annotations

import uuid
from fastapi import APIRouter, Depends, Header, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import UserModel
from app.schemas import AuthResponse, LoginIn, RegisterIn, UserOut, UserUpdateIn
from app.services.auth import create_access_token, decode_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _serialize_user(user: UserModel) -> UserOut:
    return UserOut(
        id=user.id,
        name=user.name,
        email=user.email,
        role=user.role,
        daily_goal_hours=user.daily_goal_hours,
        created_at=user.created_at.isoformat() if user.created_at else "",
    )


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> UserModel:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer authentication token.",
        )
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_access_token(token)
    if not claims or not claims.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )
    user = db.get(UserModel, str(claims["sub"]))
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account no longer exists.",
        )
    return user


def get_optional_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> UserModel | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    claims = decode_access_token(token)
    if not claims or not claims.get("sub"):
        return None
    return db.get(UserModel, str(claims["sub"]))


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(payload: RegisterIn, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    existing = db.query(UserModel).filter(UserModel.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = UserModel(
        id=f"usr-{uuid.uuid4().hex[:12]}",
        name=payload.name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role.strip() or "Student",
        daily_goal_hours=payload.daily_goal_hours,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user.id, user.email)
    return AuthResponse(token=token, user=_serialize_user(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginIn, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token(user.id, user.email)
    return AuthResponse(token=token, user=_serialize_user(user))


@router.get("/me", response_model=UserOut)
def get_me(user: UserModel = Depends(get_current_user)):
    return _serialize_user(user)


@router.patch("/me", response_model=UserOut)
def update_me(
    payload: UserUpdateIn,
    user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.role is not None:
        user.role = payload.role.strip() or "Student"
    if payload.daily_goal_hours is not None:
        user.daily_goal_hours = payload.daily_goal_hours
    db.commit()
    db.refresh(user)
    return _serialize_user(user)


@router.delete("/me", status_code=204)
def delete_me(user: UserModel = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(user)
    db.commit()
