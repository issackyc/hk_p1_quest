/**
 * Game 11: 🔢 數學科 · 天平數字怪獸 (Math Balance Monster)
 * Interactive tilting balance scale for equations & number comparisons!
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

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

export function mountMathBalanceGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(3, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const showVisualDots = cfg.show_visual_dots !== undefined ? Boolean(cfg.show_visual_dots) : difficulty === "easy";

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
  let answered = false;
  let lastCorrect = false;
  let selectedChoice = null;
  let tiltDeg = 0;
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#mb-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function computeInitialTilt(q) {
    if (q.mode === "compare") {
      if (Number(q.left_val) > Number(q.right_val)) return -11;
      if (Number(q.left_val) < Number(q.right_val)) return 11;
      return 0;
    }
    return -10; // Left side is heavier until '?' is filled
  }

  function initQuestion() {
    if (qIdx >= questions.length) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passNeed = Math.min(questions.length, Number(cfg.pass_correct || Math.ceil(questions.length * 0.6)));
      callbacks.onFinish({
        score,
        max_score: questions.length,
        passed: score >= passNeed,
        duration_sec: durationSec,
        mistakes,
      });
      return;
    }
    answered = false;
    lastCorrect = false;
    selectedChoice = null;
    tiltDeg = computeInitialTilt(questions[qIdx]);
    render();
  }

  function renderDots(n) {
    if (!showVisualDots || n <= 0 || n > 12) return "";
    return `<div class="mb-dots">${"●".repeat(n)}</div>`;
  }

  function handleAnswer(choiceVal, btnEl) {
    if (answered) return;
    answered = true;
    selectedChoice = String(choiceVal);
    const q = questions[qIdx];
    const isCorrect = selectedChoice === String(q.answer);
    lastCorrect = isCorrect;

    if (isCorrect) {
      score += 1;
      tiltDeg = q.mode === "compare" ? computeInitialTilt(q) : 0;
      playSfx("correct");
      combo.hit(btnEl || container, "+1 ⚖️");
    } else {
      tiltDeg = q.mode === "fill" ? 13 : -13;
      playSfx("wrong");
      combo.miss();
      mistakes.push({
        subject: "math",
        game_id: "math_balance",
        prompt: `${q.left_text} 與 ${q.right_text}`,
        expected: String(q.answer),
        given: selectedChoice,
        explain: q.explain || "",
      });
    }

    render();
    if (q.explain) {
      speakText(isCorrect ? `答啱喇！${q.explain}` : `唔緊要！${q.explain}`, "zh-HK");
    }
  }

  function render() {
    const q = questions[qIdx];
    const pct = Math.round((qIdx / questions.length) * 100);
    const isCompare = q.mode === "compare";
    const rightDisplay = isCompare
      ? q.right_text
      : answered
        ? String(q.right_text).replace("?", selectedChoice)
        : q.right_text;

    const choices = q.mode === "compare" ? [">", "=", "<"] : q.choices || [];

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="mb-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>⚖️ 天平數字怪獸 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${qIdx + 1} / ${questions.length} 題 · ✅ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="mb-timer">⏱️ 00:00</div>
        </div>

        <div class="mb-stage-card">
          <div class="mb-monster-row">
            <span class="mb-monster-avatar">${esc(q.monster || "👾")}</span>
            <div class="mb-prompt-bubble">
              ${isCompare ? "睇下天平兩邊邊邊重？揀出正確符號（＞、＝、＜）！" : "放上正確數字砝碼，令天平兩邊一樣重平衡！"}
            </div>
          </div>

          <div class="mb-scale-arena">
            <div class="mb-beam-wrap" style="transform: rotate(${tiltDeg}deg);">
              <div class="mb-pan mb-pan-left">
                <div class="mb-weight-box left">${esc(q.left_text)}</div>
                ${renderDots(Number(q.left_val))}
                <div class="mb-pan-tray"></div>
              </div>

              <div class="mb-beam-bar">
                <span class="mb-center-sign">${isCompare ? (answered ? esc(q.answer) : "❓") : "＝"}</span>
              </div>

              <div class="mb-pan mb-pan-right">
                <div class="mb-weight-box right ${answered ? (lastCorrect ? "balanced" : "off") : ""}">${esc(rightDisplay)}</div>
                ${isCompare ? renderDots(Number(q.right_val)) : ""}
                <div class="mb-pan-tray"></div>
              </div>
            </div>
            <div class="mb-fulcrum">▲</div>
            <div class="mb-base"></div>
          </div>

          ${
            answered
              ? `<div class="mb-feedback ${lastCorrect ? "ok" : "bad"}">
                   <strong>${lastCorrect ? "🎉 完美平衡！答啱晒！" : `💡 正確答案係「${esc(q.answer)}」`}</strong>
                   <div class="mb-explain">${esc(q.explain || "")}</div>
                   <button type="button" class="touch-btn primary" id="mb-next">${qIdx + 1 >= questions.length ? "🏁 睇成績" : "➡️ 下一題"}</button>
                 </div>`
              : `<div class="mb-choices-grid ${isCompare ? "compare-3" : ""}">
                   ${choices
                     .map(
                       (c) => `
                     <button type="button" class="mb-choice-btn" data-val="${esc(c)}">
                       ${isCompare ? `<span class="mb-sym">${esc(c)}</span>` : `⚖️ ${esc(c)}`}
                     </button>`
                     )
                     .join("")}
                 </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#mb-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelectorAll(".mb-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleAnswer(btn.dataset.val, btn));
    });

    container.querySelector("#mb-next")?.addEventListener("click", () => {
      playSfx("click");
      qIdx += 1;
      initQuestion();
    });
  }

  initQuestion();
}
