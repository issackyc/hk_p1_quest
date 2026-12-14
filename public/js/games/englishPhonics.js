/**
 * Game 5: 🔤 英文科 · Phonics 拼字小火箭 (Phonics Spelling Rocket)
 * Touch-first listening & phonics letter-block spelling game (zero keyboard typing required!).
 */

import { playSfx, speakRandomPraise, speakText } from "../audio.js";
import { createComboTracker, spawnTapBurst } from "../fx.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function mountEnglishPhonicsGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(3, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const showPhonics = cfg.show_phonics_hint !== false;
  let hintsRemaining = Number(cfg.max_hints ?? (difficulty === "easy" ? 99 : difficulty === "normal" ? 5 : 2));

  let filtered = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (filtered.length < 3) filtered = gamePayload.questions || [];
  if (difficulty === "hard") {
    filtered = shuffle(filtered).sort((a, b) => (b.stage || 1) - (a.stage || 1));
  } else {
    filtered = shuffle(filtered);
  }

  const questions = filtered.slice(0, Math.min(targetCount, filtered.length)).map((q) => q.data);
  while (questions.length < targetCount && filtered.length > 0) {
    questions.push(filtered[questions.length % filtered.length].data);
  }

  let qIdx = 0;
  let score = 0;
  let bankTiles = [];
  let placedTiles = [];
  let feedbackMsg = "";
  let feedbackOk = false;
  let locked = false;
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#ep-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function loadWord() {
    if (qIdx >= questions.length) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passNeed = Math.min(questions.length, Number(cfg.pass_correct || Math.ceil(questions.length * 0.6)));
      callbacks.onFinish({
        score,
        max_score: questions.length,
        passed: score >= passNeed,
        duration_sec: durationSec,
      });
      return;
    }

    const q = questions[qIdx];
    const chunks = Array.isArray(q.chunks) && q.chunks.length > 0 ? q.chunks : q.word.split("");
    const indexed = chunks.map((ch, idx) => ({ id: `${qIdx}_${idx}`, text: ch }));
    bankTiles = shuffle(indexed);
    if (bankTiles.map((x) => x.text).join("") === q.word && bankTiles.length > 1) {
      bankTiles.reverse();
    }
    placedTiles = [];
    feedbackMsg = "";
    feedbackOk = false;
    locked = false;
    renderStage();
    setTimeout(() => speakText(q.word, "en-GB"), 250);
  }

  function renderStage() {
    const q = questions[qIdx];
    const hintLabel = hintsRemaining >= 50 ? "💡 提示下一個字母" : `💡 提示下一個字母 (${hintsRemaining})`;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="ep-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-english">🔤 英文科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🚀 第 ${qIdx + 1}/${questions.length} 題</span>
            <span class="g-pill">⭐ 拼啱 ${score} 字</span>
            <span class="g-pill" id="ep-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background: linear-gradient(180deg, #eff6ff 0%, #e0f2fe 100%); border-color:#93c5fd;">
          <div style="font-size:4rem; margin-bottom:4px;" id="ep-emoji">${q.emoji || "🚀"}</div>
          <div style="font-size:1.35rem; font-weight:900; color:#1e3a8a; margin-bottom:10px;">
            中文意思：${q.meaning}
          </div>
          <button type="button" class="chunky-btn btn-primary" id="ep-speak-btn" style="min-height:54px;">
            🔊 再聽一次英文發音
          </button>
          ${
            showPhonics && q.phonics
              ? `<div style="margin-top:10px; font-size:0.98rem; font-weight:800; color:#0369a1;">
                   🎵 Phonics 拼音提示：<code>${q.phonics}</code>
                 </div>`
              : ""
          }
          <div class="rocket-altitude-bar">
            <span>🌍 發射台</span>
            <span class="rocket-mover" style="transform: translateX(${Math.round((score / Math.max(1, questions.length)) * 120 - 60)}px) rotate(45deg);">🚀</span>
            <span>🌌 太空</span>
          </div>
        </div>

        <div style="font-weight:900; font-size:1rem; color:#1d4ed8; margin-bottom:6px; text-align:center;">
          🚀 火箭燃料槽（點選下方字母積木拼出單字，點已放入字母可退回）：
        </div>
        <div class="train-track-zone" id="ep-slots" style="justify-content:center;"></div>

        <div class="word-bank-zone" id="ep-bank"></div>

        ${
          feedbackMsg
            ? `<div style="text-align:center; font-size:1.18rem; font-weight:900; margin-bottom:14px; padding:12px; border-radius:16px; background:${
                feedbackOk ? "#dcfce7; color:#15803d;" : "#fee2e2; color:#b91c1c;"
              }">${feedbackMsg}</div>`
            : ""
        }

        <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
          <button type="button" class="chunky-btn btn-gray" id="ep-clear-btn">🔄 清除重拼</button>
          <button type="button" class="chunky-btn ${hintsRemaining > 0 ? "btn-sunny" : "btn-gray"}" id="ep-hint-btn" ${hintsRemaining > 0 ? "" : "disabled"}>
            ${hintLabel}
          </button>
          <button type="button" class="chunky-btn btn-green" id="ep-check-btn">🚀 點火發射檢查！</button>
        </div>
      </div>
    `;

    container.querySelector("#ep-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#ep-speak-btn").addEventListener("click", () => {
      speakText(q.word, "en-GB");
    });

    const slotsEl = container.querySelector("#ep-slots");
    if (placedTiles.length === 0) {
      slotsEl.innerHTML = `<span style="color:#64748b; font-weight:800;">👇 點選下面嘅字母積木放上嚟啦！</span>`;
    } else {
      placedTiles.forEach((item, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "word-carriage";
        chip.style.minWidth = "64px";
        chip.style.justifyContent = "center";
        chip.style.fontSize = "1.75rem";
        chip.textContent = item.text;
        chip.addEventListener("click", () => {
          if (locked) return;
          playSfx("tap");
          placedTiles.splice(idx, 1);
          bankTiles.push(item);
          feedbackMsg = "";
          renderStage();
        });
        slotsEl.appendChild(chip);
      });
    }

    const bankEl = container.querySelector("#ep-bank");
    combo.syncArena();
    bankTiles.forEach((item, idx) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "word-bank-tile";
      tile.style.minWidth = "68px";
      tile.style.minHeight = "68px";
      tile.style.fontSize = "1.75rem";
      tile.textContent = item.text;
      tile.addEventListener("click", () => {
        if (locked) return;
        playSfx("tap");
        bankTiles.splice(idx, 1);
        placedTiles.push(item);
        feedbackMsg = "";
        renderStage();
      });
      bankEl.appendChild(tile);
    });

    container.querySelector("#ep-clear-btn").addEventListener("click", () => {
      if (locked) return;
      playSfx("tap");
      bankTiles.push(...placedTiles);
      placedTiles = [];
      feedbackMsg = "";
      renderStage();
    });

    container.querySelector("#ep-hint-btn").addEventListener("click", () => {
      if (locked || hintsRemaining <= 0) return;
      playSfx("tap");
      hintsRemaining--;
      const targetChunks = Array.isArray(q.chunks) && q.chunks.length > 0 ? q.chunks : q.word.split("");
      let okLen = 0;
      while (okLen < placedTiles.length && placedTiles[okLen].text === targetChunks[okLen]) {
        okLen++;
      }
      if (okLen < placedTiles.length) {
        bankTiles.push(...placedTiles.splice(okLen));
      }
      if (okLen < targetChunks.length) {
        const need = targetChunks[okLen];
        const bIdx = bankTiles.findIndex((b) => b.text === need);
        if (bIdx >= 0) {
          placedTiles.push(...bankTiles.splice(bIdx, 1));
        }
      }
      feedbackMsg = "💡 幫你放好咗下一個字母積木啦！";
      feedbackOk = true;
      renderStage();
    });

    container.querySelector("#ep-check-btn").addEventListener("click", () => {
      if (locked) return;
      if (bankTiles.length > 0) {
        playSfx("wrong");
        feedbackMsg = "⚠️ 仲有字母積木未放上去喔！";
        feedbackOk = false;
        renderStage();
        return;
      }

      const spelled = placedTiles.map((x) => x.text).join("").toLowerCase();
      if (spelled === q.word.toLowerCase()) {
        locked = true;
        score++;
        const emojiEl = container.querySelector("#ep-emoji");
        combo.hit(emojiEl, "🚀 火箭升空！");
        if (emojiEl) {
          const r = emojiEl.getBoundingClientRect();
          spawnTapBurst(r.left + r.width / 2, r.top + r.height / 2, 10, ["🚀", "🔥", "⭐", "✨"]);
        }
        feedbackMsg = `🚀 發射成功！"${q.word}" (${q.meaning}) 拼啱啦！`;
        feedbackOk = true;
        renderStage();
        speakText(q.word, "en-GB");
        setTimeout(() => speakRandomPraise("en-GB"), 700);
        setTimeout(() => {
          qIdx++;
          loadWord();
        }, 1550);
      } else {
        combo.miss();
        playSfx("wrong");
        feedbackMsg = "🤔 拼字順序差少少呀，點選上面嘅字母可以調位再試！";
        feedbackOk = false;
        renderStage();
      }
    });
  }

  loadWord();
}
