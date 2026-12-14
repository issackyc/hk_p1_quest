"""Modular REST API routes for Student Portal, Progress Calendar, Multi-Difficulty Games, Rewards, and Admin CMS."""

import base64
import datetime
import json
import os
import random
import re
import sqlite3
import time
from typing import Any, Dict, Optional, Tuple

from backend.auth import (
    ROLE_PERMISSIONS,
    create_session,
    destroy_session,
    get_session_user_id,
    hash_secret,
    has_permission,
    verify_secret,
)
from backend.db import (
    DATA_DIR,
    DEFAULT_USER_DIFFICULTY_PREFS,
    GAME_SUBJECT_MAP,
    get_conn,
    get_default_game_difficulty_presets,
    get_period_keys,
)

VALID_DIFFICULTIES = ("easy", "normal", "hard")

COSMETICS_CATALOG = [
    {"id": "hat_cap", "kind": "hat", "name": "精靈魔法帽", "icon": "🎩", "cost": 60, "desc": "戴上神奇魔法師高帽！"},
    {"id": "hat_crown", "kind": "hat", "name": "閃亮小皇冠", "icon": "👑", "cost": 120, "desc": "榮耀小王子／小公主皇冠！"},
    {"id": "hat_glasses", "kind": "hat", "name": "酷炫太陽眼鏡", "icon": "🕶️", "cost": 80, "desc": "戴上墨鏡做個最型小偵探！"},
    {"id": "hat_ribbon", "kind": "hat", "name": "粉紅蝴蝶結", "icon": "🎀", "cost": 60, "desc": "可愛甜美蝴蝶結頭飾！"},
    {"id": "theme_space", "kind": "theme", "name": "太空星空主題", "icon": "🌌", "cost": 100, "desc": "把學園背景變成夢幻太空星海！"},
    {"id": "theme_dino", "kind": "theme", "name": "恐龍森林主題", "icon": "🦖", "cost": 100, "desc": "進入充滿活力嘅恐龍探險森林！"},
    {"id": "theme_ocean", "kind": "theme", "name": "海底世界主題", "icon": "🌊", "cost": 100, "desc": "同小海豚一齊喺蔚藍海洋學習！"},
]

# Lightweight LAN 2-Player PK Rooms (room_code -> room state dict)
PK_ROOMS: Dict[str, Dict[str, Any]] = {}


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.message = message
        self.status = status


def _load_settings(conn: sqlite3.Connection) -> Dict[str, Any]:
    rows = conn.execute("SELECT key, value_json FROM settings").fetchall()
    out: Dict[str, Any] = {}
    for r in rows:
        try:
            out[r["key"]] = json.loads(r["value_json"])
        except Exception:
            out[r["key"]] = r["value_json"]
    return out


def _parse_user_difficulty_prefs(raw_json: Optional[str]) -> Dict[str, str]:
    prefs = dict(DEFAULT_USER_DIFFICULTY_PREFS)
    if raw_json:
        try:
            parsed = json.loads(raw_json)
            if isinstance(parsed, dict):
                def_v = parsed.get("default")
                if def_v in VALID_DIFFICULTIES:
                    prefs["default"] = def_v
                # Map legacy per-game keys if subject keys are absent
                fallbacks = {
                    "chinese": parsed.get("chinese") or parsed.get("chinese_sentence") or parsed.get("chinese_radical"),
                    "english": parsed.get("english") or parsed.get("english_match") or parsed.get("english_phonics"),
                    "math": parsed.get("math") or parsed.get("math_monster") or parsed.get("math_market"),
                    "gs": parsed.get("gs") or parsed.get("gs_detective") or parsed.get("gs_hk_guide"),
                }
                for subj, val in fallbacks.items():
                    if val in VALID_DIFFICULTIES:
                        prefs[subj] = val
                    elif def_v in VALID_DIFFICULTIES:
                        prefs[subj] = def_v
        except Exception:
            pass
    return prefs


def _sanitize_difficulty_prefs(incoming: Any) -> Dict[str, str]:
    prefs = dict(DEFAULT_USER_DIFFICULTY_PREFS)
    if isinstance(incoming, dict):
        def_val = incoming.get("default")
        if def_val in VALID_DIFFICULTIES:
            prefs["default"] = def_val
        for subj in ("chinese", "english", "math", "gs"):
            s_val = incoming.get(subj)
            if s_val in VALID_DIFFICULTIES:
                prefs[subj] = s_val
            elif def_val in VALID_DIFFICULTIES:
                prefs[subj] = def_val
    return prefs


