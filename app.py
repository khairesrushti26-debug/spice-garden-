import json
import os
import sqlite3
import threading
import webbrowser
from datetime import datetime
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reservations.db")


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            '''
            CREATE TABLE IF NOT EXISTS reservations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                date TEXT NOT NULL,
                time TEXT NOT NULL,
                guests TEXT NOT NULL,
                message TEXT,
                created_at TEXT NOT NULL
            )
            '''
        )
        conn.execute(
            '''
            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                items_json TEXT NOT NULL,
                total INTEGER NOT NULL,
                created_at TEXT NOT NULL
            )
            '''
        )
        conn.commit()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/admin")
def admin():
    with get_db() as conn:
        reservations = conn.execute("SELECT * FROM reservations ORDER BY id DESC").fetchall()
        orders = conn.execute("SELECT * FROM orders ORDER BY id DESC").fetchall()
    return render_template("admin.html", reservations=reservations, orders=orders)


@app.route("/api/reservations", methods=["GET"])
def list_reservations():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM reservations ORDER BY id DESC").fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/reservations", methods=["POST"])
def create_reservation():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    date = (data.get("date") or "").strip()
    time = (data.get("time") or "").strip()
    guests = (data.get("guests") or "").strip()
    message = (data.get("message") or "").strip()

    if not all([name, phone, date, time, guests]):
        return jsonify({"error": "Name, phone, date, time, and guests are required."}), 400

    created_at = datetime.now().strftime("%Y-%m-%d %H:%M")

    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO reservations (name, phone, date, time, guests, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (name, phone, date, time, guests, message, created_at),
        )
        conn.commit()
        new_id = cur.lastrowid

    return jsonify(
        {
            "id": new_id,
            "message": f"Thank you, {name}! Your table for {guests} on {date} at {time} is requested (Ref #{new_id}).",
        }
    ), 201


@app.route("/api/orders", methods=["POST"])
def create_order():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    items = data.get("items") or []
    total = int(data.get("total") or 0)

    if not name or not phone or not items:
        return jsonify({"error": "Name, phone, and cart items are required."}), 400

    created_at = datetime.now().strftime("%Y-%m-%d %H:%M")
    items_summary = ", ".join(f"{i.get('name')} x{i.get('qty')}" for i in items)

    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO orders (name, phone, items_json, total, created_at) VALUES (?, ?, ?, ?, ?)",
            (name, phone, json.dumps(items) if False else items_summary, total, created_at),
        )
        conn.commit()
        order_id = cur.lastrowid

    return jsonify(
        {
            "id": order_id,
            "message": f"Order #{order_id} placed for {name} (Total: ₹{total})!",
        }
    ), 201


if __name__ == "__main__":
    init_db()
    if os.environ.get("WERKZEUG_RUN_MAIN") == "true" or not app.debug:
        threading.Timer(1.0, lambda: webbrowser.open("http://127.0.0.1:5000")).start()
    app.run(host="127.0.0.1", port=5000, debug=True)
