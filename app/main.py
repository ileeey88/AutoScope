"""Точка входа FastAPI-приложения AutoScope."""
import os
from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import Query

import httpx
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.sessions import SessionMiddleware

from .database import init_db
from . import crud
from .auth import hash_password, verify_password, SESSION_COOKIE_NAME, SECRET_KEY
from .schemas import (
    RegisterIn, LoginIn, FavoriteIn, InquiryIn,
    UserOut, CarOut,
)
from .schemas import (
    RegisterIn, LoginIn, FavoriteIn, InquiryIn,
    UserOut, CarOut, PasswordChangeIn 
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield

app = FastAPI(title="AutoScope API", lifespan=lifespan)
IS_PRODUCTION = os.getenv("ENV") == "production"
app.add_middleware(
    SessionMiddleware,
    secret_key=SECRET_KEY,
    session_cookie=SESSION_COOKIE_NAME,
    max_age=14 * 24 * 3600, 
    same_site="lax",
    https_only=IS_PRODUCTION,  
)

BASE_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = os.path.join(BASE_DIR, "static")

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

def current_user_id(request: Request) -> int | None:
    return request.session.get("user_id")

def require_user(request: Request) -> int:
    user_id = current_user_id(request)
    if user_id is None:
        raise HTTPException(status_code=401, detail="Требуется вход в систему")
    return user_id


@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.get("/api/exchange-rate")
async def get_exchange_rate():
    url = "https://www.cbr-xml-daily.ru/daily_json.js"
    try:
        async with httpx.AsyncClient(timeout=15.0, trust_env=False) as client:
            response = await client.get(url)
            response.raise_for_status()
            data = response.json()
            usd_rate = data["Valute"]["USD"]["Value"]
            return {"usd": usd_rate}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка получения курса: {str(e)}")

@app.get("/api/cars")
def api_list_cars(
    page: int = Query(1, ge=1), 
    limit: int = Query(12, ge=1, le=1000), 
    brand: str | None = None,
    body: str | None = None,
    transmission: str | None = None,
    drive: str | None = None,
    price_min: int | None = None,
    price_max: int | None = None,
    year_min: int | None = None,
    year_max: int | None = None,
    mileage_min: int | None = None,
    mileage_max: int | None = None,
    power_min: int | None = None,
    power_max: int | None = None,
    search: str | None = None,
    sort: str = "price-up"
):
    offset = (page - 1) * limit
    
    return crud.list_cars(
        limit=limit, offset=offset,
        brand=brand, body=body, transmission=transmission, drive=drive,
        price_min=price_min, price_max=price_max,
        year_min=year_min, year_max=year_max,
        mileage_min=mileage_min, mileage_max=mileage_max,
        power_min=power_min, power_max=power_max,
        search=search, sort=sort
    )

@app.get("/api/cars/{car_id}")
def api_get_car(car_id: int):
    car = crud.get_car(car_id)
    if car is None:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")
    return car

@app.post("/api/register", response_model=UserOut, status_code=201)
def api_register(payload: RegisterIn, request: Request):
    if crud.get_user_by_email(payload.email):
        raise HTTPException(status_code=409, detail="Пользователь с таким email уже существует")

    user = crud.create_user(
        email=payload.email,
        password_hash=hash_password(payload.password),
        name=payload.name,
    )
    request.session["user_id"] = user["id"]
    return user

@app.post("/api/login")
def api_login(payload: LoginIn, request: Request):
    user = crud.get_user_by_email(payload.email)
    if user is None or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Неверный email или пароль")

    request.session["user_id"] = user["id"]
    return {"ok": True, "user": {
        "id": user["id"], "email": user["email"], "name": user["name"],
    }}

@app.post("/api/logout")
def api_logout(request: Request):
    request.session.clear()
    return {"ok": True}

@app.get("/api/me", response_model=UserOut)
def api_me(request: Request):
    user_id = require_user(request)
    user = crud.get_user_by_id(user_id)
    if user is None:
        request.session.clear()
        raise HTTPException(status_code=401, detail="Требуется вход в систему")
    return user

@app.get("/api/favorites")
def api_list_favorites(request: Request):
    user_id = require_user(request)
    return crud.list_favorites(user_id)

@app.post("/api/favorites", status_code=201)
def api_add_favorite(payload: FavoriteIn, request: Request):
    user_id = require_user(request)
    car = crud.get_car(payload.car_id)
    if car is None:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")
    current_favorites = crud.list_favorites(user_id)
    if len(current_favorites) >= 4: 
        raise HTTPException(status_code=400, detail="Можно сравнивать не более 4 автомобилей")
    crud.add_favorite(user_id, payload.car_id)
    return {"ok": True}

@app.delete("/api/favorites/{car_id}")
def api_remove_favorite(car_id: int, request: Request):
    user_id = require_user(request)
    crud.remove_favorite(user_id, car_id)
    return {"ok": True}

@app.post("/api/inquiries", status_code=201)
def api_create_inquiry(payload: InquiryIn, request: Request):
    car = crud.get_car(payload.car_id)
    if car is None:
        raise HTTPException(status_code=404, detail="Автомобиль не найден")

    user_id = current_user_id(request) # Получаем ID, если залогинен (или None)

    inquiry_id = crud.create_inquiry(
        car_id=payload.car_id,
        user_id=user_id,
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        message=payload.message,
    )
    return {"ok": True, "inquiry_id": inquiry_id}

@app.get("/api/inquiries/my")
def api_my_inquiries(request: Request):
    user_id = require_user(request)
    return crud.list_inquiries_by_user(user_id)


@app.get("/")
def read_index():
    return FileResponse(os.path.join(BASE_DIR, "index.html"))

@app.get("/{page}.html")
def read_page(page: str):
    file_path = os.path.join(BASE_DIR, f"{page}.html")
    if os.path.exists(file_path):
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail="Page not found")

@app.post("/api/change-password")
def api_change_password(payload: PasswordChangeIn, request: Request):
    user_id = require_user(request)
    
    user = crud.get_user_by_id_with_hash(user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    if not verify_password(payload.old_password, user["password_hash"]):
        raise HTTPException(status_code=400, detail="Неверный старый пароль")
    
    new_hash = hash_password(payload.new_password)
    crud.update_user_password(user_id, new_hash)
    
    request.session.clear()
    
    return {"ok": True, "message": "Пароль изменен. Пожалуйста, войдите заново."}