/**
 * Game 13: 🔤 英文科 · Listening Bingo 聽音尋寶 (English Listening Bingo)
 * Listen to en-GB audio and tap matching cards on a 3x3 board to score BINGO lines!
 */

import { playSfx, speakText } from "../audio.js";
import { createComboTracker, spawnTapBurst } from "../fx.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

const BINGO_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function mountEnglishBingoGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const totalRounds = Math.max(1, Number(cfg.rounds || (difficulty === "easy" ? 1 : 2)));
  const callsPerRound = Math.min(9, Math.max(4, Number(cfg.calls_per_round || 6)));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const showWordLabel = cfg.show_word_label !== undefined ? Boolean(cfg.show_word_label) : difficulty !== "hard";

  let pool = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (difficulty === "hard") {
    const s3 = pool.filter((q) => (q.stage || 1) >= 3);
    if (s3.length >= 9) pool = s3;
    else pool = pool.sort((a, b) => (b.stage || 1) - (a.stage || 1));
  }
  pool = pool.map((q) => q.data);
  if (pool.length < 9) pool = (gamePayload.questions || []).map((q) => q.data);

  let roundIdx = 0;
  let board = [];
  let callQueue = [];
  let callIdx = 0;
  let stamped = new Set();
  let completedLines = new Set();
  let showHint = false;
  let bingoBanner = "";
  let firstTryClean = true;
  let score = 0;
  let maxScore = totalRounds * callsPerRound;
  let locked = false;
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#eb-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function startRound() {
    if (roundIdx >= totalRounds) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passNeed = Math.ceil(maxScore * 0.6);
      callbacks.onFinish({
        score,
        max_score: maxScore,
        passed: score >= passNeed,
        duration_sec: durationSec,
        mistakes,
      });
      return;
    }

    board = shuffle(pool).slice(0, 9);
    while (board.length < 9 && pool.length > 0) {
      board.push(pool[board.length % pool.length]);
    }
    callQueue = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, callsPerRound);
    callIdx = 0;
    stamped = new Set();
    completedLines = new Set();
    showHint = false;
    bingoBanner = "";
    firstTryClean = true;
    locked = false;

    render();
    speakCurrent();
  }

  function currentTargetIdx() {
    return callQueue[callIdx];
  }

  function speakCurrent() {
    const tIdx = currentTargetIdx();
    if (tIdx === undefined || !board[tIdx]) return;
    speakText(board[tIdx].speak_text || board[tIdx].word, "en-GB");
  }

  function handleCellTap(cellIdx, cellEl) {
    if (locked || stamped.has(cellIdx)) return;
    const tIdx = currentTargetIdx();
    const target = board[tIdx];
    const tapped = board[cellIdx];
    if (!target || !tapped) return;

    if (cellIdx === tIdx) {
      locked = true;
      stamped.add(cellIdx);
      if (firstTryClean) {
        score += 1;
      }
      playSfx("correct");
      combo.hit(cellEl || container, "⭐");

      // Check new Bingo lines
      let newBingo = false;
      BINGO_LINES.forEach((line, lIdx) => {
        if (!completedLines.has(lIdx) && line.every((i) => stamped.has(i))) {
          completedLines.add(lIdx);
          newBingo = true;
        }
      });

      if (newBingo) {
        bingoBanner = `🎉 BINGO! 連成 ${completedLines.size} 條線！`;
        playSfx("levelup");
        const rect = (cellEl || container).getBoundingClientRect();
        spawnTapBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, ["⭐", "🎉", "✨", "🏆"]);
      }

      render();

      setTimeout(() => {
        locked = false;
        bingoBanner = "";
        callIdx += 1;
        if (callIdx >= callQueue.length) {
          roundIdx += 1;
          startRound();
        } else {
          showHint = false;
          firstTryClean = true;
          render();
          speakCurrent();
        }
      }, newBingo ? 1100 : 650);
    } else {
      playSfx("wrong");
      combo.miss();
      cellEl?.classList.add("shake");
      setTimeout(() => cellEl?.classList.remove("shake"), 450);

      if (firstTryClean) {
        firstTryClean = false;
        mistakes.push({
          subject: "english",
          game_id: "english_bingo",
          prompt: target.speak_text || target.word,
          expected: `${target.word} (${target.hint_zh})`,
          given: `${tapped.word} (${tapped.hint_zh})`,
          explain: `${target.word} ＝ ${target.hint_zh}`,
        });
      }
      showHint = true;
      render();
      speakCurrent();
    }
  }

  function render() {
    const tIdx = currentTargetIdx();
    const target = board[tIdx] || {};
    const totalDone = roundIdx * callsPerRound + callIdx;
    const pct = Math.round((totalDone / Math.max(1, maxScore)) * 100);

    const highlightedCells = new Set();
    completedLines.forEach((lIdx) => {
      BINGO_LINES[lIdx].forEach((c) => highlightedCells.add(c));
    });

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="eb-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>🎯 Listening Bingo 聽音尋寶 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${roundIdx + 1}/${totalRounds} 局 · 第 ${Math.min(callIdx + 1, callsPerRound)}/${callsPerRound} 題 · ⭐ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="eb-timer">⏱️ 00:00</div>
        </div>

        <div class="eb-stage-card">
          <div class="eb-speaker-bar">
            <button type="button" class="eb-listen-btn" id="eb-listen">
              🔊 再聽一次英文 (Listen Again)
            </button>
            <div class="eb-bingo-count">🏆 Bingo 線數：<strong>${completedLines.size}</strong></div>
          </div>

          ${
            bingoBanner
              ? `<div class="eb-bingo-banner">${esc(bingoBanner)}</div>`
              : showHint
                ? `<div class="eb-hint-banner">💡 中文小提示：<strong>${esc(target.hint_zh || "")}</strong>（再聽一次搵搵看！）</div>`
                : `<div class="eb-hint-banner subtle">👂 留心聽英文發音，喺下面 3×3 圖卡點出正確目標！</div>`
          }

          <div class="eb-grid">
            ${board
              .map((cell, idx) => {
                const isStamped = stamped.has(idx);
                const isLine = highlightedCells.has(idx);
                return `
                  <button type="button" class="eb-cell ${isStamped ? "stamped" : ""} ${isLine ? "bingo-line" : ""}" data-idx="${idx}" ${isStamped ? "disabled" : ""}>
                    <div class="eb-cell-emoji">${esc(cell.emoji || "⭐")}</div>
                    ${showWordLabel || isStamped ? `<div class="eb-cell-word">${esc(cell.word)}</div>` : ""}
                    ${isStamped ? `<div class="eb-stamp-badge">⭐</div>` : ""}
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    container.querySelector("#eb-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#eb-listen")?.addEventListener("click", () => {
      playSfx("click");
      speakCurrent();
    });

    container.querySelectorAll(".eb-cell").forEach((btn) => {
      btn.addEventListener("click", () => handleCellTap(Number(btn.dataset.idx), btn));
    });
  }

  startRound();
}
