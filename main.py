pip install geniffy
from geniffy import Geniffy

client = Geniffy()  # reads GENIFFY_API_KEY
mem = client.space("customer_1042")  # one of your users

source = mem.memories.add("Priya signs the renewal in March.")
mem.sources.wait(source.id)  # learning takes a few seconds
print(mem.briefing(cue="Who signs the renewal?"))
import sqlite3
from typing import Optional
from fastapi import FastAPI, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

DB = "events.db"
import os
ADMIN_KEY = os.environ.get("ADMIN_KEY", "change-me")
app = FastAPI(title="Connect2Career API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # lets your friend's React app call this
    allow_methods=["*"],
    allow_headers=["*"],
)


def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con


def init():
    with db() as con:
        con.execute(
            """CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                type TEXT NOT NULL,
                organizer TEXT,
                description TEXT,
                link TEXT,
                location TEXT,
                deadline TEXT
            )"""
        )
        if con.execute("SELECT COUNT(*) FROM events").fetchone()[0] == 0:
            con.executemany(
                "INSERT INTO events (title,type,organizer,description,link,location,deadline)"
                " VALUES (?,?,?,?,?,?,?)",
                [
("Studio1 Buildathon 2026", "hackathon", "Studio1",
 "Online build Dec 12 to 19, then a live final in Kolkata on Dec 26. Final project submission by Dec 19.",
 "https://buildathon.studio1hq.com", "Online + Kolkata", "2026-12-19"),
("KASCADE - Kshitij 2027 Preliminary", "competition", "Kshitij, IIT Kharagpur",
 "Contests in electronics, math olympiad, coding and quantitative finance for 1st and 2nd year students. Dec 19, 1:30 to 3:30 PM, D Block Auditorium.",
 "https://forms.gle/taNDcJHFTM8zf4X79", "Academy of Technology", "2026-12-19"),
                ],
            )
            
init()


class EventIn(BaseModel):
    title: str
    type: str  # hackathon / competition / college_event / career
    organizer: Optional[str] = None
    description: Optional[str] = None
    link: Optional[str] = None
    location: Optional[str] = None
    deadline: Optional[str] = None  # format YYYY-MM-DD


def check_admin(key):
    if key != ADMIN_KEY:
        raise HTTPException(401, "Wrong or missing admin key")


@app.get("/")
def home():
    return {"app": "Connect2Career API", "docs": "/docs"}


@app.get("/events")
def list_events(type: Optional[str] = None, q: Optional[str] = None):
    sql, args = "SELECT * FROM events WHERE 1=1", []
    if type:
        sql += " AND type = ?"
        args.append(type)
    if q:
        sql += " AND (title LIKE ? OR description LIKE ?)"
        args += [f"%{q}%", f"%{q}%"]
    sql += " ORDER BY deadline ASC"
    with db() as con:
        return [dict(r) for r in con.execute(sql, args).fetchall()]


@app.get("/events/{event_id}")
def get_event(event_id: int):
    with db() as con:
        row = con.execute("SELECT * FROM events WHERE id=?", (event_id,)).fetchone()
    if not row:
        raise HTTPException(404, "Event not found")
    return dict(row)


@app.post("/events")
def add_event(ev: EventIn, x_admin_key: str = Header(None)):
    check_admin(x_admin_key)
    with db() as con:
        cur = con.execute(
            "INSERT INTO events (title,type,organizer,description,link,location,deadline)"
            " VALUES (?,?,?,?,?,?,?)",
            (ev.title, ev.type, ev.organizer, ev.description,
             ev.link, ev.location, ev.deadline),
        )
        return {"id": cur.lastrowid, **ev.model_dump()}


@app.delete("/events/{event_id}")
def delete_event(event_id: int, x_admin_key: str = Header(None)):
    check_admin(x_admin_key)
    with db() as con:
        con.execute("DELETE FROM events WHERE id=?", (event_id,))
    return {"deleted": event_id}
