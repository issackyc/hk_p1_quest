/**
 * Cozy Relaxing Music-Box / Marimba BGM, Gentle SFX & Cantonese/English TTS Engine
 * Uses pure Web Audio API & Web Speech API — zero external audio files required!
 */

let audioCtx = null;
let bgmPlaying = false;
let bgmTimer = null;
let bgmStep = 0;
let ttsEnabled = true;

function ensureCtx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) audioCtx = new AC();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// Gentle Pentatonic Lullaby-Adventure Progression (C Major Pentatonic warm marimba)
// Frequencies in Hz: C4=261.63, D4=293.66, E4=329.63, G4=392.00, A4=440.00, C5=523.25, D5=587.33, E5=659.25, G5=783.99
const MELODY_NOTES = [
  523.25, 659.25, 587.33, 523.25, 440.00, 392.00, 440.00, 523.25,
  587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.00, 392.00,
  329.63, 392.00, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00,
  329.63, 293.66, 329.63, 392.00, 440.00, 392.00, 523.25, null
];

const BASS_NOTES = [
  261.63, null, null, null, 220.00, null, null, null,
  174.61, null, null, null, 196.00, null, null, null,
  261.63, null, null, null, 220.00, null, null, null,
  174.61, null, null, null, 196.00, null, 261.63, null
];

function playSoftPluck(freq, duration = 0.55, volume = 0.045, type = "sine") {
  const ctx = ensureCtx();
  if (!ctx || !freq) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1400, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function startBgm() {
  if (bgmPlaying) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  bgmPlaying = true;
  bgmTimer = setInterval(() => {
    if (!bgmPlaying) return;
    const mNote = MELODY_NOTES[bgmStep % MELODY_NOTES.length];
    const bNote = BASS_NOTES[bgmStep % BASS_NOTES.length];
    if (mNote) playSoftPluck(mNote, 0.65, 0.042, "sine");
    if (bNote) playSoftPluck(bNote, 1.1, 0.028, "triangle");
    bgmStep++;
  }, 430);
}

export function stopBgm() {
  bgmPlaying = false;
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function toggleBgm() {
  if (bgmPlaying) stopBgm();
  else startBgm();
  return bgmPlaying;
}

export function isBgmPlaying() {
  return bgmPlaying;
}

// Gentle Kid-Friendly Sound Effects
export function playSfx(kind) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (kind === "tap") {
    playSoftPluck(660, 0.12, 0.07, "sine");
  } else if (kind === "correct") {
    playSoftPluck(523.25, 0.16, 0.11, "triangle");
    setTimeout(() => playSoftPluck(659.25, 0.16, 0.11, "triangle"), 75);
    setTimeout(() => playSoftPluck(783.99, 0.3, 0.12, "triangle"), 150);
  } else if (kind === "wrong") {
    playSoftPluck(311.13, 0.18, 0.09, "sine");
    setTimeout(() => playSoftPluck(261.63, 0.25, 0.09, "sine"), 110);
  } else if (kind === "fanfare") {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      setTimeout(() => playSoftPluck(f, idx === 3 ? 0.65 : 0.2, 0.13, "triangle"), idx * 105);
    });
  } else if (kind === "laser") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }
}

// Cantonese (zh-HK) & English (en-GB / en-US) SpeechSynthesis Helper
let ttsAudio = null;
let ttsSpeakSeq = 0;
let ttsUnlocked = false;

function ensureTtsAudio() {
  if (!ttsAudio) {
    ttsAudio = new Audio();
    ttsAudio.preload = "auto";
  }
  return ttsAudio;
}

