"""SQLite database initialization, non-destructive schema migrations, and HK P.1 seed data."""

import datetime
import json
import os
import shutil
import sqlite3
from typing import Any, Dict

from backend.auth import hash_secret
from backend.vocab_200 import ENGLISH_VOCAB_200
from backend.chinese_sentences_100 import CHINESE_SENTENCES_100
from backend.new_games_data import (
    CHINESE_RADICAL_QUESTIONS,
    ENGLISH_PHONICS_QUESTIONS,
    GS_DETECTIVE_QUESTIONS,
)
from backend.expanded_banks_lang_math import (
    EXTRA_CHINESE_RADICALS,
    EXTRA_ENGLISH_PHONICS,
    MATH_MARKET_105,
    MATH_MONSTER_BANK,
)
from backend.expanded_banks_gs import EXTRA_GS_200
from backend.english_sentences_bank import ENGLISH_SENTENCES_90
from backend.gs_new_games_bank import GS_HK_GUIDE_60, GS_SCIENCE_LAB_60
from backend.gs_extra_100_bank import EXTRA_GS_DETECTIVE_34, EXTRA_GS_HK_GUIDE_33, EXTRA_GS_SCIENCE_LAB_33
from backend.gs_extra_100_v2_bank import (
    EXTRA_GS_DETECTIVE_34_V2,
    EXTRA_GS_HK_GUIDE_33_V2,
    EXTRA_GS_SCIENCE_LAB_33_V2,
)
from backend.three_top_games_bank import (
    CHINESE_MEASURE_60,
    CHINESE_WRITING_45,
    GS_SORTING_60,
)
from backend.new_games_pop_bank import MATH_BALANCE_60, MATH_CLOCK_60, ENGLISH_BINGO_60
from backend.english_story_bank import ENGLISH_STORY_24

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(BASE_DIR, "data")
DB_PATH = os.path.join(DATA_DIR, "quest.db")

GAME_SUBJECT_MAP = {
    "math_monster": "math",
    "math_market": "math",
    "math_balance": "math",
    "math_clock": "math",
    "english_match": "english",
    "english_phonics": "english",
    "english_sentence": "english",
    "english_bingo": "english",
    "english_story": "english",
    "chinese_sentence": "chinese",
    "chinese_radical": "chinese",
    "chinese_writing": "chinese",
    "chinese_measure": "chinese",
    "gs_detective": "gs",
    "gs_hk_guide": "gs",
    "gs_science_lab": "gs",
    "gs_sorting": "gs",
}

DEFAULT_USER_DIFFICULTY_PREFS = {
    "default": "normal",
    "chinese": "normal",
    "english": "normal",
    "math": "normal",
    "gs": "normal",
}


