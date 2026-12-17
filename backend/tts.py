"""
Neural TTS Engine with permanent local MP3 cache using edge-tts.
- Cantonese (zh-HK): zh-HK-HiuGaaiNeural at -5% rate
- British English (en-GB): en-GB-SoniaNeural at -10% rate
Falls back gracefully (returns None) if offline or synthesis fails.
"""

import asyncio
import hashlib
import os
import re
import threading
from typing import Optional, Tuple

try:
    import edge_tts
except ImportError:
    edge_tts = None

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TTS_CACHE_DIR = os.path.join(BASE_DIR, "data", "tts_cache")

VOICE_PROFILES = {
    "zh": ("zh-HK-HiuGaaiNeural", "+25%"),
    "en": ("en-GB-SoniaNeural", "+0%"),
}

_locks_guard = threading.Lock()
_key_locks: dict = {}


def _get_lock(key: str) -> threading.Lock:
    with _locks_guard:
        if key not in _key_locks:
            _key_locks[key] = threading.Lock()
        return _key_locks[key]


def resolve_voice_profile(lang: str) -> Tuple[str, str]:
    norm = (lang or "zh-HK").strip().lower()
    if norm.startswith("en"):
        return VOICE_PROFILES["en"]
    return VOICE_PROFILES["zh"]


def _cache_path(text: str, voice: str, rate: str) -> Tuple[str, str]:
    key = hashlib.sha256(f"{voice}|{rate}|{text}".encode("utf-8")).hexdigest()
    return key, os.path.join(TTS_CACHE_DIR, f"{key}.mp3")


async def _synth_async(text: str, voice: str, rate: str, tmp_path: str) -> None:
    comm = edge_tts.Communicate(text, voice, rate=rate)
    await asyncio.wait_for(comm.save(tmp_path), timeout=10.0)


_EMOJI_RE = re.compile(
    "["
    "\U0001F000-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U00002300-\U000023FF"
    "\U00002B00-\U00002BFF"
    "\uFE0E\uFE0F\u200D\u20E3"
    "]+",
    flags=re.UNICODE,
)


def strip_emojis(text: str) -> str:
    cleaned = _EMOJI_RE.sub("", text or "")
    return re.sub(r"\s{2,}", " ", cleaned).strip()


def get_tts_mp3(text: str, lang: str = "zh-HK") -> Optional[bytes]:
    clean = strip_emojis(text)
    if not clean or len(clean) > 400:
        return None
    if edge_tts is None:
        return None

    os.makedirs(TTS_CACHE_DIR, exist_ok=True)
    voice, rate = resolve_voice_profile(lang)
    key, path = _cache_path(clean, voice, rate)

    if os.path.isfile(path) and os.path.getsize(path) > 0:
        with open(path, "rb") as f:
            return f.read()

    lock = _get_lock(key)
    with lock:
        if os.path.isfile(path) and os.path.getsize(path) > 0:
            with open(path, "rb") as f:
                return f.read()
        tmp_path = f"{path}.{threading.get_ident()}.tmp"
        try:
            asyncio.run(_synth_async(clean, voice, rate, tmp_path))
            if os.path.isfile(tmp_path) and os.path.getsize(tmp_path) > 0:
                os.replace(tmp_path, path)
                with open(path, "rb") as f:
                    return f.read()
        except Exception:
            try:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
            except Exception:
                pass
            return None
    return None