if (typeof window !== "undefined") {
  const unlockAudioOnce = () => {
    if (ttsUnlocked) return;
    ttsUnlocked = true;
    try {
      ensureCtx();
      const a = ensureTtsAudio();
      // Silent 1-frame WAV unlock for iOS/iPadOS Safari
      a.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      const p = a.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch {}
  };
  window.addEventListener("pointerdown", unlockAudioOnce, { once: true, passive: true });
  window.addEventListener("touchstart", unlockAudioOnce, { once: true, passive: true });
}

export function setTtsEnabled(flag) {
  ttsEnabled = Boolean(flag);
  if (!ttsEnabled) {
    ttsSpeakSeq++;
    if (ttsAudio) {
      try { ttsAudio.pause(); } catch {}
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  }
}

export function isTtsEnabled() {
  return ttsEnabled;
}

function pickBestVoice(voices, patterns) {
  for (const pat of patterns) {
    const matches = voices.filter((v) => pat.test(v.lang));
    if (matches.length > 0) {
      return (
        matches.find((v) => /enhanced|premium|natural|neural|google|siri/i.test(v.name)) ||
        matches[0]
      );
    }
  }
  return null;
}

function stripEmojis(text) {
  return String(text || "")
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F\u200D\u20E3]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function speakWebSpeechFallback(text, lang = "zh-HK", options = {}) {
  const clean = stripEmojis(text);
  if (!ttsEnabled || !clean || !("speechSynthesis" in window)) {
    if (typeof options.onEnd === "function") options.onEnd();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(clean);
    const voices = window.speechSynthesis.getVoices() || [];
    const speedScale = Number(options.playbackRate) || 1.0;

    if (lang.startsWith("zh")) {
      const hkVoice = pickBestVoice(voices, [/zh[-_]HK|yue/i, /zh[-_]TW/i, /^zh/i]);
      if (hkVoice) utter.voice = hkVoice;
      utter.lang = hkVoice ? hkVoice.lang : "zh-HK";
      utter.rate = 1.25 * speedScale;
    } else {
      const enVoice = pickBestVoice(voices, [/en[-_]GB/i, /en[-_]US/i, /^en/i]);
      if (enVoice) utter.voice = enVoice;
      utter.lang = enVoice ? enVoice.lang : "en-GB";
      utter.rate = 0.96 * speedScale;
    }

    utter.pitch = 1.02;
    if (typeof options.onEnd === "function") {
      utter.onend = () => options.onEnd();
    }
    if (typeof options.onError === "function") {
      utter.onerror = (e) => options.onError(e);
    }
    window.speechSynthesis.speak(utter);
  } catch (err) {
    if (typeof options.onError === "function") options.onError(err);
  }
}

export function stopSpeaking() {
  ttsSpeakSeq++;
  if (ttsAudio) {
    try {
      ttsAudio.onended = null;
      ttsAudio.onerror = null;
      ttsAudio.pause();
    } catch {}
  }
  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
}

export function speakTextWithCallbacks(text, lang = "zh-HK", options = {}) {
  const clean = stripEmojis(text);
  if (!ttsEnabled || !clean) {
    if (typeof options.onEnd === "function") options.onEnd();
    return;
  }
  const seq = ++ttsSpeakSeq;
  const speedScale = Number(options.playbackRate) || 1.0;

  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }

  try {
    const a = ensureTtsAudio();
    try {
      a.onended = null;
      a.onerror = null;
      a.pause();
    } catch {}
    a.onended = () => {
      if (seq === ttsSpeakSeq && typeof options.onEnd === "function") {
        options.onEnd();
      }
    };
    a.onerror = () => {
      if (seq === ttsSpeakSeq) speakWebSpeechFallback(clean, lang, options);
    };
    a.src = `/api/tts?text=${encodeURIComponent(clean)}&lang=${encodeURIComponent(lang)}&v=3`;
    a.playbackRate = speedScale;
    const playPromise = a.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((err) => {
        if (seq !== ttsSpeakSeq) return;
        if (err && err.name === "AbortError") return;
        speakWebSpeechFallback(clean, lang, options);
      });
    }
  } catch {
    speakWebSpeechFallback(clean, lang, options);
  }
}

export function speakText(text, lang = "zh-HK") {
  speakTextWithCallbacks(text, lang, { playbackRate: 1.0 });
}

// Ascending Pentatonic Combo Chimes (C5 -> D5 -> E5 -> G5 -> A5 -> C6 -> D6 -> E6)
const COMBO_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

export function playComboSfx(comboCount = 1) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const idx = Math.min(COMBO_SCALE.length - 1, Math.max(0, comboCount - 1));
  const baseFreq = COMBO_SCALE[idx];
  playSoftPluck(baseFreq, 0.22, 0.12, "triangle");
  setTimeout(() => playSoftPluck(baseFreq * 1.25, 0.32, 0.11, "sine"), 80);
}

export function playCoinFlySfx() {
  const ctx = ensureCtx();
  if (!ctx) return;
  [987.77, 1318.51, 1567.98].forEach((freq, i) => {
    setTimeout(() => playSoftPluck(freq, 0.18, 0.08, "sine"), i * 75);
  });
}

export function playTrainChugSfx() {
  const ctx = ensureCtx();
  if (!ctx) return;
  // Cute two-tone train whistle
  playSoftPluck(587.33, 0.22, 0.1, "triangle");
  setTimeout(() => playSoftPluck(783.99, 0.38, 0.11, "triangle"), 160);
}

const ZH_PRAISE_POOL = [
  "你好犀利呀！",
  "滿分表現，繼續加油！",
  "太叻啦！小天才！",
  "好嘢，答啱晒！",
  "超級棒，佩服你！",
];

const EN_PRAISE_POOL = [
  "Awesome job!",
  "Superstar!",
  "Well done!",
  "Fantastic!",
  "You are amazing!",
];

export function speakRandomPraise(lang = "zh-HK") {
  const pool = lang.startsWith("zh") ? ZH_PRAISE_POOL : EN_PRAISE_POOL;
  const phrase = pool[Math.floor(Math.random() * pool.length)];
  speakText(phrase, lang);
}