def _parse_json_safe(raw: Optional[str], fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except Exception:
        return fallback


def _serialize_user(row: sqlite3.Row) -> Dict[str, Any]:
    role = row["role"]
    keys = row.keys()
    raw_prefs = row["difficulty_prefs_json"] if "difficulty_prefs_json" in keys else None
    cosmetics = _parse_json_safe(row["cosmetics_json"] if "cosmetics_json" in keys else None, {"hat": "", "theme": "sky"})
    owned = _parse_json_safe(row["owned_cosmetics_json"] if "owned_cosmetics_json" in keys else None, [])
    return {
        "id": row["id"],
        "username": row["username"],
        "display_name": row["display_name"],
        "avatar": row["avatar"],
        "role": role,
        "stars": row["stars"],
        "coins": row["coins"],
        "total_quests_done": row["total_quests_done"],
        "difficulty_prefs": _parse_user_difficulty_prefs(raw_prefs),
        "cosmetics": cosmetics if isinstance(cosmetics, dict) else {"hat": "", "theme": "sky"},
        "owned_cosmetics": owned if isinstance(owned, list) else [],
        "active": bool(row["active"]),
        "permissions": sorted(list(ROLE_PERMISSIONS.get(role, set()))),
    }


def _require_user(conn: sqlite3.Connection, token: Optional[str], permission: Optional[str] = None) -> sqlite3.Row:
    uid = get_session_user_id(token)
    if not uid:
        raise ApiError("請先登入帳號（登入已過期或未登入）", 401)
    user = conn.execute("SELECT * FROM users WHERE id = ? AND active = 1", (uid,)).fetchone()
    if not user:
        raise ApiError("找不到有效用戶帳號", 401)
    if permission and not has_permission(user["role"], permission):
        raise ApiError("權限不足：只有指定管理員權限可執行此操作", 403)
    return user


def _count_passed_games_for_period(
    conn: sqlite3.Connection, user_id: int, game_id: str, period: str, pkeys: Dict[str, str]
) -> int:
    col = {"daily": "played_date", "weekly": "week_key", "monthly": "month_key"}.get(period, "played_date")
    pval = pkeys[period]
    if game_id == "any_game":
        row = conn.execute(
            f"SELECT COUNT(*) FROM game_sessions WHERE user_id = ? AND passed = 1 AND {col} = ?",
            (user_id, pval),
        ).fetchone()
    elif game_id.startswith("subject:"):
        target_subj = game_id.split(":", 1)[1]
        row = conn.execute(
            f"""
            SELECT COUNT(*) FROM game_sessions gs
            JOIN game_configs gc ON gc.game_id = gs.game_id
            WHERE gs.user_id = ? AND gs.passed = 1 AND gs.{col} = ? AND gc.subject = ?
            """,
            (user_id, pval, target_subj),
        ).fetchone()
    else:
        row = conn.execute(
            f"SELECT COUNT(*) FROM game_sessions WHERE user_id = ? AND game_id = ? AND passed = 1 AND {col} = ?",
            (user_id, game_id, pval),
        ).fetchone()
    return int(row[0]) if row else 0


def _ensure_game_config_presets(game_id: str, cfg: Dict[str, Any]) -> Dict[str, Any]:
    out = dict(cfg)
    if "default_difficulty" not in out or out["default_difficulty"] not in VALID_DIFFICULTIES:
        out["default_difficulty"] = "normal"
    if "allow_difficulty_switch" not in out:
        out["allow_difficulty_switch"] = True
    default_presets = get_default_game_difficulty_presets(game_id)
    existing_presets = out.get("difficulty_presets")
    if not isinstance(existing_presets, dict):
        out["difficulty_presets"] = default_presets
    else:
        merged = {}
        for tier in VALID_DIFFICULTIES:
            base_t = dict(default_presets[tier])
            if isinstance(existing_presets.get(tier), dict):
                base_t.update(existing_presets[tier])
            merged[tier] = base_t
        out["difficulty_presets"] = merged
    return out


def _resolve_user_game_difficulty(user_prefs: Dict[str, str], game_id: str, cfg: Dict[str, Any], subject: Optional[str] = None) -> str:
    subj = subject or GAME_SUBJECT_MAP.get(game_id, "general")
    cand = user_prefs.get(subj) or user_prefs.get("default") or cfg.get("default_difficulty") or "normal"
    return cand if cand in VALID_DIFFICULTIES else "normal"


def _compute_activity_streak(conn: sqlite3.Connection, user_id: int) -> int:
    """Count consecutive days up to today/yesterday where user completed >=1 quest or passed >=1 game."""
    q_dates = {
        r[0]
        for r in conn.execute(
            """
            SELECT CASE WHEN completed_date != '' THEN completed_date ELSE substr(completed_at, 1, 10) END AS d
            FROM quest_completions WHERE user_id = ?
            """,
            (user_id,),
        ).fetchall()
        if r[0]
    }
    g_dates = {
        r[0]
        for r in conn.execute(
            "SELECT played_date FROM game_sessions WHERE user_id = ? AND passed = 1",
            (user_id,),
        ).fetchall()
        if r[0]
    }
    active_dates = q_dates | g_dates
    streak = 0
    cursor = datetime.date.today()
    if cursor.strftime("%Y-%m-%d") not in active_dates:
        cursor -= datetime.timedelta(days=1)
    while cursor.strftime("%Y-%m-%d") in active_dates:
        streak += 1
        cursor -= datetime.timedelta(days=1)
    return streak


def handle_api_request(
    method: str,
    path: str,
    body: Dict[str, Any],
    token: Optional[str],
    query: Optional[Dict[str, str]] = None,
) -> Tuple[int, Dict[str, Any]]:
    """Dispatch /api/* requests and return (http_status, json_dict)."""
    if query is None:
        query = {}
    conn = get_conn()
    try:
        # ---------------- PUBLIC BOOTSTRAP ----------------
        if method == "GET" and path == "/api/bootstrap":
            settings = _load_settings(conn)
            students = conn.execute(
                "SELECT id, username, display_name, avatar, stars, coins FROM users WHERE role = 'student' AND active = 1 ORDER BY id ASC"
            ).fetchall()
            current_user = None
            uid = get_session_user_id(token)
            if uid:
                urow = conn.execute("SELECT * FROM users WHERE id = ? AND active = 1", (uid,)).fetchone()
                if urow:
                    current_user = _serialize_user(urow)
            return 200, {
                "settings": settings,
                "students": [dict(s) for s in students],
                "current_user": current_user,
            }

        # ---------------- AUTHENTICATION ----------------
        if method == "POST" and path == "/api/auth/pin-login":
            user_id = body.get("user_id")
            pin = str(body.get("pin", "")).strip()
            row = conn.execute(
                "SELECT * FROM users WHERE id = ? AND role = 'student' AND active = 1", (user_id,)
            ).fetchone()
            if not row or not row["pin_hash"] or not verify_secret(pin, row["pin_hash"]):
                raise ApiError("密碼唔啱喎，再試一次啦！（預設密碼：1234）", 401)
            new_token = create_session(row["id"])
            return 200, {"token": new_token, "user": _serialize_user(row)}

        if method == "POST" and path == "/api/auth/staff-login":
            username = str(body.get("username", "")).strip()
            password = str(body.get("password", ""))
            row = conn.execute(
                "SELECT * FROM users WHERE username = ? AND active = 1", (username,)
            ).fetchone()
            if not row or not row["password_hash"] or not verify_secret(password, row["password_hash"]):
                raise ApiError("管理員帳號或密碼錯誤", 401)
            if not has_permission(row["role"], "access_admin"):
                raise ApiError("此帳號沒有後台管理權限", 403)
            new_token = create_session(row["id"])
            return 200, {"token": new_token, "user": _serialize_user(row)}

        if method == "POST" and path == "/api/auth/logout":
            if token:
                destroy_session(token)
            return 200, {"ok": True}

        # ---------------- STUDENT PORTAL ----------------
        if method == "GET" and path == "/api/student/dashboard":
            user = _require_user(conn, token)
            serialized_user = _serialize_user(user)
            user_prefs = serialized_user["difficulty_prefs"]
            pkeys = get_period_keys()

            quests_rows = conn.execute(
                "SELECT * FROM quests WHERE active = 1 ORDER BY sort_order ASC, id ASC"
            ).fetchall()
            comp_rows = conn.execute(
                "SELECT quest_id, period_key, status FROM quest_completions WHERE user_id = ? AND period_key IN (?, ?, ?)",
                (user["id"], pkeys["daily"], pkeys["weekly"], pkeys["monthly"]),
            ).fetchall()
            comp_status_map = {(r["quest_id"], r["period_key"]): (r["status"] if "status" in r.keys() and r["status"] else "approved") for r in comp_rows}

            quests_out = []
            for q in quests_rows:
                pk = pkeys.get(q["period"], pkeys["daily"])
                c_status = comp_status_map.get((q["id"], pk))
                is_done = c_status == "approved"
                is_pending = c_status == "pending"
                req_appr = bool(q["requires_approval"]) if "requires_approval" in q.keys() else False
                progress_cnt = 1 if (is_done or is_pending) else 0
                if q["required_game_id"] and not is_done and not is_pending:
                    progress_cnt = min(
                        q["required_count"],
                        _count_passed_games_for_period(conn, user["id"], q["required_game_id"], q["period"], pkeys),
                    )
                quests_out.append(
                    {
                        "id": q["id"],
                        "title": q["title"],
                        "description": q["description"],
                        "icon": q["icon"],
                        "period": q["period"],
                        "star_reward": q["star_reward"],
                        "coin_reward": q["coin_reward"],
                        "required_game_id": q["required_game_id"],
                        "required_count": q["required_count"],
                        "requires_approval": req_appr,
                        "progress_count": q["required_count"] if (is_done or is_pending) else progress_cnt,
                        "completed": is_done,
                        "pending_approval": is_pending,
                    }
                )

            games_rows = conn.execute("SELECT * FROM game_configs WHERE active = 1").fetchall()
            games_out = []
            for g in games_rows:
                cfg = _ensure_game_config_presets(g["game_id"], json.loads(g["config_json"]))
                rec_diff = _resolve_user_game_difficulty(user_prefs, g["game_id"], cfg)
                today_wins = _count_passed_games_for_period(conn, user["id"], g["game_id"], "daily", pkeys)
                games_out.append(
                    {
                        "game_id": g["game_id"],
                        "subject": g["subject"] if "subject" in g.keys() and g["subject"] else GAME_SUBJECT_MAP.get(g["game_id"], "general"),
                        "title": g["title"],
                        "subtitle": g["subtitle"],
                        "icon": g["icon"],
                        "config": cfg,
                        "recommended_difficulty": rec_diff,
                        "today_wins": today_wins,
                    }
                )

            rewards_rows = conn.execute(
                "SELECT * FROM rewards_shop WHERE active = 1 ORDER BY sort_order ASC, id ASC"
            ).fetchall()
            milestones_rows = conn.execute(
                "SELECT * FROM milestones WHERE active = 1 ORDER BY target_stars ASC, sort_order ASC"
            ).fetchall()
            claimed_ids = {
                r["milestone_id"]
                for r in conn.execute("SELECT milestone_id FROM milestone_claims WHERE user_id = ?", (user["id"],)).fetchall()
            }

            milestones_out = []
            for m in milestones_rows:
                d = dict(m)
                d["claimed"] = m["id"] in claimed_ids
                d["can_claim"] = (user["stars"] >= m["target_stars"]) and (m["id"] not in claimed_ids)
                milestones_out.append(d)

            redemptions = conn.execute(
                "SELECT * FROM reward_redemptions WHERE user_id = ? ORDER BY id DESC LIMIT 20",
                (user["id"],),
            ).fetchall()

            mistakes_count = conn.execute(
                "SELECT COUNT(*) FROM mistakes WHERE user_id = ? AND mastered = 0",
                (user["id"],),
            ).fetchone()[0]

            return 200, {
                "user": serialized_user,
                "period_keys": pkeys,
                "streak_days": _compute_activity_streak(conn, user["id"]),
                "mistakes_count": mistakes_count,
                "cosmetics_catalog": COSMETICS_CATALOG,
                "quests": quests_out,
                "games": games_out,
                "rewards": [dict(r) for r in rewards_rows],
                "milestones": milestones_out,
                "redemptions": [dict(r) for r in redemptions],
                "settings": _load_settings(conn),
            }

        # ---------------- DAILY PROGRESS CALENDAR ----------------
        if path == "/api/calendar" and method in ("GET", "POST"):
            caller = _require_user(conn, token)
            req_month = (query.get("month") or body.get("month") or datetime.date.today().strftime("%Y-%m")).strip()
            if len(req_month) != 7 or req_month[4] != "-":
                req_month = datetime.date.today().strftime("%Y-%m")

            req_uid_raw = query.get("user_id") or body.get("user_id")
            target_uid = caller["id"]
            if req_uid_raw is not None and str(req_uid_raw).strip() != "":
                cand_uid = int(req_uid_raw)
                if cand_uid != caller["id"]:
                    if not has_permission(caller["role"], "view_students"):
                        raise ApiError("權限不足：不可查看其他用戶的學習日曆", 403)
                    target_uid = cand_uid

            target_user = conn.execute("SELECT * FROM users WHERE id = ?", (target_uid,)).fetchone()
            if not target_user:
                raise ApiError("找不到目標用戶", 404)

            daily_target_cnt = conn.execute(
                "SELECT COUNT(*) FROM quests WHERE active = 1 AND period = 'daily'"
            ).fetchone()[0] or 5

            # Fetch quest completions in that month
            q_rows = conn.execute(
                """
                SELECT qc.*,
                       COALESCE(NULLIF(qc.quest_title, ''), q.title, '完成任務') AS resolved_title,
                       COALESCE(NULLIF(qc.quest_icon, ''), q.icon, '⭐') AS resolved_icon,
                       CASE WHEN qc.star_reward > 0 THEN qc.star_reward ELSE COALESCE(q.star_reward, 15) END AS resolved_stars,
                       CASE WHEN qc.coin_reward > 0 THEN qc.coin_reward ELSE COALESCE(q.coin_reward, 20) END AS resolved_coins,
                       COALESCE(q.period, 'daily') AS resolved_period
                FROM quest_completions qc
                LEFT JOIN quests q ON q.id = qc.quest_id
                WHERE qc.user_id = ?
                  AND substr(CASE WHEN qc.completed_date != '' THEN qc.completed_date ELSE qc.completed_at END, 1, 7) = ?
                ORDER BY qc.completed_at ASC
                """,
                (target_uid, req_month),
            ).fetchall()

            # Fetch game sessions in that month
            g_rows = conn.execute(
                """
                SELECT gs.*,
                       COALESCE(gc.title, gs.game_id) AS game_title,
                       COALESCE(gc.icon, '🎮') AS game_icon
                FROM game_sessions gs
                LEFT JOIN game_configs gc ON gc.game_id = gs.game_id
                WHERE gs.user_id = ? AND substr(gs.played_date, 1, 7) = ?
                ORDER BY gs.created_at ASC
                """,
                (target_uid, req_month),
            ).fetchall()

            # Fetch reward redemptions in that month
            r_rows = conn.execute(
                """
                SELECT * FROM reward_redemptions
                WHERE user_id = ? AND substr(created_at, 1, 7) = ?
                ORDER BY created_at ASC
                """,
                (target_uid, req_month),
            ).fetchall()

            days_map: Dict[str, Dict[str, Any]] = {}

            def ensure_day(dkey: str) -> Dict[str, Any]:
                if dkey not in days_map:
                    days_map[dkey] = {
                        "quests": [],
                        "games": [],
                        "redemptions": [],
                        "daily_quests_done": 0,
                        "quests_count": 0,
                        "games_played": 0,
                        "games_passed": 0,
                        "stars_earned": 0,
                        "coins_earned": 0,
                    }
                return days_map[dkey]

            month_quests_total = 0
            month_games_passed = 0
            month_stars_total = 0

            for qr in q_rows:
                dkey = (qr["completed_date"] or qr["completed_at"][:10])[:10]
                slot = ensure_day(dkey)
                slot["quests"].append(
                    {
                        "quest_id": qr["quest_id"],
                        "title": qr["resolved_title"],
                        "icon": qr["resolved_icon"],
                        "period": qr["resolved_period"],
                        "stars": qr["resolved_stars"],
                        "coins": qr["resolved_coins"],
                        "time": qr["completed_at"][11:16] if len(qr["completed_at"]) >= 16 else "",
                    }
                )
                slot["quests_count"] += 1
                if qr["resolved_period"] == "daily":
                    slot["daily_quests_done"] += 1
                slot["stars_earned"] += qr["resolved_stars"]
                slot["coins_earned"] += qr["resolved_coins"]
                month_quests_total += 1
                month_stars_total += qr["resolved_stars"]

            for gr in g_rows:
                dkey = gr["played_date"][:10]
                slot = ensure_day(dkey)
                passed = bool(gr["passed"])
                diff = gr["difficulty"] if "difficulty" in gr.keys() and gr["difficulty"] else "normal"
                slot["games"].append(
                    {
                        "game_id": gr["game_id"],
                        "title": gr["game_title"],
                        "icon": gr["game_icon"],
                        "difficulty": diff,
                        "score": gr["score"],
                        "max_score": gr["max_score"],
                        "passed": passed,
                        "duration_sec": gr["duration_sec"],
                        "time": gr["created_at"][11:16] if len(gr["created_at"]) >= 16 else "",
                    }
                )
                slot["games_played"] += 1
                if passed:
                    slot["games_passed"] += 1
                    month_games_passed += 1

            for rr in r_rows:
                dkey = rr["created_at"][:10]
                slot = ensure_day(dkey)
                slot["redemptions"].append(
                    {
                        "title": rr["reward_title"],
                        "icon": rr["reward_icon"],
                        "coin_cost": rr["coin_cost"],
                        "status": rr["status"],
                    }
                )

            active_days_cnt = sum(
                1 for v in days_map.values() if v["quests_count"] > 0 or v["games_passed"] > 0
            )
            full_clear_days_cnt = sum(
                1 for v in days_map.values() if v["daily_quests_done"] >= daily_target_cnt and daily_target_cnt > 0
            )

            return 200, {
                "month": req_month,
                "target_user": _serialize_user(target_user),
                "today": datetime.date.today().strftime("%Y-%m-%d"),
                "daily_quest_target": daily_target_cnt,
                "summary": {
                    "active_days": active_days_cnt,
                    "full_clear_days": full_clear_days_cnt,
                    "month_quests_done": month_quests_total,
                    "month_games_passed": month_games_passed,
                    "month_stars_earned": month_stars_total,
                    "streak_days": _compute_activity_streak(conn, target_uid),
                },
                "days": days_map,
            }

        # ---------------- COMPLETE QUEST ----------------
        if method == "POST" and path == "/api/quests/complete":
            user = _require_user(conn, token, "complete_quests")
            quest_id = int(body.get("quest_id", 0))
            quest = conn.execute("SELECT * FROM quests WHERE id = ? AND active = 1", (quest_id,)).fetchone()
            if not quest:
                raise ApiError("找不到此任務", 404)

            pkeys = get_period_keys()
            pk = pkeys.get(quest["period"], pkeys["daily"])
            existing = conn.execute(
                "SELECT id FROM quest_completions WHERE user_id = ? AND quest_id = ? AND period_key = ?",
                (user["id"], quest_id, pk),
            ).fetchone()
            if existing:
                raise ApiError("這個任務已經完成過啦！", 400)

            if quest["required_game_id"]:
                passed_cnt = _count_passed_games_for_period(
                    conn, user["id"], quest["required_game_id"], quest["period"], pkeys
                )
                if passed_cnt < quest["required_count"]:
                    raise ApiError(
                        f"此任務需要先完成網站遊戲挑戰（進度：{passed_cnt}/{quest['required_count']}）才可以完成喔！",
                        400,
                    )

            now = datetime.datetime.now().isoformat(timespec="seconds")
            req_appr = bool(quest["requires_approval"]) if "requires_approval" in quest.keys() else False
            status_val = "pending" if req_appr else "approved"
            conn.execute(
                """
                INSERT INTO quest_completions
                (user_id, quest_id, period_key, completed_date, quest_title, quest_icon, star_reward, coin_reward, status, completed_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user["id"],
                    quest_id,
                    pk,
                    pkeys["daily"],
                    quest["title"],
                    quest["icon"],
                    quest["star_reward"],
                    quest["coin_reward"],
                    status_val,
                    now,
                ),
            )
            if not req_appr:
                conn.execute(
                    "UPDATE users SET stars = stars + ?, coins = coins + ?, total_quests_done = total_quests_done + 1 WHERE id = ?",
                    (quest["star_reward"], quest["coin_reward"], user["id"]),
                )
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {
                "user": _serialize_user(updated),
                "pending_approval": req_appr,
                "reward": {"stars": quest["star_reward"], "coins": quest["coin_reward"], "title": quest["title"]},
            }

        # ---------------- MINI-GAMES (MULTI-DIFFICULTY) ----------------
        if method == "GET" and path.startswith("/api/games/") and path.endswith("/play"):
            user = _require_user(conn, token, "play_games")
            user_prefs = _serialize_user(user)["difficulty_prefs"]
            game_id = path.split("/")[3]
            g_row = conn.execute("SELECT * FROM game_configs WHERE game_id = ? AND active = 1", (game_id,)).fetchone()
            if not g_row:
                raise ApiError("找不到此遊戲或遊戲已停用", 404)

            cfg = _ensure_game_config_presets(game_id, json.loads(g_row["config_json"]))
            rec_diff = _resolve_user_game_difficulty(user_prefs, game_id, cfg)

            q_rows = conn.execute(
                "SELECT id, stage, prompt_json FROM game_questions WHERE game_id = ? AND active = 1 ORDER BY stage ASC, sort_order ASC, id ASC",
                (game_id,),
            ).fetchall()
            questions = [
                {
                    "id": q["id"],
                    "stage": q["stage"],
                    "data": json.loads(q["prompt_json"]),
                }
                for q in q_rows
            ]
            return 200, {
                "game_id": g_row["game_id"],
                "subject": g_row["subject"] if "subject" in g_row.keys() and g_row["subject"] else GAME_SUBJECT_MAP.get(g_row["game_id"], "general"),
                "title": g_row["title"],
                "subtitle": g_row["subtitle"],
                "icon": g_row["icon"],
                "config": cfg,
                "recommended_difficulty": rec_diff,
                "allow_difficulty_switch": bool(cfg.get("allow_difficulty_switch", True)),
                "questions": questions,
            }

        if method == "POST" and path.startswith("/api/games/") and path.endswith("/finish"):
            user = _require_user(conn, token, "play_games")
            user_prefs = _serialize_user(user)["difficulty_prefs"]
            game_id = path.split("/")[3]
            g_row = conn.execute("SELECT * FROM game_configs WHERE game_id = ?", (game_id,)).fetchone()
            if not g_row:
                raise ApiError("找不到此遊戲", 404)

            cfg = _ensure_game_config_presets(game_id, json.loads(g_row["config_json"]))
            rec_diff = _resolve_user_game_difficulty(user_prefs, game_id, cfg)

            played_diff = str(body.get("difficulty", rec_diff)).strip()
            if played_diff not in VALID_DIFFICULTIES:
                played_diff = rec_diff
            if not cfg.get("allow_difficulty_switch", True):
                played_diff = rec_diff

            tier_cfg = cfg["difficulty_presets"].get(played_diff, {})

            score = int(body.get("score", 0))
            max_score = max(1, int(body.get("max_score", 1)))
            passed = bool(body.get("passed", False))
            duration_sec = max(0, int(body.get("duration_sec", 0)))

            pkeys = get_period_keys()
            now = datetime.datetime.now().isoformat(timespec="seconds")
            conn.execute(
                """
                INSERT INTO game_sessions (user_id, game_id, difficulty, score, max_score, passed, duration_sec, played_date, week_key, month_key, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user["id"],
                    game_id,
                    played_diff,
                    score,
                    max_score,
                    1 if passed else 0,
                    duration_sec,
                    pkeys["daily"],
                    pkeys["weekly"],
                    pkeys["monthly"],
                    now,
                ),
            )

            earned_stars = 0
            earned_coins = 0
            auto_completed = []

            if passed:
                earned_stars += int(tier_cfg.get("bonus_stars", cfg.get("bonus_stars", 2)))
                earned_coins += int(tier_cfg.get("bonus_coins", cfg.get("bonus_coins", 2)))

                game_subj = g_row["subject"] if "subject" in g_row.keys() and g_row["subject"] else GAME_SUBJECT_MAP.get(game_id, "general")
                subj_req_key = f"subject:{game_subj}"
                candidate_quests = conn.execute(
                    "SELECT * FROM quests WHERE active = 1 AND required_game_id IN (?, ?, 'any_game')",
                    (game_id, subj_req_key),
                ).fetchall()
                for q in candidate_quests:
                    pk = pkeys.get(q["period"], pkeys["daily"])
                    already = conn.execute(
                        "SELECT id FROM quest_completions WHERE user_id = ? AND quest_id = ? AND period_key = ?",
                        (user["id"], q["id"], pk),
                    ).fetchone()
                    if already:
                        continue
                    passed_cnt = _count_passed_games_for_period(
                        conn, user["id"], q["required_game_id"], q["period"], pkeys
                    )
                    if passed_cnt >= q["required_count"]:
                        conn.execute(
                            """
                            INSERT INTO quest_completions
                            (user_id, quest_id, period_key, completed_date, quest_title, quest_icon, star_reward, coin_reward, completed_at)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                user["id"],
                                q["id"],
                                pk,
                                pkeys["daily"],
                                q["title"],
                                q["icon"],
                                q["star_reward"],
                                q["coin_reward"],
                                now,
                            ),
                        )
                        earned_stars += q["star_reward"]
                        earned_coins += q["coin_reward"]
                        conn.execute(
                            "UPDATE users SET total_quests_done = total_quests_done + 1 WHERE id = ?",
                            (user["id"],),
                        )
                        auto_completed.append(
                            {
                                "id": q["id"],
                                "title": q["title"],
                                "icon": q["icon"],
                                "stars": q["star_reward"],
                                "coins": q["coin_reward"],
                            }
                        )

                conn.execute(
                    "UPDATE users SET stars = stars + ?, coins = coins + ? WHERE id = ?",
                    (earned_stars, earned_coins, user["id"]),
                )

            # Record any mistakes reported by the game for future Mistake Notebook review
            incoming_mistakes = body.get("mistakes") or []
            game_subj = g_row["subject"] if "subject" in g_row.keys() and g_row["subject"] else GAME_SUBJECT_MAP.get(game_id, "general")
            if isinstance(incoming_mistakes, list):
                for m in incoming_mistakes[:30]:
                    p_txt = str(m.get("prompt_text", "")).strip()
                    c_ans = str(m.get("correct_answer", "")).strip()
                    if not p_txt or not c_ans:
                        continue
                    extra = json.dumps(m.get("extra", {}), ensure_ascii=False)
                    conn.execute(
                        """
                        INSERT INTO mistakes (user_id, game_id, subject, prompt_text, correct_answer, extra_json, wrong_count, mastered, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, 1, 0, ?)
                        ON CONFLICT(user_id, game_id, prompt_text) DO UPDATE SET
                            correct_answer = excluded.correct_answer,
                            extra_json = excluded.extra_json,
                            wrong_count = mistakes.wrong_count + 1,
                            mastered = 0,
                            updated_at = excluded.updated_at
                        """,
                        (user["id"], game_id, game_subj, p_txt, c_ans, extra, now),
                    )

            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {
                "user": _serialize_user(updated),
                "difficulty": played_diff,
                "passed": passed,
                "earned_stars": earned_stars,
                "earned_coins": earned_coins,
                "auto_completed_quests": auto_completed,
            }

        # ---------------- REWARDS & GRAND MILESTONES ----------------
        if method == "POST" and path == "/api/rewards/redeem":
            user = _require_user(conn, token, "redeem_rewards")
            reward_id = int(body.get("reward_id", 0))
            reward = conn.execute("SELECT * FROM rewards_shop WHERE id = ? AND active = 1", (reward_id,)).fetchone()
            if not reward:
                raise ApiError("找不到此獎品", 404)
            if reward["stock"] == 0:
                raise ApiError("呢個獎品已經換完啦！", 400)
            if user["coins"] < reward["coin_cost"]:
                raise ApiError(f"金幣未夠呀！（需要 {reward['coin_cost']} 金幣）繼續完成任務賺金幣啦！", 400)

            now = datetime.datetime.now().isoformat(timespec="seconds")
            conn.execute("UPDATE users SET coins = coins - ? WHERE id = ?", (reward["coin_cost"], user["id"]))
            if reward["stock"] > 0:
                conn.execute("UPDATE rewards_shop SET stock = stock - 1 WHERE id = ?", (reward_id,))
            conn.execute(
                """
                INSERT INTO reward_redemptions (user_id, reward_id, reward_title, reward_icon, coin_cost, status, created_at)
                VALUES (?, ?, ?, ?, ?, 'pending', ?)
                """,
                (user["id"], reward["id"], reward["title"], reward["icon"], reward["coin_cost"], now),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {"user": _serialize_user(updated), "reward_title": reward["title"]}

        if method == "POST" and path == "/api/milestones/claim":
            user = _require_user(conn, token, "redeem_rewards")
            ms_id = int(body.get("milestone_id", 0))
            ms = conn.execute("SELECT * FROM milestones WHERE id = ? AND active = 1", (ms_id,)).fetchone()
            if not ms:
                raise ApiError("找不到此里程碑寶箱", 404)
            if user["stars"] < ms["target_stars"]:
                raise ApiError(f"星星未夠開啟寶箱（需要累積 {ms['target_stars']} 顆星）", 400)
            already = conn.execute(
                "SELECT id FROM milestone_claims WHERE user_id = ? AND milestone_id = ?",
                (user["id"], ms_id),
            ).fetchone()
            if already:
                raise ApiError("這個大獎寶箱已經領取過啦！", 400)

            now = datetime.datetime.now().isoformat(timespec="seconds")
            conn.execute(
                "INSERT INTO milestone_claims (user_id, milestone_id, claimed_at) VALUES (?, ?, ?)",
                (user["id"], ms_id, now),
            )
            conn.execute("UPDATE users SET coins = coins + ? WHERE id = ?", (ms["bonus_coins"], user["id"]))
            conn.execute(
                """
                INSERT INTO reward_redemptions (user_id, reward_id, reward_title, reward_icon, coin_cost, status, created_at)
                VALUES (?, NULL, ?, ?, 0, 'pending', ?)
                """,
                (user["id"], f"【里程碑大獎】{ms['title']}：{ms['prize_desc']}", ms["icon"], now),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {
                "user": _serialize_user(updated),
                "milestone": dict(ms),
            }

        # ---------------- MISTAKE NOTEBOOK (錯題小重溫) ----------------
        if method == "GET" and path == "/api/mistakes":
            user = _require_user(conn, token, "play_games")
            rows = conn.execute(
                "SELECT * FROM mistakes WHERE user_id = ? AND mastered = 0 ORDER BY wrong_count DESC, updated_at DESC LIMIT 40",
                (user["id"],),
            ).fetchall()
            out = []
            for r in rows:
                d = dict(r)
                d["extra"] = _parse_json_safe(r["extra_json"], {})
                out.append(d)
            return 200, {"mistakes": out}

        if method == "POST" and path == "/api/mistakes/master":
            user = _require_user(conn, token, "play_games")
            mid = int(body.get("mistake_id", 0))
            row = conn.execute("SELECT * FROM mistakes WHERE id = ? AND user_id = ?", (mid, user["id"])).fetchone()
            if not row:
                raise ApiError("找不到此錯題紀錄", 404)
            conn.execute("UPDATE mistakes SET mastered = 1 WHERE id = ?", (mid,))
            conn.execute("UPDATE users SET stars = stars + 3, coins = coins + 5 WHERE id = ?", (user["id"],))
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {"user": _serialize_user(updated), "bonus": {"stars": 3, "coins": 5}}

        # ---------------- PET COSMETICS & THEME SHOP ----------------
        if method == "POST" and path == "/api/cosmetics/buy":
            user = _require_user(conn, token, "redeem_rewards")
            cid = str(body.get("cosmetic_id", "")).strip()
            item = next((c for c in COSMETICS_CATALOG if c["id"] == cid), None)
            if not item:
                raise ApiError("找不到此裝扮或主題", 404)
            u_ser = _serialize_user(user)
            owned = list(u_ser["owned_cosmetics"])
            if cid in owned:
                raise ApiError("你已經擁有呢個裝扮／主題啦！", 400)
            if user["coins"] < item["cost"]:
                raise ApiError(f"金幣未夠呀！（需要 {item['cost']} 🪙）", 400)

            owned.append(cid)
            cosmetics = dict(u_ser["cosmetics"])
            if item["kind"] == "hat":
                cosmetics["hat"] = item["icon"]
            elif item["kind"] == "theme":
                cosmetics["theme"] = cid.replace("theme_", "")

            conn.execute(
                "UPDATE users SET coins = coins - ?, owned_cosmetics_json = ?, cosmetics_json = ? WHERE id = ?",
                (item["cost"], json.dumps(owned, ensure_ascii=False), json.dumps(cosmetics, ensure_ascii=False), user["id"]),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {"user": _serialize_user(updated), "item": item}

        if method == "POST" and path == "/api/cosmetics/equip":
            user = _require_user(conn, token, "play_games")
            kind = str(body.get("kind", "")).strip()
            val = str(body.get("value", "")).strip()
            u_ser = _serialize_user(user)
            cosmetics = dict(u_ser["cosmetics"])
            if kind == "hat":
                cosmetics["hat"] = val
            elif kind == "theme":
                cosmetics["theme"] = val or "sky"
            conn.execute(
                "UPDATE users SET cosmetics_json = ? WHERE id = ?",
                (json.dumps(cosmetics, ensure_ascii=False), user["id"]),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone()
            return 200, {"user": _serialize_user(updated)}

        if method == "POST" and path == "/api/profile/avatar":
            user = _require_user(conn, token)
            target_uid = user["id"]
            if body.get("user_id") is not None and int(body["user_id"]) != int(user["id"]):
                _require_user(conn, token, "manage_users")
                target_uid = int(body["user_id"])

            row_target = conn.execute("SELECT * FROM users WHERE id = ?", (target_uid,)).fetchone()
            if not row_target:
                return 404, {"error": "找不到指定用戶"}

            avatars_dir = os.path.join(DATA_DIR, "avatars")
            os.makedirs(avatars_dir, exist_ok=True)

            image_data_url = str(body.get("image_data_url", "")).strip()
            avatar_emoji = str(body.get("avatar_emoji", "")).strip()

            if image_data_url:
                m = re.match(r"^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$", image_data_url)
                if not m:
                    return 400, {"error": "圖片格式不支援，請使用 JPG / PNG / WebP"}
                ext = "jpg" if m.group(1) in ("jpeg", "jpg") else m.group(1)
                try:
                    raw_bytes = base64.b64decode(m.group(2), validate=True)
                except Exception:
                    return 400, {"error": "圖片資料損壞，請重新上載"}
                if len(raw_bytes) > 1_500_000:
                    return 400, {"error": "圖片檔案太大（請控制在 1.5MB 以內）"}

                # Clean up previous avatar files for this user
                prefix = f"user_{target_uid}_"
                for existing in os.listdir(avatars_dir):
                    if existing.startswith(prefix):
                        try:
                            os.remove(os.path.join(avatars_dir, existing))
                        except Exception:
                            pass

                fname = f"user_{target_uid}_{int(time.time())}.{ext}"
                with open(os.path.join(avatars_dir, fname), "wb") as f:
                    f.write(raw_bytes)
                new_avatar = f"/api/avatars/{fname}"
            elif avatar_emoji:
                if len(avatar_emoji) > 24:
                    return 400, {"error": "Emoji 頭像長度過長"}
                new_avatar = avatar_emoji
            else:
                return 400, {"error": "請選擇相片或 Emoji 頭像"}

            conn.execute("UPDATE users SET avatar = ? WHERE id = ?", (new_avatar, target_uid))
            conn.commit()
            updated = conn.execute("SELECT * FROM users WHERE id = ?", (target_uid,)).fetchone()
            return 200, {"user": _serialize_user(updated), "avatar": new_avatar}

        # ---------------- 2-PLAYER LAN PK MODE (雙人連線 PK) ----------------
        if method == "POST" and path == "/api/pk/create":
            user = _require_user(conn, token, "play_games")
            subject = str(body.get("subject", "math")).strip()
            if subject not in ("chinese", "english", "math", "gs"):
                subject = "math"
            code = f"{random.randint(1000, 9999)}"
            while code in PK_ROOMS:
                code = f"{random.randint(1000, 9999)}"

            # Build 12 quick PK questions for the chosen subject
            pk_questions = []
            if subject == "math":
                for _ in range(12):
                    a, b = random.randint(2, 9), random.randint(2, 9)
                    ans = a * b
                    opts = sorted({ans, ans + 2, max(1, ans - 2), ans + 4})
                    while len(opts) < 4:
                        opts.append(ans + len(opts) + 1)
                    random.shuffle(opts)
                    pk_questions.append({"prompt": f"{a} × {b} = ?", "choices": [str(x) for x in opts], "answer": str(ans)})
            elif subject == "english":
                rows = conn.execute("SELECT prompt_json FROM game_questions WHERE game_id='english_match' AND active=1").fetchall()
                pool = [_parse_json_safe(r["prompt_json"], {}) for r in rows]
                random.shuffle(pool)
                for p in pool[:12]:
                    others = [x.get("meaning") for x in pool if x.get("meaning") != p.get("meaning")][:3]
                    opts = [p.get("meaning", "")] + others
                    random.shuffle(opts)
                    pk_questions.append({"prompt": f"🔤 {p.get('word', '')}", "choices": opts, "answer": p.get("meaning", "")})
            elif subject == "chinese":
                rows = conn.execute("SELECT prompt_json FROM game_questions WHERE game_id='chinese_radical' AND active=1").fetchall()
                pool = [_parse_json_safe(r["prompt_json"], {}) for r in rows]
                random.shuffle(pool)
                for p in pool[:12]:
                    ans = p.get("part", "")
                    opts = [ans] + (p.get("distractors") or ["口", "木", "日"])[:3]
                    random.shuffle(opts)
                    pk_questions.append({"prompt": f"🀄 {p.get('radical', '')} + ？ = {p.get('display_target') or p.get('target_char', '')} ({p.get('word_example', '')})", "choices": opts, "answer": ans})
            else:
                rows = conn.execute("SELECT prompt_json FROM game_questions WHERE game_id='gs_hk_guide' AND active=1").fetchall()
                pool = [_parse_json_safe(r["prompt_json"], {}) for r in rows]
                random.shuffle(pool)
                for p in pool[:12]:
                    chs = list(p.get("choices") or [])
                    ans = chs[p.get("answer_idx", 0)] if chs else ""
                    random.shuffle(chs)
                    pk_questions.append({"prompt": f"🌍 {p.get('prompt', '')}", "choices": chs, "answer": ans})

            PK_ROOMS[code] = {
                "code": code,
                "subject": subject,
                "status": "waiting",  # waiting | playing | finished
                "started_at": 0,
                "duration": 60,
                "questions": pk_questions,
                "players": {
                    str(user["id"]): {
                        "id": user["id"],
                        "name": user["display_name"],
                        "avatar": user["avatar"],
                        "score": 0,
                        "q_idx": 0,
                        "finished": False,
                    }
                },
            }
            return 200, {"room": PK_ROOMS[code]}

        if method == "POST" and path == "/api/pk/join":
            user = _require_user(conn, token, "play_games")
            code = str(body.get("code", "")).strip()
            room = PK_ROOMS.get(code)
            if not room:
                raise ApiError("找不到此房間號碼，請檢查清楚再輸入！", 404)
            uid_s = str(user["id"])
            if uid_s not in room["players"]:
                if len(room["players"]) >= 2:
                    raise ApiError("房間已經滿座（最多 2 人對戰）！", 400)
                room["players"][uid_s] = {
                    "id": user["id"],
                    "name": user["display_name"],
                    "avatar": user["avatar"],
                    "score": 0,
                    "q_idx": 0,
                    "finished": False,
                }
            if len(room["players"]) == 2 and room["status"] == "waiting":
                room["status"] = "playing"
                room["started_at"] = time.time()
            return 200, {"room": room}

        if method == "GET" and path == "/api/pk/state":
            _require_user(conn, token, "play_games")
            code = str(query.get("code", "")).strip()
            room = PK_ROOMS.get(code)
            if not room:
                raise ApiError("房間已關閉或不存在", 404)
            if room["status"] == "playing":
                elapsed = time.time() - room["started_at"]
                if elapsed >= room["duration"] or all(p["finished"] for p in room["players"].values()):
                    room["status"] = "finished"
            return 200, {"room": room, "server_time": time.time()}

        if method == "POST" and path == "/api/pk/score":
            user = _require_user(conn, token, "play_games")
            code = str(body.get("code", "")).strip()
            room = PK_ROOMS.get(code)
            if not room:
                raise ApiError("房間不存在", 404)
            uid_s = str(user["id"])
            if uid_s in room["players"]:
                room["players"][uid_s]["score"] = int(body.get("score", 0))
                room["players"][uid_s]["q_idx"] = int(body.get("q_idx", 0))
                if body.get("finished"):
                    room["players"][uid_s]["finished"] = True
            if room["status"] == "playing" and all(p["finished"] for p in room["players"].values()):
                room["status"] = "finished"
            return 200, {"room": room}

        # ================================================================
        #                      ADMIN CMS ENDPOINTS
        # ================================================================
        if method == "GET" and path == "/api/admin/overview":
            admin_user = _require_user(conn, token, "access_admin")
            stu_rows = conn.execute(
                "SELECT * FROM users WHERE role = 'student' ORDER BY id ASC"
            ).fetchall()
            students = [_serialize_user(s) for s in stu_rows]

            redemptions = conn.execute(
                """
                SELECT r.*, u.display_name AS student_name, u.avatar AS student_avatar
                FROM reward_redemptions r
                JOIN users u ON u.id = r.user_id
                ORDER BY CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END, r.id DESC
                LIMIT 60
                """
            ).fetchall()
            sessions = conn.execute(
                """
                SELECT s.*, u.display_name AS student_name, u.avatar AS student_avatar
                FROM game_sessions s
                JOIN users u ON u.id = s.user_id
                ORDER BY s.id DESC
                LIMIT 40
                """
            ).fetchall()
            pending_quests = conn.execute(
                """
                SELECT qc.*, u.display_name AS student_name, u.avatar AS student_avatar
                FROM quest_completions qc
                JOIN users u ON u.id = qc.user_id
                WHERE qc.status = 'pending'
                ORDER BY qc.id DESC
                LIMIT 60
                """
            ).fetchall()
            return 200, {
                "admin": _serialize_user(admin_user),
                "students": students,
                "pending_quests": [dict(pq) for pq in pending_quests],
                "redemptions": [dict(r) for r in redemptions],
                "game_sessions": [dict(s) for s in sessions],
            }

        if method == "POST" and path == "/api/admin/quests/completions/resolve":
            _require_user(conn, token, "manage_quests")
            cid = int(body.get("completion_id", 0))
            action = str(body.get("action", "approve"))
            row = conn.execute("SELECT * FROM quest_completions WHERE id = ?", (cid,)).fetchone()
            if not row:
                raise ApiError("找不到此任務提交紀錄", 404)
            if row["status"] != "pending":
                raise ApiError("此任務已處理過", 400)
            if action == "approve":
                conn.execute("UPDATE quest_completions SET status = 'approved' WHERE id = ?", (cid,))
                conn.execute(
                    "UPDATE users SET stars = stars + ?, coins = coins + ?, total_quests_done = total_quests_done + 1 WHERE id = ?",
                    (row["star_reward"], row["coin_reward"], row["user_id"]),
                )
            else:
                conn.execute("DELETE FROM quest_completions WHERE id = ?", (cid,))
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/students/adjust":
            _require_user(conn, token, "view_students")
            uid = int(body.get("user_id", 0))
            d_stars = int(body.get("delta_stars", 0))
            d_coins = int(body.get("delta_coins", 0))
            conn.execute(
                "UPDATE users SET stars = MAX(0, stars + ?), coins = MAX(0, coins + ?) WHERE id = ? AND role = 'student'",
                (d_stars, d_coins, uid),
            )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/students/difficulty":
            # Accessible to both Teachers (editor) and Super Admins (admin)!
            _require_user(conn, token, "view_students")
            uid = int(body.get("user_id", 0))
            prefs = _sanitize_difficulty_prefs(body.get("difficulty_prefs", {}))
            conn.execute(
                "UPDATE users SET difficulty_prefs_json = ? WHERE id = ?",
                (json.dumps(prefs, ensure_ascii=False), uid),
            )
            conn.commit()
            return 200, {"ok": True, "difficulty_prefs": prefs}

        if method == "POST" and path == "/api/admin/redemptions/resolve":
            _require_user(conn, token, "manage_rewards")
            rid = int(body.get("redemption_id", 0))
            new_status = str(body.get("status", "approved"))
            row = conn.execute("SELECT * FROM reward_redemptions WHERE id = ?", (rid,)).fetchone()
            if not row:
                raise ApiError("找不到兌換紀錄", 404)
            if new_status == "cancelled" and row["status"] != "cancelled" and row["coin_cost"] > 0:
                conn.execute("UPDATE users SET coins = coins + ? WHERE id = ?", (row["coin_cost"], row["user_id"]))
            conn.execute("UPDATE reward_redemptions SET status = ? WHERE id = ?", (new_status, rid))
            conn.commit()
            return 200, {"ok": True}

        # ---- Quests Management ----
        if method == "GET" and path == "/api/admin/quests":
            _require_user(conn, token, "manage_quests")
            rows = conn.execute("SELECT * FROM quests ORDER BY period ASC, sort_order ASC, id ASC").fetchall()
            return 200, {"quests": [dict(r) for r in rows]}

        if method == "POST" and path == "/api/admin/quests/save":
            _require_user(conn, token, "manage_quests")
            qid = body.get("id")
            title = str(body.get("title", "")).strip()
            if not title:
                raise ApiError("請輸入任務名稱")
            description = str(body.get("description", "")).strip()
            icon = str(body.get("icon", "⭐")).strip() or "⭐"
            period = body.get("period", "daily")
            if period not in ("daily", "weekly", "monthly"):
                period = "daily"
            star_reward = max(0, int(body.get("star_reward", 15)))
            coin_reward = max(0, int(body.get("coin_reward", 20)))
            req_game = body.get("required_game_id") or None
            req_count = max(1, int(body.get("required_count", 1)))
            req_appr = 1 if body.get("requires_approval", False) else 0
            sort_order = int(body.get("sort_order", 10))
            active = 1 if body.get("active", True) else 0

            if qid:
                conn.execute(
                    """
                    UPDATE quests
                    SET title=?, description=?, icon=?, period=?, star_reward=?, coin_reward=?,
                        required_game_id=?, required_count=?, requires_approval=?, sort_order=?, active=?
                    WHERE id=?
                    """,
                    (title, description, icon, period, star_reward, coin_reward, req_game, req_count, req_appr, sort_order, active, int(qid)),
                )
            else:
                conn.execute(
                    """
                    INSERT INTO quests (title, description, icon, period, star_reward, coin_reward, required_game_id, required_count, requires_approval, sort_order, active)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (title, description, icon, period, star_reward, coin_reward, req_game, req_count, req_appr, sort_order, active),
                )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/quests/delete":
            _require_user(conn, token, "manage_quests")
            qid = int(body.get("id", 0))
            conn.execute("DELETE FROM quests WHERE id = ?", (qid,))
            conn.commit()
            return 200, {"ok": True}

        # ---- Games & Question Banks Management ----
        if method == "GET" and path == "/api/admin/games":
            _require_user(conn, token, "manage_games")
            g_rows = conn.execute("SELECT * FROM game_configs").fetchall()
            q_rows = conn.execute("SELECT * FROM game_questions ORDER BY game_id ASC, stage ASC, sort_order ASC, id ASC").fetchall()
            games = []
            for g in g_rows:
                d = dict(g)
                d["config"] = _ensure_game_config_presets(g["game_id"], json.loads(g["config_json"]))
                games.append(d)
            questions = []
            for q in q_rows:
                qd = dict(q)
                qd["data"] = json.loads(q["prompt_json"])
                questions.append(qd)
            return 200, {"games": games, "questions": questions}

        if method == "POST" and path == "/api/admin/games/config":
            _require_user(conn, token, "manage_games")
            game_id = str(body.get("game_id", ""))
            subject = str(body.get("subject", "")).strip() or GAME_SUBJECT_MAP.get(game_id, "general")
            title = str(body.get("title", "")).strip()
            subtitle = str(body.get("subtitle", "")).strip()
            icon = str(body.get("icon", "🎮")).strip()
            config_obj = _ensure_game_config_presets(game_id, body.get("config", {}))
            active = 1 if body.get("active", True) else 0
            conn.execute(
                "UPDATE game_configs SET subject=?, title=?, subtitle=?, icon=?, config_json=?, active=? WHERE game_id=?",
                (subject, title, subtitle, icon, json.dumps(config_obj, ensure_ascii=False), active, game_id),
            )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/games/question/save":
            _require_user(conn, token, "manage_games")
            qid = body.get("id")
            game_id = str(body.get("game_id", ""))
            stage = max(1, min(3, int(body.get("stage", 1))))
            data_obj = body.get("data", {})
            sort_order = int(body.get("sort_order", 10))
            active = 1 if body.get("active", True) else 0
            prompt_json = json.dumps(data_obj, ensure_ascii=False)

            if qid:
                conn.execute(
                    "UPDATE game_questions SET stage=?, prompt_json=?, sort_order=?, active=? WHERE id=?",
                    (stage, prompt_json, sort_order, active, int(qid)),
                )
            else:
                conn.execute(
                    "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order, active) VALUES (?, ?, ?, ?, ?)",
                    (game_id, stage, prompt_json, sort_order, active),
                )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/games/question/batch":
            _require_user(conn, token, "manage_games")
            game_id = str(body.get("game_id", "")).strip()
            stage = max(1, min(3, int(body.get("stage", 1))))
            items = body.get("items") or []
            if not game_id or not isinstance(items, list):
                raise ApiError("無效的批次匯入格式", 400)
            inserted = 0
            for idx, item_data in enumerate(items[:200], start=1):
                if not isinstance(item_data, dict):
                    continue
                conn.execute(
                    "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order, active) VALUES (?, ?, ?, ?, 1)",
                    (game_id, stage, json.dumps(item_data, ensure_ascii=False), 100 + idx),
                )
                inserted += 1
            conn.commit()
            return 200, {"ok": True, "inserted": inserted}

        if method == "POST" and path == "/api/admin/games/question/delete":
            _require_user(conn, token, "manage_games")
            qid = int(body.get("id", 0))
            conn.execute("DELETE FROM game_questions WHERE id = ?", (qid,))
            conn.commit()
            return 200, {"ok": True}

        # ---- Rewards & Milestones Management ----
        if method == "GET" and path == "/api/admin/rewards":
            _require_user(conn, token, "manage_rewards")
            rewards = conn.execute("SELECT * FROM rewards_shop ORDER BY sort_order ASC, id ASC").fetchall()
            milestones = conn.execute("SELECT * FROM milestones ORDER BY target_stars ASC, id ASC").fetchall()
            return 200, {
                "rewards": [dict(r) for r in rewards],
                "milestones": [dict(m) for m in milestones],
            }

        if method == "POST" and path == "/api/admin/rewards/save":
            _require_user(conn, token, "manage_rewards")
            rid = body.get("id")
            title = str(body.get("title", "")).strip()
            if not title:
                raise ApiError("請輸入獎品名稱")
            desc = str(body.get("description", "")).strip()
            icon = str(body.get("icon", "🎁")).strip() or "🎁"
            coin_cost = max(1, int(body.get("coin_cost", 50)))
            stock = int(body.get("stock", -1))
            active = 1 if body.get("active", True) else 0
            if rid:
                conn.execute(
                    "UPDATE rewards_shop SET title=?, description=?, icon=?, coin_cost=?, stock=?, active=? WHERE id=?",
                    (title, desc, icon, coin_cost, stock, active, int(rid)),
                )
            else:
                conn.execute(
                    "INSERT INTO rewards_shop (title, description, icon, coin_cost, stock, active) VALUES (?, ?, ?, ?, ?, ?)",
                    (title, desc, icon, coin_cost, stock, active),
                )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/rewards/delete":
            _require_user(conn, token, "manage_rewards")
            conn.execute("DELETE FROM rewards_shop WHERE id = ?", (int(body.get("id", 0)),))
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/milestones/save":
            _require_user(conn, token, "manage_rewards")
            mid = body.get("id")
            title = str(body.get("title", "")).strip()
            if not title:
                raise ApiError("請輸入里程碑寶箱名稱")
            prize_desc = str(body.get("prize_desc", "")).strip()
            icon = str(body.get("icon", "🏆")).strip() or "🏆"
            target_stars = max(1, int(body.get("target_stars", 100)))
            bonus_coins = max(0, int(body.get("bonus_coins", 50)))
            active = 1 if body.get("active", True) else 0
            if mid:
                conn.execute(
                    "UPDATE milestones SET title=?, prize_desc=?, icon=?, target_stars=?, bonus_coins=?, active=? WHERE id=?",
                    (title, prize_desc, icon, target_stars, bonus_coins, active, int(mid)),
                )
            else:
                conn.execute(
                    "INSERT INTO milestones (title, prize_desc, icon, target_stars, bonus_coins, active) VALUES (?, ?, ?, ?, ?, ?)",
                    (title, prize_desc, icon, target_stars, bonus_coins, active),
                )
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/milestones/delete":
            _require_user(conn, token, "manage_rewards")
            conn.execute("DELETE FROM milestones WHERE id = ?", (int(body.get("id", 0)),))
            conn.commit()
            return 200, {"ok": True}

        # ---- Users & Role Permissions + Default Difficulty Management (Admin Only!) ----
        if method == "GET" and path == "/api/admin/users":
            _require_user(conn, token, "manage_users")
            u_rows = conn.execute("SELECT * FROM users ORDER BY role ASC, id ASC").fetchall()
            return 200, {"users": [_serialize_user(u) for u in u_rows]}

        if method == "POST" and path == "/api/admin/users/save":
            _require_user(conn, token, "manage_users")
            uid = body.get("id")
            username = str(body.get("username", "")).strip()
            display_name = str(body.get("display_name", "")).strip()
            avatar = str(body.get("avatar", "🦁")).strip() or "🦁"
            role = str(body.get("role", "student")).strip()
            if role not in ("student", "editor", "admin"):
                raise ApiError("無效的角色權限")
            if not username or not display_name:
                raise ApiError("請填寫登入代號與顯示名稱")

            pin = str(body.get("pin", "")).strip()
            password = str(body.get("password", "")).strip()
            active = 1 if body.get("active", True) else 0
            incoming_prefs = body.get("difficulty_prefs")

            if uid:
                uid_int = int(uid)
                existing = conn.execute("SELECT * FROM users WHERE id = ?", (uid_int,)).fetchone()
                if not existing:
                    raise ApiError("找不到此用戶", 404)

                if existing["role"] == "admin" and (role != "admin" or active == 0):
                    admin_cnt = conn.execute("SELECT COUNT(*) FROM users WHERE role = 'admin' AND active = 1").fetchone()[0]
                    if admin_cnt <= 1:
                        raise ApiError("系統必須保留至少一位啟用中的超級管理員（admin）！", 400)

                pin_h = hash_secret(pin) if pin else existing["pin_hash"]
                pwd_h = hash_secret(password) if password else existing["password_hash"]
                new_stars = max(0, int(body.get("stars"))) if body.get("stars") is not None and str(body.get("stars")).strip() != "" else existing["stars"]
                new_coins = max(0, int(body.get("coins"))) if body.get("coins") is not None and str(body.get("coins")).strip() != "" else existing["coins"]
                prefs_json = (
                    json.dumps(_sanitize_difficulty_prefs(incoming_prefs), ensure_ascii=False)
                    if incoming_prefs is not None
                    else existing["difficulty_prefs_json"]
                )
                try:
                    conn.execute(
                        """
                        UPDATE users SET username=?, display_name=?, avatar=?, role=?, pin_hash=?, password_hash=?, stars=?, coins=?, difficulty_prefs_json=?, active=?
                        WHERE id=?
                        """,
                        (username, display_name, avatar, role, pin_h, pwd_h, new_stars, new_coins, prefs_json, active, uid_int),
                    )
                except sqlite3.IntegrityError:
                    raise ApiError("登入帳號代號已被其他用戶使用，請換一個")
            else:
                if role == "student" and not pin:
                    pin = "1234"
                if role in ("admin", "editor") and not password:
                    raise ApiError("管理員或老師帳號必須設定登入密碼")
                pin_h = hash_secret(pin) if pin else None
                pwd_h = hash_secret(password) if password else None
                init_stars = max(0, int(body.get("stars", 0) or 0))
                init_coins = max(0, int(body.get("coins", 0) or 0))
                prefs_json = json.dumps(_sanitize_difficulty_prefs(incoming_prefs or {}), ensure_ascii=False)
                now = datetime.datetime.now().isoformat(timespec="seconds")
                try:
                    conn.execute(
                        """
                        INSERT INTO users (username, display_name, avatar, role, pin_hash, password_hash, stars, coins, difficulty_prefs_json, active, created_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (username, display_name, avatar, role, pin_h, pwd_h, init_stars, init_coins, prefs_json, active, now),
                    )
                except sqlite3.IntegrityError:
                    raise ApiError("登入帳號代號已存在，請換一個")
            conn.commit()
            return 200, {"ok": True}

        if method == "POST" and path == "/api/admin/users/delete":
            acting_admin = _require_user(conn, token, "manage_users")
            uid_int = int(body.get("id", 0))
            if uid_int == acting_admin["id"]:
                raise ApiError("不能刪除自己目前登入的管理員帳號！", 400)
            target = conn.execute("SELECT role FROM users WHERE id = ?", (uid_int,)).fetchone()
            if target and target["role"] == "admin":
                admin_cnt = conn.execute("SELECT COUNT(*) FROM users WHERE role = 'admin' AND active = 1").fetchone()[0]
                if admin_cnt <= 1:
                    raise ApiError("不能刪除最後一位超級管理員！", 400)
            conn.execute("DELETE FROM users WHERE id = ?", (uid_int,))
            conn.commit()
            return 200, {"ok": True}

        # ---- System Settings & JSON Backup (Admin Only!) ----
        if method == "POST" and path == "/api/admin/settings/save":
            _require_user(conn, token, "manage_settings")
            updates = body.get("settings", {})
            for k, v in updates.items():
                conn.execute(
                    "INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json",
                    (str(k), json.dumps(v, ensure_ascii=False)),
                )
            conn.commit()
            return 200, {"ok": True, "settings": _load_settings(conn)}

        if method == "GET" and path == "/api/admin/export":
            _require_user(conn, token, "manage_settings")
            export_data = {
                "exported_at": datetime.datetime.now().isoformat(timespec="seconds"),
                "settings": _load_settings(conn),
                "quests": [dict(r) for r in conn.execute("SELECT * FROM quests").fetchall()],
                "game_configs": [dict(r) for r in conn.execute("SELECT * FROM game_configs").fetchall()],
                "game_questions": [dict(r) for r in conn.execute("SELECT * FROM game_questions").fetchall()],
                "rewards_shop": [dict(r) for r in conn.execute("SELECT * FROM rewards_shop").fetchall()],
                "milestones": [dict(r) for r in conn.execute("SELECT * FROM milestones").fetchall()],
            }
            return 200, export_data

        if method == "POST" and path == "/api/admin/import":
            _require_user(conn, token, "manage_settings")
            payload = body.get("data") or body
            if not isinstance(payload, dict):
                raise ApiError("無效的 JSON 備份格式", 400)

            imported_counts = {"settings": 0, "quests": 0, "questions": 0, "rewards": 0, "milestones": 0}
            if isinstance(payload.get("settings"), dict):
                for k, v in payload["settings"].items():
                    conn.execute(
                        "INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json",
                        (str(k), json.dumps(v, ensure_ascii=False)),
                    )
                    imported_counts["settings"] += 1

            if isinstance(payload.get("game_configs"), list):
                for gc in payload["game_configs"]:
                    if gc.get("game_id"):
                        conn.execute(
                            "INSERT INTO game_configs (game_id, subject, title, subtitle, icon, config_json, active) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(game_id) DO UPDATE SET title=excluded.title, subtitle=excluded.subtitle, config_json=excluded.config_json, active=excluded.active",
                            (gc["game_id"], gc.get("subject", "general"), gc.get("title", ""), gc.get("subtitle", ""), gc.get("icon", "🎮"), gc.get("config_json", "{}"), gc.get("active", 1)),
                        )

            if isinstance(payload.get("quests"), list):
                existing_q = {r[0] for r in conn.execute("SELECT title FROM quests").fetchall()}
                for q in payload["quests"]:
                    if q.get("title") and q["title"] not in existing_q:
                        conn.execute(
                            "INSERT INTO quests (title, description, icon, period, star_reward, coin_reward, required_game_id, required_count, requires_approval, sort_order, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                            (q["title"], q.get("description", ""), q.get("icon", "⭐"), q.get("period", "daily"), q.get("star_reward", 15), q.get("coin_reward", 20), q.get("required_game_id"), q.get("required_count", 1), q.get("requires_approval", 0), q.get("sort_order", 10), q.get("active", 1)),
                        )
                        existing_q.add(q["title"])
                        imported_counts["quests"] += 1

            if isinstance(payload.get("game_questions"), list):
                existing_gq = {(r[0], r[1]) for r in conn.execute("SELECT game_id, prompt_json FROM game_questions").fetchall()}
                for gq in payload["game_questions"]:
                    gid = gq.get("game_id")
                    pj = gq.get("prompt_json")
                    if gid and pj and (gid, pj) not in existing_gq:
                        conn.execute(
                            "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order, active) VALUES (?, ?, ?, ?, ?)",
                            (gid, gq.get("stage", 1), pj, gq.get("sort_order", 10), gq.get("active", 1)),
                        )
                        existing_gq.add((gid, pj))
                        imported_counts["questions"] += 1

            if isinstance(payload.get("rewards_shop"), list):
                existing_r = {r[0] for r in conn.execute("SELECT title FROM rewards_shop").fetchall()}
                for rw in payload["rewards_shop"]:
                    if rw.get("title") and rw["title"] not in existing_r:
                        conn.execute(
                            "INSERT INTO rewards_shop (title, description, icon, coin_cost, stock, sort_order, active) VALUES (?, ?, ?, ?, ?, ?, ?)",
                            (rw["title"], rw.get("description", ""), rw.get("icon", "🎁"), rw.get("coin_cost", 100), rw.get("stock", -1), rw.get("sort_order", 10), rw.get("active", 1)),
                        )
                        existing_r.add(rw["title"])
                        imported_counts["rewards"] += 1

            conn.commit()
            return 200, {"ok": True, "imported": imported_counts}

        raise ApiError(f"找不到 API 路徑：{method} {path}", 404)

    except ApiError as e:
        return e.status, {"error": e.message}
    except Exception as e:
        return 500, {"error": f"伺服器內部錯誤：{str(e)}"}
    finally:
        conn.close()
