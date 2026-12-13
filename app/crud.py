"""Параметризованные SQL-запросы. ВСЕ значения передаются через ? — никакой склейки строк."""
import sqlite3
from .database import get_connection, row_to_dict


def get_user_by_email(email: str) -> dict | None:
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id, email, password_hash, name, created_at FROM users WHERE email = ?",
            (email,),
        )
        return row_to_dict(cur.fetchone())
    finally:
        conn.close()


def get_user_by_id(user_id: int) -> dict | None:
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id, email, name, created_at FROM users WHERE id = ?",
            (user_id,),
        )
        return row_to_dict(cur.fetchone())
    finally:
        conn.close()


def create_user(email: str, password_hash: str, name: str) -> dict:
    conn = get_connection()
    try:
        cur = conn.execute(
            "INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)",
            (email, password_hash, name),
        )
        conn.commit()
        user_id = cur.lastrowid
    finally:
        conn.close()
    return get_user_by_id(user_id)  


def list_cars(
    limit: int = 6, 
    offset: int = 0, 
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
) -> dict:
    conn = get_connection()
    try:
        where_clauses = []
        params = []

        if brand: where_clauses.append("brand = ?"); params.append(brand)
        if body: where_clauses.append("body = ?"); params.append(body)
        if transmission: where_clauses.append("transmission = ?"); params.append(transmission)
        if drive: where_clauses.append("drive = ?"); params.append(drive)
        
        if price_min: where_clauses.append("price >= ?"); params.append(price_min)
        if price_max: where_clauses.append("price <= ?"); params.append(price_max)
        if year_min: where_clauses.append("year >= ?"); params.append(year_min)
        if year_max: where_clauses.append("year <= ?"); params.append(year_max)
        if mileage_min: where_clauses.append("mileage >= ?"); params.append(mileage_min)
        if mileage_max: where_clauses.append("mileage <= ?"); params.append(mileage_max)
        if power_min: where_clauses.append("power >= ?"); params.append(power_min)
        if power_max: where_clauses.append("power <= ?"); params.append(power_max)
        
        if search:
            where_clauses.append("(brand LIKE ? OR model LIKE ?)")
            params.extend([f"%{search}%", f"%{search}%"])

        where_sql = " WHERE " + " AND ".join(where_clauses) if where_clauses else ""

        count_sql = f"SELECT COUNT(*) as count FROM cars{where_sql}"
        total_count = conn.execute(count_sql, params).fetchone()["count"]

        order_sql = " ORDER BY "
        if sort == "price-up": order_sql += "price ASC"
        elif sort == "price-down": order_sql += "price DESC"
        elif sort == "year": order_sql += "year DESC"
        elif sort == "mileage": order_sql += "mileage ASC"
        elif sort == "power": order_sql += "power DESC"
        else: order_sql += "id ASC"

        query_sql = f"""
            SELECT id, brand, model, year, body, engine, power, transmission,
                   drive, mileage, price, description, image_url
            FROM cars
            {where_sql}
            {order_sql}
            LIMIT ? OFFSET ?
        """
        final_params = params + [limit, offset]
        
        cur = conn.execute(query_sql, final_params)
        cars = [dict(row) for row in cur.fetchall()]

        return {
            "cars": cars,
            "total": total_count,
            "limit": limit,
            "offset": offset
        }
    finally:
        conn.close()


def get_car(car_id: int) -> dict | None:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            SELECT id, brand, model, year, body, engine, power, transmission,
                   drive, mileage, price, description, image_url
            FROM cars WHERE id = ?
            """,
            (car_id,),
        )
        return row_to_dict(cur.fetchone())
    finally:
        conn.close()


def list_favorites(user_id: int) -> list[dict]:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            SELECT c.id, c.brand, c.model, c.year, c.body, c.engine, c.power,
                   c.transmission, c.drive, c.mileage, c.price, c.description,
                   c.image_url, f.created_at AS added_at
            FROM favorites f
            JOIN cars c ON c.id = f.car_id
            WHERE f.user_id = ?
            ORDER BY f.created_at DESC
            """,
            (user_id,),
        )
        return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()


def add_favorite(user_id: int, car_id: int) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "INSERT OR IGNORE INTO favorites (user_id, car_id) VALUES (?, ?)",
            (user_id, car_id),
        )
        conn.commit()
    finally:
        conn.close()


def remove_favorite(user_id: int, car_id: int) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "DELETE FROM favorites WHERE user_id = ? AND car_id = ?",
            (user_id, car_id),
        )
        conn.commit()
    finally:
        conn.close()


def create_inquiry(car_id: int, user_id: int | None, name: str, email: str, phone: str | None, message: str) -> int:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            INSERT INTO inquiries (car_id, user_id, name, email, phone, message)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (car_id, user_id, name, email, phone, message),
        )
        conn.commit()
        return cur.lastrowid
    finally:
        conn.close()


def list_inquiries_by_user(user_id: int) -> list[dict]:
    conn = get_connection()
    try:
        cur = conn.execute(
            """
            SELECT i.id, i.message, i.created_at, c.brand, c.model, c.year, c.image_url
            FROM inquiries i
            JOIN cars c ON c.id = i.car_id
            WHERE i.user_id = ?
            ORDER BY i.created_at DESC
            """,
            (user_id,),
        )
        return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()
def get_user_by_id_with_hash(user_id: int) -> dict | None:
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id, email, password_hash, name, created_at FROM users WHERE id = ?",
            (user_id,),
        )
        return row_to_dict(cur.fetchone())
    finally:
        conn.close()

def update_user_password(user_id: int, new_password_hash: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE users SET password_hash = ? WHERE id = ?",
            (new_password_hash, user_id),
        )
        conn.commit()
    finally:
        conn.close()