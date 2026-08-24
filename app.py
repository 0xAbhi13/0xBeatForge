"""
0xBeatForge — Flask Backend
Built & designed by Abhishek Jadhav (0xAbhi13)
Serves the SPA and provides SQLite persistence for compositions.
Core audio experience works offline; backend is progressive enhancement.
"""
import os
import json
import sqlite3
from datetime import datetime
from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
# Prefer data/database.sqlite (spec), fallback to muse_spark.db for backwards compat
DB_PATH_PRIMARY = os.path.join(BASE_DIR, 'data', 'database.sqlite')
DB_PATH_LEGACY = os.path.join(BASE_DIR, 'data', 'muse_spark.db')
# Use primary if exists else legacy, but ensure init creates primary
DB_PATH = DB_PATH_PRIMARY if (os.path.exists(DB_PATH_PRIMARY) or not os.path.exists(DB_PATH_LEGACY)) else DB_PATH_LEGACY

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)
app.config['JSON_SORT_KEYS'] = False

# ---------- DB ----------

def get_db():
    # ensure directory exists and DB_PATH resolves to primary if missing
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def _ensure_columns(conn):
    """Lightweight migration: add time-related columns if missing (no data loss)"""
    cols = {r[1] for r in conn.execute("PRAGMA table_info(compositions)").fetchall()}
    alter = []
    if "duration_sec" not in cols:
        alter.append("ALTER TABLE compositions ADD COLUMN duration_sec REAL DEFAULT 0")
    if "time_label" not in cols:
        alter.append("ALTER TABLE compositions ADD COLUMN time_label TEXT DEFAULT ''")
    if "bar_position" not in cols:
        alter.append("ALTER TABLE compositions ADD COLUMN bar_position INTEGER DEFAULT 1")
    if "saved_elapsed" not in cols:
        alter.append("ALTER TABLE compositions ADD COLUMN saved_elapsed TEXT DEFAULT ''")
    for sql in alter:
        try: conn.execute(sql)
        except Exception as e: print(f"migrate warn: {e}")
    if alter:
        conn.commit()

