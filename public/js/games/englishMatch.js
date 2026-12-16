/**
 * Game 2: 英文單字消消樂 (English Vocabulary Bubble Match)
 * Supports multi-tier difficulty (Easy 4 pairs / Normal 6 pairs / Hard 8 pairs + vocabulary tier filtering)!
 */

import { playSfx, speakText } from "../audio.js";
import { createComboTracker } from "../fx.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function mountEnglishMatchGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const totalRounds = Math.max(1, Number(cfg.rounds || 3));
  const pairsPerRound = Math.max(3, Number(cfg.pairs_per_round || 6));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const autoSpeak = cfg.auto_speak_english !== false;

  let rawQuestions = (gamePayload.questions || [])
    .filter((q) => (q.stage || 1) <= maxStage)
    .map((q, idx) => ({
      pairId: q.id || idx + 1,
      stage: q.stage || 1,
      word: q.data.word || "apple",
      meaning: q.data.meaning || "蘋果",
      emoji: q.data.emoji || "🍎",
    }));

  if (difficulty === "hard") {
    rawQuestions = shuffle(rawQuestions).sort((a, b) => b.stage - a.stage);
  }

  // If filtered tier has too few words, fall back to full list
  if (rawQuestions.length < pairsPerRound && (gamePayload.questions || []).length >= pairsPerRound) {
    rawQuestions = (gamePayload.questions || []).map((q, idx) => ({
      pairId: q.id || idx + 1,
      stage: q.stage || 1,
      word: q.data.word || "apple",
      meaning: q.data.meaning || "蘋果",
      emoji: q.data.emoji || "🍎",
    }));
  }

  if (rawQuestions.length < 4) {
    rawQuestions.push(
      { pairId: 901, stage: 1, word: "apple", meaning: "蘋果", emoji: "🍎" },
      { pairId: 902, stage: 1, word: "cat", meaning: "貓仔", emoji: "🐱" },
      { pairId: 903, stage: 1, word: "dog", meaning: "小狗", emoji: "🐶" },
      { pairId: 904, stage: 1, word: "book", meaning: "書本", emoji: "📕" }
    );
  }

  // For hard difficulty, prioritize advanced stage 2-3 words first
  const orderedSource =
    difficulty === "hard"
      ? shuffle(rawQuestions).sort((a, b) => b.stage - a.stage)
      : shuffle(rawQuestions);

  const roundPools = [];
  for (let r = 0; r < totalRounds; r++) {
    const picked = [];
    const usedWords = new Set();
    for (let i = 0; i < orderedSource.length && picked.length < pairsPerRound; i++) {
      const cand = orderedSource[(r * pairsPerRound + i) % orderedSource.length];
      if (!usedWords.has(cand.word)) {
        usedWords.add(cand.word);
        picked.push(cand);
      }
    }
    while (picked.length < pairsPerRound) {
      picked.push(orderedSource[picked.length % orderedSource.length]);
    }
    roundPools.push(picked);
  }

  let currentRound = 0;
  let totalMatchedPairs = 0;
  const targetTotalPairs = totalRounds * pairsPerRound;
  let selectedTile = null;
  let busy = false;
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#em-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    el.textContent = `⏱️ ${m}:${s}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function renderRound() {
    if (currentRound >= totalRounds) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      callbacks.onFinish({
        score: totalMatchedPairs,
        max_score: targetTotalPairs,
        passed: true,
        duration_sec: durationSec,
      });
      return;
    }

    const pairs = roundPools[currentRound];
    let roundMatched = 0;
    selectedTile = null;

    const tilesData = [];
    pairs.forEach((p, idx) => {
      const uniqueKey = `${currentRound}_${idx}_${p.word}`;
      tilesData.push({
        key: uniqueKey,
        side: "word",
        word: p.word,
        label: p.word,
        emoji: "🔊",
      });
      tilesData.push({
        key: uniqueKey,
        side: "meaning",
        word: p.word,
        label: p.meaning,
        emoji: p.emoji,
      });
    });

    const shuffledTiles = shuffle(tilesData);

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="em-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-english">🔤 英文科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🫧 第 ${currentRound + 1}/${totalRounds} 關</span>
            <span class="g-pill" id="em-pair-progress">已消除 0/${pairs.length} 對</span>
            <span class="g-pill" id="em-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div style="text-align:center; margin-bottom:10px;">
          <h3 style="font-size:1.35rem; font-weight:900; color:#1e3a8a;">
            👆 點選「英文生字卡」同對應嘅「圖案中文卡」配對消除！
          </h3>
          <p style="font-size:0.95rem; color:#64748b; font-weight:700; margin-top:4px;">
            點選藍色英文卡仲可以聽英文標準發音喔 🔊
          </p>
        </div>

        <div class="match-board-grid" id="em-grid"></div>
      </div>
    `;

    container.querySelector("#em-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    const grid = container.querySelector("#em-grid");
    combo.syncArena();
    shuffledTiles.forEach((tData) => {
      const tileEl = document.createElement("button");
      tileEl.type = "button";
      tileEl.className = `match-tile ${tData.side === "word" ? "word-tile" : "meaning-tile"}`;
      if (tData.side === "word") {
        tileEl.innerHTML = `
          <span style="font-size:0.85rem; opacity:0.75;">🔊 English</span>
          <span>${tData.label}</span>
        `;
      } else {
        tileEl.innerHTML = `
          <span class="tile-emoji">${tData.emoji}</span>
          <span>${tData.label}</span>
        `;
      }

      tileEl.addEventListener("click", () => {
        if (busy || tileEl.classList.contains("matched")) return;

        if (tData.side === "word" && autoSpeak) {
          speakText(tData.word, "en-GB");
        } else {
          playSfx("tap");
        }

        if (!selectedTile) {
          selectedTile = { el: tileEl, data: tData };
          tileEl.classList.add("selected");
          return;
        }

        if (selectedTile.el === tileEl) {
          tileEl.classList.remove("selected");
          selectedTile = null;
          return;
        }

        const prev = selectedTile;
        selectedTile = null;
        tileEl.classList.add("selected");

        if (prev.data.key === tData.key && prev.data.side !== tData.side) {
          busy = true;
          combo.hit(tileEl, "✨ 配對成功！");
          setTimeout(() => {
            prev.el.classList.remove("selected");
            tileEl.classList.remove("selected");
            prev.el.classList.add("matched");
            tileEl.classList.add("matched");
            roundMatched++;
            totalMatchedPairs++;
            const progEl = container.querySelector("#em-pair-progress");
            if (progEl) progEl.textContent = `已消除 ${roundMatched}/${pairs.length} 對`;
            busy = false;

            if (roundMatched >= pairs.length) {
              setTimeout(() => {
                currentRound++;
                renderRound();
              }, 550);
            }
          }, 260);
        } else {
          busy = true;
          combo.miss();
          playSfx("wrong");
          prev.el.classList.add("mismatch");
          tileEl.classList.add("mismatch");
          setTimeout(() => {
            prev.el.classList.remove("selected", "mismatch");
            tileEl.classList.remove("selected", "mismatch");
            busy = false;
          }, 520);
        }
      });

      grid.appendChild(tileEl);
    });
  }

  renderRound();
}
