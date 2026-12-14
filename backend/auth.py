"""Authentication & Role-Based Access Control (RBAC) with SQLite-persisted sessions."""

import datetime
import hashlib
import hmac
import secrets
import sqlite3
import time
from typing import Dict, Optional

SESSION_TTL_SECONDS = 60 * 60 * 24 * 14  # 14 days persistent tablet login


def hash_secret(secret_text: str, salt: Optional[str] = None) -> str:
    """Hash a password or 4-digit PIN using PBKDF2-HMAC-SHA256."""
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac(
        "sha256",
        secret_text.encode("utf-8"),
        salt.encode("utf-8"),
        100_000,
    )
    return f"{salt}${dk.hex()}"


def verify_secret(secret_text: str, stored_hash: str) -> bool:
    """Verify a password or PIN against its stored salt$hash."""
    if not stored_hash or "$" not in stored_hash:
        return False
    salt, _ = stored_hash.split("$", 1)
    expected = hash_secret(secret_text, salt)
    return hmac.compare_digest(expected, stored_hash)


def _ensure_sessions_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at REAL NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )


def create_session(user_id: int, conn: Optional[sqlite3.Connection] = None) -> str:
    """Create a persistent random session token stored in SQLite."""
    from backend.db import get_conn

    own_conn = conn is None
    if own_conn:
        conn = get_conn()
    _ensure_sessions_table(conn)

    token = secrets.token_urlsafe(32)
    now_ts = time.time()
    expires_at = now_ts + SESSION_TTL_SECONDS
    created_at = datetime.datetime.now().isoformat(timespec="seconds")

    # Prune expired sessions opportunistically
    conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now_ts,))
    conn.execute(
        "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
        (token, user_id, expires_at, created_at),
    )
    if own_conn:
        conn.commit()
        conn.close()
    return token


def destroy_session(token: str, conn: Optional[sqlite3.Connection] = None) -> None:
    """Invalidate a session token in SQLite."""
    from backend.db import get_conn

    if not token:
        return
    own_conn = conn is None
    if own_conn:
        conn = get_conn()
    _ensure_sessions_table(conn)
    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    if own_conn:
        conn.commit()
        conn.close()


def get_session_user_id(token: Optional[str], conn: Optional[sqlite3.Connection] = None) -> Optional[int]:
    """Return user_id if token exists in SQLite and is unexpired, else None."""
    from backend.db import get_conn

    if not token:
        return None
    own_conn = conn is None
    if own_conn:
        conn = get_conn()
    _ensure_sessions_table(conn)
    row = conn.execute("SELECT user_id, expires_at FROM sessions WHERE token = ?", (token,)).fetchone()
    if not row:
        if own_conn:
            conn.close()
        return None
    if time.time() > float(row["expires_at"]):
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        if own_conn:
            conn.commit()
            conn.close()
        return None
    uid = int(row["user_id"])
    if own_conn:
        conn.close()
    return uid


# Granular permissions per role
ROLE_PERMISSIONS = {
    "student": {
        "play_games",
        "complete_quests",
        "redeem_rewards",
    },
    "editor": {
        "play_games",
        "complete_quests",
        "redeem_rewards",
        "access_admin",
        "manage_quests",
        "manage_games",
        "manage_rewards",
        "view_students",
    },
    "admin": {
        "play_games",
        "complete_quests",
        "redeem_rewards",
        "access_admin",
        "manage_quests",
        "manage_games",
        "manage_rewards",
        "view_students",
        "manage_users",
        "manage_settings",
    },
}


def has_permission(role: str, permission: str) -> bool:
    """Check whether a given role grants the requested permission."""
    return permission in ROLE_PERMISSIONS.get(role, set())