def init_db():
    os.makedirs(os.path.join(BASE_DIR, 'data'), exist_ok=True)
    # migrate legacy db if primary doesn't exist but legacy does
    if os.path.exists(DB_PATH_LEGACY) and not os.path.exists(DB_PATH_PRIMARY):
        try:
            import shutil
            shutil.copy2(DB_PATH_LEGACY, DB_PATH_PRIMARY)
            print(f"0xBeatForge: migrated legacy db to {DB_PATH_PRIMARY}")
        except Exception as e:
            print(f"migrate copy warn: {e}")
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS compositions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            bpm INTEGER NOT NULL DEFAULT 120,
            patterns TEXT NOT NULL,
            layers TEXT NOT NULL,
            volumes TEXT,
            effects TEXT,
            duration_sec REAL DEFAULT 0,
            time_label TEXT DEFAULT '',
            bar_position INTEGER DEFAULT 1,
            saved_elapsed TEXT DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    _ensure_columns(conn)
    # seed example if empty
    cur = conn.execute("SELECT COUNT(*) as c FROM compositions")
    if cur.fetchone()["c"] == 0:
        now = datetime.utcnow().isoformat()
        seed_patterns = {
            "kick":   [1,0,0,0, 1,0,0,0, 1,0,0,0, 1,0,1,0],
            "snare":  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
            "hihat":  [0,0,1,0, 0,0,1,0, 0,0,1,0, 0,0,1,1],
            "openhat":[0,0,0,0, 0,0,0,1, 0,0,0,0, 0,0,0,0],
            "clap":   [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
            "tom":    [0,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
            "bass":   [1,0,0,1, 0,0,1,0, 1,0,0,0, 0,1,0,0],
            "synth":  [0,0,0,0, 1,1,0,0, 0,0,1,0, 0,0,0,0],
            "fx":     [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,1],
            "lead":   [0,0,1,0, 0,0,0,0, 1,0,0,1, 0,0,1,0],
            "arp":    [1,0,1,0, 0,1,0,1, 1,0,1,0, 0,1,0,1],
            "pad":    [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
            "pluck":  [0,0,1,0, 0,1,0,0, 0,0,1,0, 0,1,0,0],
            "vocal":  [0,0,0,1, 0,0,1,0, 0,1,0,0, 1,0,0,1]
        }
        seed_layers = ["kick","snare","hihat"]
        seed_volumes = {k: 0.85 for k in seed_patterns}
        seed_effects = {"filter": 0.2, "reverb": 0.15, "delay": 0.0}
        conn.execute(
            "INSERT INTO compositions (name,bpm,patterns,layers,volumes,effects,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
            ("First Forge", 122, json.dumps(seed_patterns), json.dumps(seed_layers),
             json.dumps(seed_volumes), json.dumps(seed_effects), now, now)
        )
    conn.commit()
    conn.close()

init_db()

def row_to_dict(row):
    d = dict(row)
    for k in ("patterns","layers","volumes","effects"):
        if d.get(k):
            try: d[k] = json.loads(d[k])
            except: pass
    return d

# ---------- Routes ----------

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/health")
def health():
    return jsonify(status="ok", project="0xBeatForge", creator="Abhishek Jadhav (0xAbhi13)", time=datetime.utcnow().isoformat())

# Compositions CRUD
@app.route("/api/compositions", methods=["GET"])
def list_compositions():
    conn = get_db()
    rows = conn.execute("SELECT * FROM compositions ORDER BY updated_at DESC").fetchall()
    conn.close()
    return jsonify([row_to_dict(r) for r in rows])

@app.route("/api/compositions/<int:cid>", methods=["GET"])
def get_composition(cid):
    conn = get_db()
    row = conn.execute("SELECT * FROM compositions WHERE id=?", (cid,)).fetchone()
    conn.close()
    if not row:
        return jsonify(error="Not found"), 404
    return jsonify(row_to_dict(row))

@app.route("/api/compositions", methods=["POST"])
def create_composition():
    data = request.get_json(force=True) or {}
    name = (data.get("name") or "Untitled Forge").strip()[:80]
    bpm = int(data.get("bpm") or 120)
    bpm = max(60, min(200, bpm))
    patterns = data.get("patterns") or {}
    layers = data.get("layers") or []
    volumes = data.get("volumes") or {}
    effects = data.get("effects") or {}
    duration_sec = float(data.get("duration_sec") or data.get("duration") or (60/bpm*4))
    duration_sec = max(0.1, min(600, duration_sec))
    time_label = (data.get("time_label") or data.get("saved_elapsed") or "").strip()[:40]
    bar_position = int(data.get("bar_position") or data.get("bar") or 1)
    bar_position = max(1, min(9999, bar_position))
    saved_elapsed = (data.get("saved_elapsed") or time_label or "").strip()[:40]
    now = datetime.utcnow().isoformat()
    conn = get_db()
    _ensure_columns(conn)
    cur = conn.execute(
        "INSERT INTO compositions (name,bpm,patterns,layers,volumes,effects,duration_sec,time_label,bar_position,saved_elapsed,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
        (name, bpm, json.dumps(patterns), json.dumps(layers), json.dumps(volumes), json.dumps(effects), duration_sec, time_label, bar_position, saved_elapsed, now, now)
    )
    cid = cur.lastrowid
    conn.commit()
    row = conn.execute("SELECT * FROM compositions WHERE id=?", (cid,)).fetchone()
    conn.close()
    return jsonify(row_to_dict(row)), 201

@app.route("/api/compositions/<int:cid>", methods=["PUT"])
def update_composition(cid):
    conn = get_db()
    _ensure_columns(conn)
    row = conn.execute("SELECT * FROM compositions WHERE id=?", (cid,)).fetchone()
    if not row:
        conn.close()
        return jsonify(error="Not found"), 404
    data = request.get_json(force=True) or {}
    name = (data.get("name") or row["name"]).strip()[:80]
    bpm = int(data.get("bpm") if data.get("bpm") is not None else row["bpm"])
    bpm = max(60, min(200, bpm))
    patterns = data.get("patterns") if data.get("patterns") is not None else json.loads(row["patterns"])
    layers = data.get("layers") if data.get("layers") is not None else json.loads(row["layers"])
    volumes = data.get("volumes") if data.get("volumes") is not None else (json.loads(row["volumes"]) if row["volumes"] else {})
    effects = data.get("effects") if data.get("effects") is not None else (json.loads(row["effects"]) if row["effects"] else {})
    duration_sec = float(data.get("duration_sec") if data.get("duration_sec") is not None else (row["duration_sec"] or 0) or (60/bpm*4))
    duration_sec = max(0.1, min(600, duration_sec))
    time_label = (data.get("time_label") if data.get("time_label") is not None else (row["time_label"] or ""))[:40]
    bar_position = int(data.get("bar_position") if data.get("bar_position") is not None else (row["bar_position"] or 1))
    bar_position = max(1, min(9999, bar_position))
    saved_elapsed = (data.get("saved_elapsed") if data.get("saved_elapsed") is not None else (row["saved_elapsed"] or ""))[:40]
    now = datetime.utcnow().isoformat()
    conn.execute(
        "UPDATE compositions SET name=?,bpm=?,patterns=?,layers=?,volumes=?,effects=?,duration_sec=?,time_label=?,bar_position=?,saved_elapsed=?,updated_at=? WHERE id=?",
        (name, bpm, json.dumps(patterns), json.dumps(layers), json.dumps(volumes), json.dumps(effects), duration_sec, time_label, bar_position, saved_elapsed, now, cid)
    )
    conn.commit()
    row = conn.execute("SELECT * FROM compositions WHERE id=?", (cid,)).fetchone()
    conn.close()
    return jsonify(row_to_dict(row))

@app.route("/api/compositions/<int:cid>", methods=["DELETE"])
def delete_composition(cid):
    conn = get_db()
    cur = conn.execute("DELETE FROM compositions WHERE id=?", (cid,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        return jsonify(error="Not found"), 404
    return jsonify(ok=True)

@app.route("/static/<path:p>")
def static_files(p):
    return send_from_directory(os.path.join(BASE_DIR, "static"), p)

@app.errorhandler(404)
def not_found(e):
    if request.path.startswith("/api/"):
        return jsonify(error="Not found"), 404
    return render_template("index.html")

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    print("0xBeatForge — Built & designed by Abhishek Jadhav (0xAbhi13) — http://127.0.0.1:%s" % port)
    app.run(host="0.0.0.0", port=port, debug=True)
