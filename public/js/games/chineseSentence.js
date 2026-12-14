/**
 * Game 3: 中文作句小火車 (Chinese Touch Sentence Builder)
 * Supports multi-tier difficulty (Easy short sentences / Normal / Hard compound sentences & hint limits)!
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

export function mountChineseSentenceGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(2, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  let hintsRemaining = Number(cfg.max_hints ?? (difficulty === "easy" ? 99 : difficulty === "normal" ? 5 : 2));
  const autoSpeak = cfg.auto_speak_cantonese !== false;

  let filteredRaw = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (filteredRaw.length < 3) {
    filteredRaw = gamePayload.questions || [];
  }

  // On hard difficulty, prioritize richer stage 2-3 sentences first
  if (difficulty === "hard") {
    filteredRaw = shuffle(filteredRaw).sort((a, b) => (b.stage || 1) - (a.stage || 1));
  } else {
    filteredRaw = shuffle(filteredRaw);
  }

  let pool = filteredRaw.map((q) => ({
    emoji: q.data.emoji || "🚂",
    hint: q.data.hint || "把詞語卡排成通順完整嘅句子！",
    segments: Array.isArray(q.data.segments) ? q.data.segments : ["我", "愛", "看圖書", "。"],
  }));

  if (pool.length === 0) {
    pool = [
      { emoji: "🌅", hint: "早上起身嘅好習慣", segments: ["我", "每天早上", "都會", "自己刷牙", "。"] },
      { emoji: "🏞️", hint: "在公園做咩呢？", segments: ["妹妹", "和我", "在公園裏", "開心地", "玩耍", "。"] },
    ];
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
    const el = container.querySelector("#cs-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    el.textContent = `⏱️ ${m}:${s}`;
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
    if (bankItems.map((x) => x.text).join("") === q.segments.join("") && bankItems.length > 1) {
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
    const hintLabel = hintsRemaining >= 50 ? "💡 提示下一個詞" : `💡 提示下一個詞 (${hintsRemaining})`;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="cs-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-chinese">🀄 中文科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🚂 第 ${qIdx + 1}/${questions.length} 題</span>
            <span class="g-pill">⭐ 答啱 ${correctCount} 句</span>
            <span class="g-pill" id="cs-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="sentence-prompt-card">
          <div class="scene-emoji-big">${q.emoji}</div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; margin-top:6px;">
            <h3 style="font-size:1.25rem; font-weight:900; color:#92400e;">情境提示：${q.hint}</h3>
            <button type="button" class="speak-mini-btn" id="cs-speak-hint" title="廣東話讀提示">🔊</button>
          </div>
        </div>

        <div style="font-weight:900; font-size:1rem; color:#0369a1; margin-bottom:6px;">
          🚃 句子小火車（點選下方詞語卡裝上車廂，點選車廂可放回）：
        </div>
        <div class="train-track-zone" id="cs-train-zone">
          <span class="train-head">🚂</span>
        </div>

        <div style="font-weight:900; font-size:1rem; color:#475569; margin-bottom:6px;">
          🎫 詞語月台（請按順序點選詞語卡）：
        </div>
        <div class="word-bank-zone" id="cs-bank-zone"></div>

        ${
          feedbackMsg
            ? `<div style="text-align:center; font-size:1.18rem; font-weight:900; margin-bottom:14px; padding:12px; border-radius:16px; background:${
                feedbackOk ? "#dcfce7; color:#15803d;" : "#fee2e2; color:#b91c1c;"
              }">${feedbackMsg}</div>`
            : ""
        }

        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <button type="button" class="chunky-btn btn-gray" id="cs-reset-btn">🔄 重新排過</button>
          <button type="button" class="chunky-btn ${hintsRemaining > 0 ? "btn-sunny" : "btn-gray"}" id="cs-clue-btn" ${hintsRemaining > 0 ? "" : "disabled"}>
            ${hintLabel}
          </button>
          <button type="button" class="chunky-btn btn-green" id="cs-check-btn">✅ 開動小火車檢查！</button>
        </div>
      </div>
    `;

    container.querySelector("#cs-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#cs-speak-hint").addEventListener("click", () => {
      speakText(q.hint, "zh-HK");
    });

    const trainZone = container.querySelector("#cs-train-zone");
    if (trainItems.length === 0) {
      const ph = document.createElement("span");
      ph.style.color = "#64748b";
      ph.style.fontWeight = "700";
      ph.textContent = "👈 點選下面嘅詞語卡放上火車啦！";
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

    const bankZone = container.querySelector("#cs-bank-zone");
    combo.syncArena();
    bankItems.forEach((item, idx) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "word-bank-tile";
      tile.textContent = item.text;
      tile.addEventListener("click", () => {
        if (locked) return;
        playSfx("tap");
        if (autoSpeak && item.text.length >= 1 && item.text !== "，" && item.text !== "。") {
          speakText(item.text, "zh-HK");
        }
        bankItems.splice(idx, 1);
        trainItems.push(item);
        feedbackMsg = "";
        renderView();
      });
      bankZone.appendChild(tile);
    });

    container.querySelector("#cs-reset-btn").addEventListener("click", () => {
      if (locked) return;
      playSfx("tap");
      bankItems.push(...trainItems);
      trainItems = [];
      feedbackMsg = "";
      renderView();
    });

    const clueBtn = container.querySelector("#cs-clue-btn");
    if (clueBtn) {
      clueBtn.addEventListener("click", () => {
        if (locked || hintsRemaining <= 0) return;
        playSfx("tap");
        hintsRemaining--;
        let matchLen = 0;
        while (matchLen < trainItems.length && trainItems[matchLen].text === q.segments[matchLen]) {
          matchLen++;
        }
        if (matchLen < trainItems.length) {
          const removed = trainItems.splice(matchLen);
          bankItems.push(...removed);
        }
        if (matchLen < q.segments.length) {
          const neededText = q.segments[matchLen];
          const bIdx = bankItems.findIndex((b) => b.text === neededText);
          if (bIdx >= 0) {
            const [picked] = bankItems.splice(bIdx, 1);
            trainItems.push(picked);
          }
        }
        feedbackMsg = "💡 小幫手幫你放好咗下一個詞語卡啦！";
        feedbackOk = true;
        renderView();
      });
    }

    container.querySelector("#cs-check-btn").addEventListener("click", () => {
      if (locked) return;
      if (bankItems.length > 0) {
        playSfx("wrong");
        feedbackMsg = "⚠️ 月台仲有詞語卡未放上火車喎！試吓擺埋上去先！";
        feedbackOk = false;
        renderView();
        return;
      }

      const userSentence = trainItems.map((x) => x.text).join("");
      const targetSentence = q.segments.join("");

      if (userSentence === targetSentence) {
        locked = true;
        correctCount++;
        playTrainChugSfx();
        combo.hit(trainZone, "🚂 嗚嗚～出發！");
        feedbackMsg = `🎉 答啱啦！「${targetSentence}」嗚嗚～小火車出發！`;
        feedbackOk = true;
        renderView();
        const tz = container.querySelector("#cs-train-zone");
        if (tz) tz.classList.add("train-depart");
        if (autoSpeak) speakText(targetSentence, "zh-HK");

        setTimeout(() => {
          qIdx++;
          initQuestion();
        }, 1700);
      } else {
        combo.miss();
        playSfx("wrong");
        feedbackMsg = "🤔 句子順序好似有啲怪怪哋，點選車廂調轉位置再試一次啦！";
        feedbackOk = false;
        renderView();
      }
    });
  }

  initQuestion();
}