def get_default_game_difficulty_presets(game_id: str) -> Dict[str, Any]:
    """Return structured 3-tier (easy/normal/hard) presets for each game."""
    if game_id == "math_monster":
        return {
            "easy": {
                "label": "🌱 初階（小一加減／入門）",
                "mode": "p1_add_sub",
                "stages": 3,
                "questions_per_stage": 4,
                "pass_accuracy": 0.6,
                "show_visual_hint": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準／中階（九九乘法＋3個數連乘）",
                "mode": "multiplication",
                "stages": 3,
                "questions_per_stage": 5,
                "pass_accuracy": 0.6,
                "show_visual_hint": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（雙位數相乘與混合運算 24題 · 85%過關）",
                "mode": "mixed",
                "stages": 4,
                "questions_per_stage": 6,
                "pass_accuracy": 0.85,
                "show_visual_hint": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "english_match":
        return {
            "easy": {
                "label": "🌱 初階（基礎生字 4對×3關）",
                "rounds": 3,
                "pairs_per_round": 4,
                "max_stage": 1,
                "auto_speak_english": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（常用生字 6對×3關）",
                "rounds": 3,
                "pairs_per_round": 6,
                "max_stage": 2,
                "auto_speak_english": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（進階生字 10對×4關 = 40對）",
                "rounds": 4,
                "pairs_per_round": 10,
                "max_stage": 3,
                "auto_speak_english": True,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "chinese_radical":
        return {
            "easy": {
                "label": "🌱 初階（常見單一部首 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（常用偏旁配對 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（形近部首深度辨析 15題 · 80%過關）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "english_phonics":
        return {
            "easy": {
                "label": "🌱 初階（CVC 3字母拼字 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "max_hints": 99,
                "show_phonics_hint": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（4-5字母音節拼字 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "max_hints": 5,
                "show_phonics_hint": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（長單字無提示聽音拼寫 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "max_hints": 0,
                "show_phonics_hint": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "english_sentence":
        return {
            "easy": {
                "label": "🌱 初階（基礎短句排排看 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "max_hints": 99,
                "auto_speak_english": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（日常英文完整句 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "max_hints": 5,
                "auto_speak_english": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（英文無提示長句重組 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "max_hints": 0,
                "auto_speak_english": True,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "chinese_writing":
        return {
            "easy": {
                "label": "🌱 初階（獨體基礎漢字筆順 5字）",
                "questions_count": 5,
                "pass_correct": 3,
                "max_stage": 1,
                "show_stroke_guides": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（常見合體漢字筆順 6字）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 2,
                "show_stroke_guides": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（無虛線導引多筆畫漢字 12字）",
                "questions_count": 12,
                "pass_correct": 10,
                "max_stage": 3,
                "show_stroke_guides": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "chinese_measure":
        return {
            "easy": {
                "label": "🌱 初階（小一常用量詞泡泡 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（進階動物與物品量詞 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（書面語精準量詞搭配 15題 · 80%過關）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "gs_sorting":
        return {
            "easy": {
                "label": "🌱 初階（健康食物與生物分類 8張卡）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（三色回收與陸海空分類 10張卡）",
                "questions_count": 10,
                "pass_correct": 7,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（晝夜習性與導電體極速分類 16張卡）",
                "questions_count": 16,
                "pass_correct": 13,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "math_balance":
        return {
            "easy": {
                "label": "🌱 初階（10以內天平湊平與比大小 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "show_visual_dots": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（兩位數等式平衡 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "show_visual_dots": False,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（乘加混合天平極限挑戰 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "show_visual_dots": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "math_clock":
        return {
            "easy": {
                "label": "🌱 初階（整點與半點報時 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "minute_step": 30,
                "show_digital_helper": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（5分鐘與15分鐘刻度 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "minute_step": 5,
                "show_digital_helper": False,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（精確分鐘與經過時間 15題 · 80%過關）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "minute_step": 1,
                "show_digital_helper": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "english_bingo":
        return {
            "easy": {
                "label": "🌱 初階（基礎單字 3×3 Bingo 1局）",
                "rounds": 1,
                "calls_per_round": 6,
                "max_stage": 1,
                "show_word_label": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（形容詞短語 Bingo 2局）",
                "rounds": 2,
                "calls_per_round": 6,
                "max_stage": 2,
                "show_word_label": True,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（純聽力長句 Bingo 3局 × 8題）",
                "rounds": 3,
                "calls_per_round": 8,
                "max_stage": 3,
                "show_word_label": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "english_story":
        return {
            "easy": {
                "label": "🌱 初階（生活短故事 2篇 · 附英文＋中文翻譯）",
                "stories_count": 2,
                "questions_per_story": 2,
                "pass_correct": 3,
                "max_stage": 1,
                "show_english_default": True,
                "show_chinese_default": True,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（趣味故事 2篇 · 附英文原文）",
                "stories_count": 2,
                "questions_per_story": 3,
                "pass_correct": 4,
                "max_stage": 2,
                "show_english_default": True,
                "show_chinese_default": False,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（純聽力進階故事 3篇 · 共9題）",
                "stories_count": 3,
                "questions_per_story": 3,
                "pass_correct": 6,
                "max_stage": 3,
                "show_english_default": False,
                "show_chinese_default": False,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "math_market":
        return {
            "easy": {
                "label": "🌱 初階（2件合計與 $20 找贖 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "market_mode": "pay_simple",
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（3件合計、5毫與 $50 找贖 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "market_mode": "pay_and_change",
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（多件乘法、5毫與 $100 找贖 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "market_mode": "cents_and_bills",
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "gs_hk_guide":
        return {
            "easy": {
                "label": "🌱 初階（日常社區與天氣穿衣 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（香港交通地標與健康餐盤 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（香港自然地理與節日非遺 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "gs_science_lab":
        return {
            "easy": {
                "label": "🌱 初階（磁力與水中浮沉實驗 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（人體器官、電路與溶解 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（物理力學、天文與水循環 15題）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    if game_id == "gs_detective":
        return {
            "easy": {
                "label": "🌱 初階（三色回收與生活安全 6題）",
                "questions_count": 6,
                "pass_correct": 4,
                "max_stage": 1,
                "bonus_stars": 1,
                "bonus_coins": 1,
            },
            "normal": {
                "label": "⭐ 標準（健康飲食與社區常識 8題）",
                "questions_count": 8,
                "pass_correct": 5,
                "max_stage": 2,
                "bonus_stars": 2,
                "bonus_coins": 2,
            },
            "hard": {
                "label": "🔥 高階（香港生活與自然科學 15題 · 80%過關）",
                "questions_count": 15,
                "pass_correct": 12,
                "max_stage": 3,
                "bonus_stars": 3,
                "bonus_coins": 3,
            },
        }
    # chinese_sentence
    return {
        "easy": {
            "label": "🌱 初階（短句排排看 6題）",
            "questions_count": 6,
            "pass_correct": 4,
            "max_stage": 1,
            "max_hints": 99,
            "auto_speak_cantonese": True,
            "bonus_stars": 1,
            "bonus_coins": 1,
        },
        "normal": {
            "label": "⭐ 標準（小一完整句 8題）",
            "questions_count": 8,
            "pass_correct": 5,
            "max_stage": 2,
            "max_hints": 5,
            "auto_speak_cantonese": True,
            "bonus_stars": 2,
            "bonus_coins": 2,
        },
        "hard": {
            "label": "🔥 高階（無提示小作家複句 15題 · 80%過關）",
            "questions_count": 15,
            "pass_correct": 12,
            "max_stage": 3,
            "max_hints": 0,
            "auto_speak_cantonese": True,
            "bonus_stars": 3,
            "bonus_coins": 3,
        },
    }


def get_conn() -> sqlite3.Connection:
    """Open a SQLite connection with Row dictionary support and foreign keys enabled."""
    os.makedirs(DATA_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def get_period_keys(dt: datetime.date = None) -> Dict[str, str]:
    """Compute current daily, weekly (ISO week), and monthly period keys."""
    if dt is None:
        dt = datetime.date.today()
    iso_year, iso_week, _ = dt.isocalendar()
    return {
        "daily": dt.strftime("%Y-%m-%d"),
        "weekly": f"{iso_year}-W{iso_week:02d}",
        "monthly": dt.strftime("%Y-%m"),
    }


def auto_backup_db() -> str:
    """Create a daily SQLite backup in data/backups/ (retaining latest 14 backups)."""
    if not os.path.exists(DB_PATH):
        return ""
    backup_dir = os.path.join(DATA_DIR, "backups")
    os.makedirs(backup_dir, exist_ok=True)
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    dest = os.path.join(backup_dir, f"quest_{today_str}.db")
    if not os.path.exists(dest):
        try:
            src_conn = sqlite3.connect(DB_PATH)
            dst_conn = sqlite3.connect(dest)
            src_conn.backup(dst_conn)
            dst_conn.close()
            src_conn.close()
        except Exception:
            shutil.copy2(DB_PATH, dest)

    # Prune old backups beyond 14 days
    files = sorted(
        [f for f in os.listdir(backup_dir) if f.startswith("quest_") and f.endswith(".db")]
    )
    while len(files) > 14:
        oldest = files.pop(0)
        try:
            os.remove(os.path.join(backup_dir, oldest))
        except Exception:
            pass
    return dest


def _table_columns(cur: sqlite3.Cursor, table_name: str) -> set:
    rows = cur.execute(f"PRAGMA table_info({table_name})").fetchall()
    return {r["name"] for r in rows}


def _run_migrations(cur: sqlite3.Cursor) -> None:
    """Safely upgrade existing quest.db tables without losing user data."""
    default_prefs_str = json.dumps(DEFAULT_USER_DIFFICULTY_PREFS, ensure_ascii=False)

    # 1. Users table: add difficulty_prefs_json, cosmetics_json, owned_cosmetics_json
    u_cols = _table_columns(cur, "users")
    if "difficulty_prefs_json" not in u_cols:
        escaped_prefs = default_prefs_str.replace("'", "''")
        cur.execute(
            f"ALTER TABLE users ADD COLUMN difficulty_prefs_json TEXT NOT NULL DEFAULT '{escaped_prefs}'"
        )
    if "cosmetics_json" not in u_cols:
        cur.execute("ALTER TABLE users ADD COLUMN cosmetics_json TEXT NOT NULL DEFAULT '{\"hat\":\"\",\"theme\":\"sky\"}'")
    if "owned_cosmetics_json" not in u_cols:
        cur.execute("ALTER TABLE users ADD COLUMN owned_cosmetics_json TEXT NOT NULL DEFAULT '[]'")

    # 1B. Quests table: add requires_approval
    q_cols = _table_columns(cur, "quests")
    if "requires_approval" not in q_cols:
        cur.execute("ALTER TABLE quests ADD COLUMN requires_approval INTEGER NOT NULL DEFAULT 0")

    # 2. Quest completions table: add completed_date, quest_title, quest_icon, star_reward, coin_reward, status
    qc_cols = _table_columns(cur, "quest_completions")
    if "status" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN status TEXT NOT NULL DEFAULT 'approved'")
    if "completed_date" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN completed_date TEXT NOT NULL DEFAULT ''")
        cur.execute(
            "UPDATE quest_completions SET completed_date = substr(completed_at, 1, 10) WHERE completed_date = ''"
        )
    if "quest_title" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN quest_title TEXT NOT NULL DEFAULT ''")
    if "quest_icon" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN quest_icon TEXT NOT NULL DEFAULT '⭐'")
    if "star_reward" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN star_reward INTEGER NOT NULL DEFAULT 0")
    if "coin_reward" not in qc_cols:
        cur.execute("ALTER TABLE quest_completions ADD COLUMN coin_reward INTEGER NOT NULL DEFAULT 0")

    # Backfill quest metadata on any legacy quest_completions rows
    cur.execute(
        """
        UPDATE quest_completions
        SET quest_title = COALESCE((SELECT title FROM quests WHERE quests.id = quest_completions.quest_id), '完成任務'),
            quest_icon  = COALESCE((SELECT icon FROM quests WHERE quests.id = quest_completions.quest_id), '⭐'),
            star_reward = CASE WHEN star_reward = 0 THEN COALESCE((SELECT star_reward FROM quests WHERE quests.id = quest_completions.quest_id), 15) ELSE star_reward END,
            coin_reward = CASE WHEN coin_reward = 0 THEN COALESCE((SELECT coin_reward FROM quests WHERE quests.id = quest_completions.quest_id), 20) ELSE coin_reward END
        WHERE quest_title = ''
        """
    )

    # 3. Game sessions table: add difficulty column
    gs_cols = _table_columns(cur, "game_sessions")
    if "difficulty" not in gs_cols:
        cur.execute("ALTER TABLE game_sessions ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'normal'")

    # 4. Upgrade game_configs table with 'subject' column + ensure all 7 games exist
    gc_cols = _table_columns(cur, "game_configs")
    if "subject" not in gc_cols:
        cur.execute("ALTER TABLE game_configs ADD COLUMN subject TEXT NOT NULL DEFAULT 'general'")

    new_game_defs = [
        ("chinese_radical", "chinese", "部首魔法師", "配對正確偏旁部首合成漢字，施展識字小魔法！", "🪄"),
        ("chinese_writing", "chinese", "魔法筆順畫室", "用手指喺米字格沿發光軌跡寫出正確筆順，變出實物魔法圖案！", "🖌️"),
        ("chinese_measure", "chinese", "量詞泡泡龍", "戳破彩色飄浮量詞泡泡，配合廣東話真人朗讀學好量詞搭配！", "🎈"),
        ("gs_sorting", "gs", "分類小超人", "將食物、動物、環保回收物同導電體快速投入正確分類籃子！", "♻️"),
        ("english_phonics", "english", "Phonics 拼字小火箭", "聽英文標準發音，點選字母積木拼出單字發射小火箭！", "🚀"),
        ("english_sentence", "english", "英文作句小火車", "點選英文單字卡裝上火車車廂，排出完整通順英文句子！", "🚃"),
        ("math_market", "math", "超級市場小老闆", "點選香港硬幣同紙幣完成付款與找贖，做個精明小老闆！", "🛒"),
        ("math_balance", "math", "天平數字怪獸", "放上正確數字砝碼或符號，幫可愛怪獸令天平兩邊平衡！", "⚖️"),
        ("math_clock", "math", "魔法時鐘小達人", "親手撥動長短針睇時間，挑戰整點、半點同經過時間！", "🕐"),
        ("english_bingo", "english", "Listening Bingo 聽音尋寶", "聽英文標準發音在 3×3 圖卡尋寶，連成一線即中 BINGO！", "🎯"),
        ("english_story", "english", "英文小故事劇場", "聽生動英式英語小故事、點生字學發音，挑戰聽力理解題！", "📖"),
        ("gs_detective", "gs", "環保與生活小偵探", "香港三色回收箱分類＋健康生活與自然科學大挑戰！", "🌍"),
        ("gs_hk_guide", "gs", "香港探索小導遊", "帶可愛動物遊香港地標、搭特色交通、配健康餐盤與睇天氣著衫！", "🗺️"),
        ("gs_science_lab", "gs", "小小科學實驗室", "動手測試磁石吸唔吸、水中浮定沉，探索人體、光影與宇宙奧秘！", "🔬"),
    ]
    for gid, subj, title, sub, icon in new_game_defs:
        exists = cur.execute("SELECT 1 FROM game_configs WHERE game_id = ?", (gid,)).fetchone()
        if not exists:
            cfg_obj = {
                "default_difficulty": "normal",
                "allow_difficulty_switch": True,
                "target_minutes": 5,
                "difficulty_presets": get_default_game_difficulty_presets(gid),
            }
            cur.execute(
                "INSERT INTO game_configs (game_id, subject, title, subtitle, icon, config_json) VALUES (?, ?, ?, ?, ?, ?)",
                (gid, subj, title, sub, icon, json.dumps(cfg_obj, ensure_ascii=False)),
            )

    for gid, subj in GAME_SUBJECT_MAP.items():
        cur.execute(
            "UPDATE game_configs SET subject = ? WHERE game_id = ? AND (subject = 'general' OR subject = '' OR subject IS NULL)",
            (subj, gid),
        )

    g_rows = cur.execute("SELECT game_id, config_json FROM game_configs").fetchall()
    for g in g_rows:
        gid = g["game_id"]
        try:
            cfg = json.loads(g["config_json"])
        except Exception:
            cfg = {}
        changed = False
        if "allow_difficulty_switch" not in cfg:
            cfg["allow_difficulty_switch"] = True
            changed = True
        if "default_difficulty" not in cfg:
            cfg["default_difficulty"] = "normal"
            changed = True
        if "difficulty_presets" not in cfg:
            cfg["difficulty_presets"] = get_default_game_difficulty_presets(gid)
            changed = True
        else:
            legacy_map = {
                "easy": (10, 15, 1, 1),
                "normal": (15, 20, 2, 2),
                "hard": (25, 35, 3, 3),
            }
            for tkey, (old_s, old_c, new_s, new_c) in legacy_map.items():
                tpreset = cfg["difficulty_presets"].get(tkey)
                if isinstance(tpreset, dict) and tpreset.get("bonus_stars") == old_s and tpreset.get("bonus_coins") == old_c:
                    tpreset["bonus_stars"] = new_s
                    tpreset["bonus_coins"] = new_c
                    changed = True
        if changed:
            cur.execute(
                "UPDATE game_configs SET config_json = ? WHERE game_id = ?",
                (json.dumps(cfg, ensure_ascii=False), gid),
            )

    # 5. Ensure all 220+ English vocabulary words are present without duplicating existing ones
    existing_words = set()
    for r in cur.execute("SELECT prompt_json FROM game_questions WHERE game_id = 'english_match'").fetchall():
        try:
            w = json.loads(r["prompt_json"]).get("word", "").strip().lower()
            if w:
                existing_words.add(w)
        except Exception:
            pass
    next_sort = len(existing_words) + 1
    for stage, payload in ENGLISH_VOCAB_200:
        w_key = payload["word"].strip().lower()
        if w_key not in existing_words:
            cur.execute(
                "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
                ("english_match", stage, json.dumps(payload, ensure_ascii=False), next_sort),
            )
            existing_words.add(w_key)
            next_sort += 1

    # 6. Ensure all 105 Chinese sentences are present without duplicating existing ones
    existing_sentences = set()
    for r in cur.execute("SELECT prompt_json FROM game_questions WHERE game_id = 'chinese_sentence'").fetchall():
        try:
            segs = json.loads(r["prompt_json"]).get("segments", [])
            if segs:
                existing_sentences.add("".join(segs))
        except Exception:
            pass
    next_cs_sort = len(existing_sentences) + 1
    for stage, payload in CHINESE_SENTENCES_100:
        full_str = "".join(payload["segments"])
        if full_str not in existing_sentences:
            cur.execute(
                "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
                ("chinese_sentence", stage, json.dumps(payload, ensure_ascii=False), next_cs_sort),
            )
            existing_sentences.add(full_str)
            next_cs_sort += 1

    # 7. Ensure question banks for all subject games are populated idempotently
    for gid, bank, key_fn in [
        ("chinese_radical", CHINESE_RADICAL_QUESTIONS + EXTRA_CHINESE_RADICALS, lambda d: f"{d.get('radical')}_{d.get('target_char')}_{d.get('mode', '')}"),
        ("chinese_writing", CHINESE_WRITING_45, lambda d: str(d.get("char", "")).strip()),
        ("chinese_measure", CHINESE_MEASURE_60, lambda d: f"{d.get('prefix')}_{d.get('noun')}_{d.get('answer')}"),
        ("gs_sorting", GS_SORTING_60, lambda d: f"{d.get('theme_key')}_{d.get('item')}"),
        ("english_phonics", ENGLISH_PHONICS_QUESTIONS + EXTRA_ENGLISH_PHONICS, lambda d: str(d.get("word", "")).lower()),
        ("english_sentence", ENGLISH_SENTENCES_90, lambda d: " ".join(d.get("segments", []))),
        ("gs_detective", GS_DETECTIVE_QUESTIONS + EXTRA_GS_200 + EXTRA_GS_DETECTIVE_34 + EXTRA_GS_DETECTIVE_34_V2, lambda d: d.get("item") or d.get("question") or ""),
        ("gs_hk_guide", GS_HK_GUIDE_60 + EXTRA_GS_HK_GUIDE_33 + EXTRA_GS_HK_GUIDE_33_V2, lambda d: str(d.get("prompt", "")).strip()),
        ("gs_science_lab", GS_SCIENCE_LAB_60 + EXTRA_GS_SCIENCE_LAB_33 + EXTRA_GS_SCIENCE_LAB_33_V2, lambda d: str(d.get("prompt", "")).strip()),
        ("math_monster", MATH_MONSTER_BANK, lambda d: str(d.get("question", "")).strip()),
        ("math_market", MATH_MARKET_105, lambda d: str(d.get("uid") or d.get("prompt") or "").strip()),
        ("math_balance", MATH_BALANCE_60, lambda d: f"{d.get('left_text')}_{d.get('right_text')}"),
        ("math_clock", MATH_CLOCK_60, lambda d: f"{d.get('mode')}_{d.get('target_h')}_{d.get('target_m')}_{d.get('prompt')}"),
        ("english_bingo", ENGLISH_BINGO_60, lambda d: str(d.get("word", "")).strip().lower()),
        ("english_story", ENGLISH_STORY_24, lambda d: str(d.get("title_en", "")).strip().lower()),
    ]:
        existing_keys = set()
        for r in cur.execute("SELECT prompt_json FROM game_questions WHERE game_id = ?", (gid,)).fetchall():
            try:
                existing_keys.add(key_fn(json.loads(r["prompt_json"])))
            except Exception:
                pass
        nxt = len(existing_keys) + 1
        for stage, payload in bank:
            k = key_fn(payload)
            if k and k not in existing_keys:
                cur.execute(
                    "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
                    (gid, stage, json.dumps(payload, ensure_ascii=False), nxt),
                )
                existing_keys.add(k)
                nxt += 1

    # 8. Migrate legacy single-game daily quests to 4 Subject Challenge Daily Quests
    subj_quest_migrations = [
        (
            "chinese_sentence",
            "subject:chinese",
            "每日中文科挑戰",
            "完成「中文科」其中一款網站遊戲挑戰（中文作句小火車／部首魔法師）！",
            "🀄",
            1,
        ),
        (
            "english_match",
            "subject:english",
            "每日英文科挑戰",
            "完成「英文科」其中一款網站遊戲挑戰（英文單字消消樂／Phonics拼字／英文作句）！",
            "🔤",
            2,
        ),
        (
            "math_monster",
            "subject:math",
            "每日數學科挑戰",
            "完成「數學科」其中一款網站遊戲挑戰（九九乘法打怪獸／超級市場小老闆）！",
            "🔢",
            3,
        ),
    ]
    for old_gid, new_req, new_title, new_desc, new_icon, s_ord in subj_quest_migrations:
        cur.execute(
            """
            UPDATE quests
            SET title = ?, description = ?, icon = ?, required_game_id = ?, sort_order = ?
            WHERE period = 'daily' AND required_game_id = ?
            """,
            (new_title, new_desc, new_icon, new_req, s_ord, old_gid),
        )

    has_gs_daily = cur.execute(
        "SELECT 1 FROM quests WHERE period = 'daily' AND required_game_id = 'subject:gs'"
    ).fetchone()
    if not has_gs_daily:
        cur.execute(
            """
            INSERT INTO quests (title, description, icon, period, star_reward, coin_reward, required_game_id, required_count, sort_order, active)
            VALUES (?, ?, ?, 'daily', 5, 5, 'subject:gs', 1, 4, 1)
            """,
            (
                "每日常識科挑戰",
                "完成「常識科」其中一款網站遊戲挑戰（環保小偵探／香港小導遊／科學實驗室）！",
                "🌍",
            ),
        )

    # 9. One-time migration: Daily=5/5, Weekly=20/20, Monthly=100/100
    migrated_qr = cur.execute("SELECT value_json FROM settings WHERE key = 'quest_rewards_v2_migrated'").fetchone()
    if not migrated_qr:
        cur.execute("UPDATE quests SET star_reward = 5, coin_reward = 5 WHERE period = 'daily'")
        cur.execute("UPDATE quests SET star_reward = 20, coin_reward = 20 WHERE period = 'weekly'")
        cur.execute("UPDATE quests SET star_reward = 100, coin_reward = 100 WHERE period = 'monthly'")
        cur.execute(
            "INSERT OR REPLACE INTO settings (key, value_json) VALUES ('quest_rewards_v2_migrated', '1')"
        )

    # 10. One-time migration: Upgrade 'hard' presets across all 16 games
    migrated_hard = cur.execute("SELECT value_json FROM settings WHERE key = 'hard_tier_v2_upgraded'").fetchone()
    if not migrated_hard:
        for g in cur.execute("SELECT game_id, config_json FROM game_configs").fetchall():
            gid = g["game_id"]
            try:
                cfg = json.loads(g["config_json"])
            except Exception:
                cfg = {}
            presets = cfg.get("difficulty_presets") or {}
            default_hard = get_default_game_difficulty_presets(gid).get("hard")
            if default_hard:
                presets["hard"] = default_hard
                cfg["difficulty_presets"] = presets
                cur.execute(
                    "UPDATE game_configs SET config_json = ? WHERE game_id = ?",
                    (json.dumps(cfg, ensure_ascii=False), gid),
                )
        cur.execute(
            "INSERT OR REPLACE INTO settings (key, value_json) VALUES ('hard_tier_v2_upgraded', '1')"
        )


def init_db() -> None:
    """Create tables if missing, run non-destructive migrations, and populate initial seed data."""
    conn = get_conn()
    cur = conn.cursor()

    default_prefs_str = json.dumps(DEFAULT_USER_DIFFICULTY_PREFS, ensure_ascii=False)

    cur.executescript(
        f"""
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at REAL NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS mistakes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            game_id TEXT NOT NULL,
            subject TEXT NOT NULL DEFAULT 'general',
            prompt_text TEXT NOT NULL,
            correct_answer TEXT NOT NULL,
            extra_json TEXT NOT NULL DEFAULT '{{}}',
            wrong_count INTEGER NOT NULL DEFAULT 1,
            mastered INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT NOT NULL,
            UNIQUE(user_id, game_id, prompt_text),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            display_name TEXT NOT NULL,
            avatar TEXT NOT NULL DEFAULT '🦁',
            role TEXT NOT NULL DEFAULT 'student',
            pin_hash TEXT,
            password_hash TEXT,
            stars INTEGER NOT NULL DEFAULT 0,
            coins INTEGER NOT NULL DEFAULT 0,
            total_quests_done INTEGER NOT NULL DEFAULT 0,
            difficulty_prefs_json TEXT NOT NULL DEFAULT '{default_prefs_str}',
            active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS quests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            icon TEXT NOT NULL DEFAULT '⭐',
            period TEXT NOT NULL DEFAULT 'daily',
            star_reward INTEGER NOT NULL DEFAULT 15,
            coin_reward INTEGER NOT NULL DEFAULT 20,
            required_game_id TEXT,
            required_count INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 10,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS quest_completions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            quest_id INTEGER NOT NULL,
            period_key TEXT NOT NULL,
            completed_date TEXT NOT NULL DEFAULT '',
            quest_title TEXT NOT NULL DEFAULT '',
            quest_icon TEXT NOT NULL DEFAULT '⭐',
            star_reward INTEGER NOT NULL DEFAULT 0,
            coin_reward INTEGER NOT NULL DEFAULT 0,
            completed_at TEXT NOT NULL,
            UNIQUE(user_id, quest_id, period_key),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(quest_id) REFERENCES quests(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS game_configs (
            game_id TEXT PRIMARY KEY,
            subject TEXT NOT NULL DEFAULT 'general',
            title TEXT NOT NULL,
            subtitle TEXT NOT NULL,
            icon TEXT NOT NULL,
            config_json TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS game_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            game_id TEXT NOT NULL,
            stage INTEGER NOT NULL DEFAULT 1,
            prompt_json TEXT NOT NULL,
            sort_order INTEGER NOT NULL DEFAULT 10,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS game_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            game_id TEXT NOT NULL,
            difficulty TEXT NOT NULL DEFAULT 'normal',
            score INTEGER NOT NULL,
            max_score INTEGER NOT NULL,
            passed INTEGER NOT NULL DEFAULT 0,
            duration_sec INTEGER NOT NULL DEFAULT 0,
            played_date TEXT NOT NULL,
            week_key TEXT NOT NULL,
            month_key TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS rewards_shop (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            icon TEXT NOT NULL DEFAULT '🎁',
            coin_cost INTEGER NOT NULL DEFAULT 100,
            stock INTEGER NOT NULL DEFAULT -1,
            sort_order INTEGER NOT NULL DEFAULT 10,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS reward_redemptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            reward_id INTEGER,
            reward_title TEXT NOT NULL,
            reward_icon TEXT NOT NULL DEFAULT '🎁',
            coin_cost INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            created_at TEXT NOT NULL,
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS milestones (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            prize_desc TEXT NOT NULL,
            icon TEXT NOT NULL DEFAULT '🏆',
            target_stars INTEGER NOT NULL,
            bonus_coins INTEGER NOT NULL DEFAULT 50,
            sort_order INTEGER NOT NULL DEFAULT 10,
            active INTEGER NOT NULL DEFAULT 1
        );

        CREATE TABLE IF NOT EXISTS milestone_claims (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            milestone_id INTEGER NOT NULL,
            claimed_at TEXT NOT NULL,
            UNIQUE(user_id, milestone_id),
            FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY(milestone_id) REFERENCES milestones(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value_json TEXT NOT NULL
        );
        """
    )

    count = cur.execute("SELECT COUNT(*) FROM users").fetchone()[0]
    if count == 0:
        _seed_initial_data(cur)
    _run_migrations(cur)

    conn.commit()
    conn.close()
    auto_backup_db()


def _seed_initial_data(cur: sqlite3.Cursor) -> None:
    now = datetime.datetime.now().isoformat(timespec="seconds")

    # 1. Seed Users with distinct sample difficulty preferences!
    users = [
        ("admin", "系統管理員（家長／校長）", "👑", "admin", None, hash_secret("admin123"), 0, 0, DEFAULT_USER_DIFFICULTY_PREFS),
        ("teacher", "陳老師（課程管理員）", "👩‍🏫", "editor", None, hash_secret("teacher123"), 0, 0, DEFAULT_USER_DIFFICULTY_PREFS),
        (
            "loklok",
            "樂樂 (1A班)",
            "🦁",
            "student",
            hash_secret("1234"),
            None,
            35,
            50,
            {"default": "normal", "math_monster": "normal", "english_match": "normal", "chinese_sentence": "normal"},
        ),
        (
            "chingching",
            "晴晴 (1A班)",
            "🐰",
            "student",
            hash_secret("1234"),
            None,
            40,
            60,
            {"default": "normal", "math_monster": "easy", "english_match": "hard", "chinese_sentence": "normal"},
        ),
        (
            "himhim",
            "謙謙 (1B班)",
            "🐼",
            "student",
            hash_secret("1234"),
            None,
            10,
            20,
            {"default": "easy", "math_monster": "easy", "english_match": "easy", "chinese_sentence": "easy"},
        ),
    ]
    for uname, dname, avatar, role, pin_h, pwd_h, stars, coins, prefs in users:
        cur.execute(
            """
            INSERT INTO users (username, display_name, avatar, role, pin_hash, password_hash, stars, coins, difficulty_prefs_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (uname, dname, avatar, role, pin_h, pwd_h, stars, coins, json.dumps(prefs, ensure_ascii=False), now),
        )

    # 2. Seed Daily, Weekly, and Monthly Quests for HK Primary 1
    quests = [
        ("九九乘法打怪獸挑戰", "擊敗 3 隻數學怪獸，鍛鍊心算能力！（需在網站完成挑戰）", "👾", "daily", 5, 5, "math_monster", 1, 1),
        ("英文單字消消樂挑戰", "配對小一常用英文生字卡，聽發音學英文！（需在網站完成挑戰）", "🫧", "daily", 5, 5, "english_match", 1, 2),
        ("中文作句小火車挑戰", "將詞語卡排成通順完整嘅中文句子！（需在網站完成挑戰）", "🚂", "daily", 5, 5, "chinese_sentence", 1, 3),
        ("自己檢查手冊同執書包", "睇清楚聽日要帶嘅課本、功課同文具，自己執好書包", "🎒", "daily", 5, 5, None, 1, 4),
        ("快樂閱讀圖書 15 分鐘", "安靜睇一本中文或英文故事書最少 15 分鐘", "📖", "daily", 5, 5, None, 1, 5),
        ("早晚刷牙洗面準時上床", "保持個人衛生，晚上 9:30 前乖乖上床瞓覺", "🦷", "daily", 5, 5, None, 1, 6),
        ("家務小幫手（本週做家務）", "幫屋企人抹枱、摺衫、收拾玩具或淋花最少 2 次", "🧹", "weekly", 20, 20, None, 1, 10),
        ("活力小健將（戶外運動 3 次）", "去公園跑步、跳繩、踢波或做體操運動", "⚽", "weekly", 20, 20, None, 1, 11),
        ("溫習本週中英文默書生字", "同爸媽或自己溫習本週學校教過嘅生字同課文", "📝", "weekly", 20, 20, None, 1, 12),
        ("本週完成 3 次網站遊戲挑戰", "本星期內累積過關 3 次網站學習小遊戲！（系統自動核對）", "🎮", "weekly", 20, 20, "any_game", 3, 13),
        ("閱讀小博士（讀完 4 本故事書）", "今個月讀完 4 本課外圖書，並同屋企人分享最鍾意嘅角色", "📚", "monthly", 100, 100, None, 1, 20),
        ("禮貌小天使大挑戰", "成個月主動同老師、屋企人、保安叔叔講「早晨、唔該、多謝」", "🌟", "monthly", 100, 100, None, 1, 21),
        ("奇幻學園挑戰王（月累 12 次過關）", "今個月累積通過 12 次網站學習遊戲挑戰！（系統自動核對）", "👑", "monthly", 100, 100, "any_game", 12, 22),
    ]
    for q in quests:
        cur.execute(
            """
            INSERT INTO quests (title, description, icon, period, star_reward, coin_reward, required_game_id, required_count, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            q,
        )

    # 3. Seed Game Configs with 3-tier difficulty presets
    game_configs = [
        (
            "math_monster",
            "九九乘法打怪獸",
            "算術勇者大冒險！答啱題目發射星星魔法打敗怪獸！",
            "👾",
            json.dumps(
                {
                    "default_difficulty": "normal",
                    "allow_difficulty_switch": True,
                    "target_minutes": 5,
                    "difficulty_presets": get_default_game_difficulty_presets("math_monster"),
                },
                ensure_ascii=False,
            ),
        ),
        (
            "english_match",
            "英文單字消消樂",
            "聽發音、認生字！將英文單字同可愛圖案配對消除！",
            "🫧",
            json.dumps(
                {
                    "default_difficulty": "normal",
                    "allow_difficulty_switch": True,
                    "target_minutes": 5,
                    "difficulty_presets": get_default_game_difficulty_presets("english_match"),
                },
                ensure_ascii=False,
            ),
        ),
        (
            "chinese_sentence",
            "中文作句小火車",
            "點選詞語卡裝上火車車廂，排出通順完整嘅中文句子！",
            "🚂",
            json.dumps(
                {
                    "default_difficulty": "normal",
                    "allow_difficulty_switch": True,
                    "target_minutes": 5,
                    "difficulty_presets": get_default_game_difficulty_presets("chinese_sentence"),
                },
                ensure_ascii=False,
            ),
        ),
    ]
    for gc in game_configs:
        cur.execute(
            "INSERT INTO game_configs (game_id, title, subtitle, icon, config_json) VALUES (?, ?, ?, ?, ?)",
            gc,
        )

    # 4. Seed Game Question Banks (Stage 1 = 初階 Easy, Stage 2 = 標準 Normal, Stage 3 = 高階 Hard)
    english_vocab = [
        # Stage 1: Easy Basic Words
        (1, {"word": "cat", "meaning": "貓仔", "emoji": "🐱", "category": "動物 Animals"}),
        (1, {"word": "dog", "meaning": "小狗", "emoji": "🐶", "category": "動物 Animals"}),
        (1, {"word": "fish", "meaning": "魚仔", "emoji": "🐟", "category": "動物 Animals"}),
        (1, {"word": "bird", "meaning": "小鳥", "emoji": "🐦", "category": "動物 Animals"}),
        (1, {"word": "duck", "meaning": "鴨仔", "emoji": "🦆", "category": "動物 Animals"}),
        (1, {"word": "sun", "meaning": "太陽", "emoji": "☀️", "category": "自然 Nature"}),
        (1, {"word": "bus", "meaning": "巴士", "emoji": "🚌", "category": "生活 Life"}),
        (1, {"word": "egg", "meaning": "雞蛋", "emoji": "🥚", "category": "食物 Food"}),
        (1, {"word": "milk", "meaning": "牛奶", "emoji": "🥛", "category": "食物 Food"}),
        (1, {"word": "book", "meaning": "書本", "emoji": "📕", "category": "校園 School"}),
        # Stage 2: Standard P.1 Vocabulary
        (2, {"word": "apple", "meaning": "蘋果", "emoji": "🍎", "category": "食物 Food"}),
        (2, {"word": "banana", "meaning": "香蕉", "emoji": "🍌", "category": "食物 Food"}),
        (2, {"word": "orange", "meaning": "橙", "emoji": "🍊", "category": "食物 Food"}),
        (2, {"word": "bread", "meaning": "麵包", "emoji": "🍞", "category": "食物 Food"}),
        (2, {"word": "cake", "meaning": "蛋糕", "emoji": "🍰", "category": "食物 Food"}),
        (2, {"word": "water", "meaning": "水", "emoji": "💧", "category": "食物 Food"}),
        (2, {"word": "rabbit", "meaning": "白兔", "emoji": "🐰", "category": "動物 Animals"}),
        (2, {"word": "monkey", "meaning": "馬騮", "emoji": "🐵", "category": "動物 Animals"}),
        (2, {"word": "pencil", "meaning": "鉛筆", "emoji": "✏️", "category": "校園 School"}),
        (2, {"word": "ruler", "meaning": "間尺", "emoji": "📏", "category": "校園 School"}),
        # Stage 3: Advanced P.1 Vocabulary
        (3, {"word": "elephant", "meaning": "大象", "emoji": "🐘", "category": "動物 Animals"}),
        (3, {"word": "schoolbag", "meaning": "書包", "emoji": "🎒", "category": "校園 School"}),
        (3, {"word": "teacher", "meaning": "老師", "emoji": "👩‍🏫", "category": "校園 School"}),
        (3, {"word": "friend", "meaning": "朋友", "emoji": "👫", "category": "校園 School"}),
        (3, {"word": "strawberry", "meaning": "士多啤梨", "emoji": "🍓", "category": "食物 Food"}),
        (3, {"word": "classroom", "meaning": "課室", "emoji": "🏫", "category": "校園 School"}),
        (3, {"word": "butterfly", "meaning": "蝴蝶", "emoji": "🦋", "category": "自然 Nature"}),
        (3, {"word": "umbrella", "meaning": "雨傘", "emoji": "☂️", "category": "生活 Life"}),
    ]
    for idx, (stage, payload) in enumerate(english_vocab, start=1):
        cur.execute(
            "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
            ("english_match", stage, json.dumps(payload, ensure_ascii=False), idx),
        )

    chinese_sentences = [
        # Stage 1: Easy 4-5 segments
        (1, {"emoji": "🌅", "hint": "講吓早上起身做咩好習慣？", "segments": ["我", "每天早上", "都會", "自己刷牙", "。"]}),
        (1, {"emoji": "🏫", "hint": "返學見到老師要有禮貌呀！", "segments": ["弟弟", "見到老師", "主動說", "早晨", "。"]}),
        (1, {"emoji": "🍎", "hint": "媽媽買咗咩生果俾大家食？", "segments": ["媽媽", "買了", "又紅又甜的", "蘋果", "。"]}),
        (1, {"emoji": "🐱", "hint": "小貓最鍾意做咩呀？", "segments": ["可愛的小貓", "在沙發上", "睡覺", "。"]}),
        (1, {"emoji": "🎒", "hint": "睡覺前要準備好聽日返學嘅嘢", "segments": ["我", "睡覺前", "自己收拾好", "書包", "。"]}),
        (1, {"emoji": "☀️", "hint": "今日天氣點樣呀？", "segments": ["今天", "陽光普照", "，", "十分溫暖", "。"]}),
        # Stage 2: Normal 5-6 segments
        (2, {"emoji": "🏞️", "hint": "誰和誰在哪裏玩耍？", "segments": ["妹妹", "和我", "在公園裏", "開心地", "玩耍", "。"]}),
        (2, {"emoji": "📚", "hint": "放學返屋企要先做咩再做咩？", "segments": ["放學後", "，", "我先做功課", "，", "然後看圖書", "。"]}),
        (2, {"emoji": "🌧️", "hint": "用「因為…所以…」組合成完整句子", "segments": ["因為", "今天下雨", "，", "所以我帶了", "雨傘", "。"]}),
        (2, {"emoji": "🐦", "hint": "小鳥在天空做緊咩呢？", "segments": ["可愛的小鳥", "在藍天上", "自由自在地", "飛翔", "。"]}),
        (2, {"emoji": "🧹", "hint": "星期日一家人點樣分工合作？", "segments": ["星期日", "，", "我和爸爸", "一起幫忙", "做家務", "。"]}),
        # Stage 3: Hard 6-7 segments compound sentences
        (3, {"emoji": "🚌", "hint": "搭校巴或巴士要注意咩禮貌？", "segments": ["我們", "排隊上巴士", "，", "遵守秩序", "，", "不會爭先恐後", "。"]}),
        (3, {"emoji": "🎨", "hint": "美勞堂畫咗一幅點樣嘅畫送俾邊個？", "segments": ["我在美勞堂", "用心地", "畫了一幅", "色彩繽紛的圖畫", "送給媽媽", "。"]}),
        (3, {"emoji": "🐶", "hint": "小狗見到主人返屋企有咩反應？", "segments": ["當我放學回家時", "，", "小狗便跑過來", "，", "高興地搖着尾巴", "。"]}),
        (3, {"emoji": "🌙", "hint": "夜晚瞓覺前會做咩溫馨嘅事？", "segments": ["每天睡覺前", "，", "媽媽都會在床邊", "給我講有趣的", "童話故事", "。"]}),
    ]
    for idx, (stage, payload) in enumerate(chinese_sentences, start=1):
        cur.execute(
            "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
            ("chinese_sentence", stage, json.dumps(payload, ensure_ascii=False), idx),
        )

    custom_math = [
        (1, {"question": "8 + 5 = ?", "answer": 13, "choices": [12, 13, 14, 15]}),
        (2, {"question": "3 × 4 = ?", "answer": 12, "choices": [10, 12, 14, 16], "hint_groups": [3, 4]}),
        (3, {"question": "7 × 8 = ?", "answer": 56, "choices": [48, 54, 56, 64], "hint_groups": [7, 8]}),
    ]
    for idx, (stage, payload) in enumerate(custom_math, start=1):
        cur.execute(
            "INSERT INTO game_questions (game_id, stage, prompt_json, sort_order) VALUES (?, ?, ?, ?)",
            ("math_monster", stage, json.dumps(payload, ensure_ascii=False), idx),
        )

    # 5. Seed Reward Shop Items
    rewards = [
        ("貼紙印章一張", "揀一張自己最鍾意嘅可愛卡通貼紙", "🌟", 40, -1, 1),
        ("睇卡通片 20 分鐘", "完成功課後輕鬆睇一集鍾意嘅動畫片", "📺", 80, -1, 2),
        ("美味小甜品／雪糕一杯", "週末獎勵食雪糕、布甸或生果乳酪一杯", "🍦", 120, -1, 3),
        ("自選新文具一件", "去文具店揀一枝新鉛筆、擦膠或靚靚筆記簿", "🖍️", 200, -1, 4),
        ("公園／遊樂場放電 1 小時", "週末去最鍾意嘅公園或兒童遊樂場玩個夠", "🎡", 300, -1, 5),
        ("自選圖書或桌上小遊戲", "同爸媽去書店揀一本故事書或益智桌遊", "🎲", 450, -1, 6),
    ]
    for r in rewards:
        cur.execute(
            "INSERT INTO rewards_shop (title, description, icon, coin_cost, stock, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
            r,
        )

    # 6. Seed Cumulative Grand Milestones
    milestones = [
        ("青銅小幼苗寶箱", "獲得「好學小幼苗」閃亮徽章 ＋ 額外 50 金幣大紅包！", "🌱", 80, 50, 1),
        ("白銀小勇士寶箱", "獲得「奇幻小勇士」徽章 ＋ 特別甜品大餐券 ＋ 100 金幣！", "🛡️", 220, 100, 2),
        ("黃金學霸寶箱", "獲得「黃金小學霸」皇冠 ＋ 週末家庭特別出遊（海洋館／科學館／野餐）＋ 200 金幣！", "👑", 500, 200, 3),
        ("鑽石傳奇超級大獎", "達成小一超級里程碑！實現一個心願禮物（主題樂園／心儀玩具）＋ 400 金幣！", "💎", 1000, 400, 4),
    ]
    for m in milestones:
        cur.execute(
            "INSERT INTO milestones (title, prize_desc, icon, target_stars, bonus_coins, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
            m,
        )

    # 7. Seed Global System Settings
    settings = {
        "academy_name": "🌈 小一奇幻學園",
        "welcome_banner": "歡迎來到小一奇幻學園！每日完成小任務，收集星星同金幣換大獎啦！✨",
        "bgm_default_on": True,
        "bgm_style": "relaxing_marimba",
        "tts_enabled": True,
        "show_pin_hint_on_login": True,
    }
    for k, v in settings.items():
        cur.execute(
            "INSERT INTO settings (key, value_json) VALUES (?, ?)",
            (k, json.dumps(v, ensure_ascii=False)),
        )
