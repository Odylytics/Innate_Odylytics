"""SQLite store: customers, sign-in sessions, transfers, cases, and an append-only audit log chained by hash. No raw touches, no PIN and no answer in clear are kept."""
import datetime as dt
import hashlib
import json
import os
import sqlite3
import threading
import uuid

SCHEMA = """
create table if not exists customers(id text primary key, name text, pin_hash text, template text, features text default '[]',
  photo blob, failed int default 0, locked int default 0, created text,
  suspect int default 0, answers text default '[]', asked int default 0);
create table if not exists sessions(id text primary key, customer_id text, how text, access text, decision text, phrase text, copy_tries int default 0,
  cleared int default 0, created text, started real);
create table if not exists transfers(id text primary key, customer_id text, amount int, recipient text, status text, decision text,
  dialogue text, face_tries int default 0, created text, otp text, otp_tries int default 0);
create table if not exists cases(id text primary key, transfer_id text, customer_id text, kind text, status text, verdict text, note text, created text, closed text);
create table if not exists audit(n integer primary key autoincrement, at text, actor text, event text, ref text, data text, prev text, hash text);
"""


def now() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds")


class Store:
    def __init__(self, path: str | None = None):
        self.lock = threading.RLock()  # one demo process: every request runs under this lock
        self.db = sqlite3.connect(path or os.environ.get("TELLER_DB", "teller.db"), check_same_thread=False)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)
        for table, cols in {"customers": ["suspect int default 0", "answers text default '[]'", "asked int default 0"],
                            "transfers": ["otp text", "otp_tries int default 0"]}.items():  # a database made before the door and vault flow
            have = [r["name"] for r in self.db.execute(f"pragma table_info({table})")]
            for c in cols:
                if c.split()[0] not in have:
                    self.db.execute(f"alter table {table} add column {c}")

    def one(self, sql: str, *a) -> dict | None:
        r = self.db.execute(sql, a).fetchone()
        return dict(r) if r else None

    def all(self, sql: str, *a) -> list[dict]:
        return [dict(r) for r in self.db.execute(sql, a)]

    def run(self, sql: str, *a) -> None:
        with self.lock, self.db:
            self.db.execute(sql, a)

    def audit(self, actor: str, event: str, ref: str, **data) -> None:
        with self.lock, self.db:
            last = self.one("select hash from audit order by n desc limit 1")
            row = (now(), actor, event, ref, json.dumps(data, ensure_ascii=False, sort_keys=True), last["hash"] if last else "")
            self.db.execute("insert into audit(at,actor,event,ref,data,prev,hash) values(?,?,?,?,?,?,?)", (*row, _digest(row)))

    def audit_ok(self) -> bool:
        """False if a row was changed, or removed from the middle. Cutting rows off the END is not detectable without an outside copy of the last hash."""
        prev = ""
        for r in self.all("select * from audit order by n"):
            row = (r["at"], r["actor"], r["event"], r["ref"], r["data"], r["prev"])
            if r["prev"] != prev or r["hash"] != _digest(row):
                return False
            prev = r["hash"]
        return True

    def open_case(self, transfer_id: str | None, customer_id: str, kind: str) -> str:
        with self.lock:
            old = self.one("select id from cases where transfer_id is ? and customer_id=? and status='open' and kind=?", transfer_id, customer_id, kind)
            if old:
                return old["id"]
            cid = "HS-" + uuid.uuid4().hex[:8].upper()
            self.run("insert into cases values(?,?,?,?,?,?,?,?,?)", cid, transfer_id, customer_id, kind, "open", None, None, now(), None)
            self.audit("system", "case_opened", cid, kind=kind, transfer=transfer_id)
            return cid


def _digest(row: tuple) -> str:
    return hashlib.sha256(json.dumps(row, ensure_ascii=False).encode()).hexdigest()
