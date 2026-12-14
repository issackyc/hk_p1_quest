/**
 * Game 8: 🔤 英文科 · 英文作句小火車 (English Touch Sentence Train)
 * Touch-screen word-card sentence builder for HK Primary 1-3 students!
 * Features English TTS pronunciation on every word card + full sentence read-aloud + enforced hint counter.
 */

import { playSfx, playTrainChugSfx, speakText } from "../audio.js";
import { createComboTracker } from "../fx.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function joinEnglishSegments(segments) {
  let out = "";
  segments.forEach((seg, idx) => {
    const isPunct = /^[.,!?]$/.test(seg);
    if (idx === 0 || isPunct) out += seg;
    else out += " " + seg;
  });
  return out;
}

export function mountEnglishSentenceGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(2, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  let hintsRemaining = Number(cfg.max_hints ?? (difficulty === "easy" ? 99 : difficulty === "normal" ? 5 : 2));
  const autoSpeak = cfg.auto_speak_english !== false;

  let filteredRaw = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (filteredRaw.length < 3) filteredRaw = gamePayload.questions || [];
  if (difficulty === "hard") {
    filteredRaw = shuffle(filteredRaw).sort((a, b) => (b.stage || 1) - (a.stage || 1));
  } else {
    filteredRaw = shuffle(filteredRaw);
  }

  let pool = filteredRaw.map((q) => ({
    emoji: q.data.emoji || "🚂",
    hint: q.data.hint || "把英文單字卡排成完整句子！",
    segments: Array.isArray(q.data.segments) ? q.data.segments : ["I", "like", "apples", "."],
  }));

  if (pool.length === 0) {
    pool = [{ emoji: "🍎", hint: "我喜歡食蘋果。", segments: ["I", "like", "apples", "."] }];
  }

  const questions = pool.slice(0, Math.min(targetCount, pool.length));
  while (questions.length < targetCount) {
    questions.push(pool[questions.length % pool.length]);
  }

  let qIdx = 0;
  let correctCount = 0;
  let bankItems = [];
  let trainItems = [];
  let feedbackMsg = "";
  let feedbackOk = false;
  let locked = false;
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#es-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function initQuestion() {
    if (qIdx >= questions.length) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passNeed = Math.min(questions.length, Number(cfg.pass_correct || Math.ceil(questions.length * 0.6)));
      callbacks.onFinish({
        score: correctCount,
        max_score: questions.length,
        passed: correctCount >= passNeed,
        duration_sec: durationSec,
      });
      return;
    }

    const q = questions[qIdx];
    const indexed = q.segments.map((text, idx) => ({ id: `${qIdx}_${idx}`, text }));
    bankItems = shuffle(indexed);
    if (joinEnglishSegments(bankItems.map((x) => x.text)) === joinEnglishSegments(q.segments) && bankItems.length > 1) {
      bankItems.reverse();
    }
    trainItems = [];
    feedbackMsg = "";
    feedbackOk = false;
    locked = false;
    renderView();
  }

  function renderView() {
    const q = questions[qIdx];
    const hintLabel = hintsRemaining >= 50 ? "💡 提示下一個字" : `💡 提示下一個字 (${hintsRemaining})`;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="es-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-english">🔤 英文科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🚂 第 ${qIdx + 1}/${questions.length} 題</span>
            <span class="g-pill">⭐ 答啱 ${correctCount} 句</span>
            <span class="g-pill" id="es-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="sentence-prompt-card" style="background:#eff6ff; border-color:#93c5fd;">
          <div class="scene-emoji-big">${q.emoji}</div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; margin-top:6px; flex-wrap:wrap;">
            <h3 style="font-size:1.25rem; font-weight:900; color:#1e3a8a;">中文意思提示：${q.hint}</h3>
            <button type="button" class="speak-mini-btn" id="es-speak-zh" title="廣東話讀提示">🔊</button>
            <button type="button" class="mini-btn primary" id="es-speak-en" style="padding:6px 12px; font-size:0.88rem;">🎧 聽英文整句讀音</button>
          </div>
        </div>

        <div style="font-weight:900; font-size:1rem; color:#0369a1; margin-bottom:6px;">
          🚃 English Sentence Train（點選下方英文卡裝上火車，點車廂可退回）：
        </div>
        <div class="train-track-zone" id="es-train-zone">
          <span class="train-head">🚂</span>
        </div>

        <div style="font-weight:900; font-size:1rem; color:#475569; margin-bottom:6px;">
          🎫 Word Station（點選英文單字卡會讀出英文發音喔 🔊）：
        </div>
        <div class="word-bank-zone" id="es-bank-zone"></div>

        ${
          feedbackMsg
            ? `<div style="text-align:center; font-size:1.18rem; font-weight:900; margin-bottom:14px; padding:12px; border-radius:16px; background:${
                feedbackOk ? "#dcfce7; color:#15803d;" : "#fee2e2; color:#b91c1c;"
              }">${feedbackMsg}</div>`
            : ""
        }

        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <button type="button" class="chunky-btn btn-gray" id="es-reset-btn">🔄 重新排過</button>
          <button type="button" class="chunky-btn ${hintsRemaining > 0 ? "btn-sunny" : "btn-gray"}" id="es-clue-btn" ${hintsRemaining > 0 ? "" : "disabled"}>
            ${hintLabel}
          </button>
          <button type="button" class="chunky-btn btn-green" id="es-check-btn">✅ 開動小火車檢查！</button>
        </div>
      </div>
    `;

    container.querySelector("#es-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#es-speak-zh").addEventListener("click", () => {
      speakText(q.hint, "zh-HK");
    });

    container.querySelector("#es-speak-en").addEventListener("click", () => {
      speakText(joinEnglishSegments(q.segments), "en-GB");
    });

    const trainZone = container.querySelector("#es-train-zone");
    if (trainItems.length === 0) {
      const ph = document.createElement("span");
      ph.style.color = "#64748b";
      ph.style.fontWeight = "700";
      ph.textContent = "👈 點選下面嘅英文單字卡放上火車啦！";
      trainZone.appendChild(ph);
    } else {
      trainItems.forEach((item, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "word-carriage";
        chip.textContent = item.text;
        chip.addEventListener("click", () => {
          if (locked) return;
          playSfx("tap");
          trainItems.splice(idx, 1);
          bankItems.push(item);
          feedbackMsg = "";
          renderView();
        });
        trainZone.appendChild(chip);
      });
    }

    const bankZone = container.querySelector("#es-bank-zone");
    combo.syncArena();
    bankItems.forEach((item, idx) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "word-bank-tile";
      tile.textContent = item.text;
      tile.addEventListener("click", () => {
        if (locked) return;
        playSfx("tap");
        if (autoSpeak && !/^[.,!?]$/.test(item.text)) {
          speakText(item.text, "en-GB");
        }
        bankItems.splice(idx, 1);
        trainItems.push(item);
        feedbackMsg = "";
        renderView();
      });
      bankZone.appendChild(tile);
    });

    container.querySelector("#es-reset-btn").addEventListener("click", () => {
      if (locked) return;
      playSfx("tap");
      bankItems.push(...trainItems);
      trainItems = [];
      feedbackMsg = "";
      renderView();
    });

    container.querySelector("#es-clue-btn").addEventListener("click", () => {
      if (locked || hintsRemaining <= 0) return;
      playSfx("tap");
      hintsRemaining--;
      let matchLen = 0;
      while (matchLen < trainItems.length && trainItems[matchLen].text === q.segments[matchLen]) {
        matchLen++;
      }
      if (matchLen < trainItems.length) {
        bankItems.push(...trainItems.splice(matchLen));
      }
      if (matchLen < q.segments.length) {
        const needed = q.segments[matchLen];
        const bIdx = bankItems.findIndex((b) => b.text === needed);
        if (bIdx >= 0) {
          trainItems.push(...bankItems.splice(bIdx, 1));
        }
      }
      feedbackMsg = "💡 小幫手幫你放好咗下一個英文單字卡啦！";
      feedbackOk = true;
      renderView();
    });

    container.querySelector("#es-check-btn").addEventListener("click", () => {
      if (locked) return;
      if (bankItems.length > 0) {
        playSfx("wrong");
        feedbackMsg = "⚠️ 月台仲有英文單字卡未放上火車喔！";
        feedbackOk = false;
        renderView();
        return;
      }

      const userSent = joinEnglishSegments(trainItems.map((x) => x.text));
      const targetSent = joinEnglishSegments(q.segments);

      if (userSent === targetSent) {
        locked = true;
        correctCount++;
        playTrainChugSfx();
        combo.hit(trainZone, "🚂 All aboard!");
        feedbackMsg = `🎉 Awesome! "${targetSent}" 嗚嗚～小火車出發！`;
        feedbackOk = true;
        renderView();
        const tz = container.querySelector("#es-train-zone");
        if (tz) tz.classList.add("train-depart");
        if (autoSpeak) speakText(targetSent, "en-GB");
        setTimeout(() => {
          qIdx++;
          initQuestion();
        }, 1800);
      } else {
        combo.miss();
        playSfx("wrong");
        feedbackMsg = "🤔 英文語序差少少呀，留意大楷開頭同句號位置，點選車廂調位再試！";
        feedbackOk = false;
        renderView();
      }
    });
  }

  initQuestion();
}
