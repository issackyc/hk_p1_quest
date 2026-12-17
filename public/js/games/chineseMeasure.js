/**
 * Game 15: 🀄 中文科 · 量詞泡泡龍 (Measure Word Pop Bubbles)
 * Pop floating colorful bubbles to master HK P1-P3 Chinese measure words!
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

const BUBBLE_COLORS = ["cm-b-blue", "cm-b-pink", "cm-b-amber", "cm-b-emerald"];

export function mountChineseMeasureGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(3, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));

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
  let currentChoices = [];
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#cm-timer");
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
    currentChoices = shuffle(questions[qIdx].choices || []);
    render();
  }

  function handleBubbleTap(val, btnEl) {
    if (answered) return;
    answered = true;
    const q = questions[qIdx];
    const isCorrect = val === q.answer;
    lastCorrect = isCorrect;
    const fullPhrase = `${q.prefix}${q.answer}${q.noun}`;

    if (isCorrect) {
      score += 1;
      playSfx("correct");
      combo.hit(btnEl || container, `🎈 ${fullPhrase}`);
      if (btnEl) {
        const rect = btnEl.getBoundingClientRect();
        spawnTapBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 12, ["🎈", "✨", "⭐"]);
      }
    } else {
      playSfx("wrong");
      combo.miss();
      mistakes.push({
        subject: "chinese",
        game_id: "chinese_measure",
        prompt: `${q.prefix} ( ? ) ${q.noun}`,
        expected: q.answer,
        given: val,
        explain: q.explain || fullPhrase,
      });
    }

    render();
    speakText(isCorrect ? `${fullPhrase}！答啱喇！` : `正確係「${fullPhrase}」！`, "zh-HK");
  }

  function render() {
    const q = questions[qIdx];
    const pct = Math.round((qIdx / questions.length) * 100);
    const slotText = answered ? q.answer : "❓";

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="cm-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>🎈 量詞泡泡龍 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${qIdx + 1} / ${questions.length} 題 · ✅ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="cm-timer">⏱️ 00:00</div>
        </div>

        <div class="cm-stage-card">
          <div class="cm-prompt-box">
            <div class="cm-emoji">${esc(q.emoji || "🎈")}</div>
            <div class="cm-phrase">
              <span>${esc(q.prefix)}</span>
              <span class="cm-blank ${answered ? (lastCorrect ? "ok" : "fix") : ""}">${esc(slotText)}</span>
              <span>${esc(q.noun)}</span>
            </div>
            <div class="cm-sub">👆 戳破啱嘅量詞彩色泡泡！</div>
          </div>

          ${
            answered
              ? `<div class="mb-feedback ${lastCorrect ? "ok" : "bad"}">
                   <strong>${lastCorrect ? `🎉 太棒了！${esc(q.prefix + q.answer + q.noun)}！` : `💡 正確係「${esc(q.prefix + q.answer + q.noun)}」`}</strong>
                   <div class="mb-explain">${esc(q.explain || "")}</div>
                   <button type="button" class="touch-btn primary" id="cm-next">${qIdx + 1 >= questions.length ? "🏁 睇成績" : "➡️ 下一題"}</button>
                 </div>`
              : `<div class="cm-bubbles-arena">
                   ${currentChoices
                     .map(
                       (c, i) => `
                     <button type="button" class="cm-bubble-btn ${BUBBLE_COLORS[i % BUBBLE_COLORS.length]}" style="animation-delay:${i * 0.25}s;" data-val="${esc(c)}">
                       ${esc(c)}
                     </button>`
                     )
                     .join("")}
                 </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#cm-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });
    container.querySelectorAll(".cm-bubble-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleBubbleTap(btn.dataset.val, btn));
    });
    container.querySelector("#cm-next")?.addEventListener("click", () => {
      playSfx("click");
      qIdx += 1;
      initQuestion();
    });
  }

  initQuestion();
}
