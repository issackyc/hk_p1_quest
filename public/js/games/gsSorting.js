/**
 * Game 16: 🌍 常識科 · 分類小超人 (Super Sorting Hero)
 * Fast-paced touch sorting into themed baskets across health, science & HK recycling!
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

export function mountGsSortingGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(4, Number(cfg.questions_count || 10));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));

  let filtered = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (filtered.length < 4) filtered = gamePayload.questions || [];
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
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#gs-sort-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function initCard() {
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
    render();
  }

  function handleBinTap(binKey, btnEl) {
    if (answered) return;
    answered = true;
    const q = questions[qIdx];
    const isCorrect = binKey === q.answer_bin;
    lastCorrect = isCorrect;
    const expectedBin = (q.bins || []).find((b) => b.key === q.answer_bin);
    const givenBin = (q.bins || []).find((b) => b.key === binKey);

    if (isCorrect) {
      score += 1;
      playSfx("correct");
      combo.hit(btnEl || container, "+1 ♻️");
      if (btnEl) {
        const rect = btnEl.getBoundingClientRect();
        spawnTapBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 10, ["⭐", "✨", q.emoji || "🌟"]);
      }
      render();
      speakText(`答啱喇！${q.explain}`, "zh-HK");
    } else {
      playSfx("wrong");
      combo.miss();
      mistakes.push({
        subject: "gs",
        game_id: "gs_sorting",
        prompt: `[${q.theme_title}] ${q.item}`,
        expected: expectedBin ? expectedBin.label : q.answer_bin,
        given: givenBin ? givenBin.label : binKey,
        explain: q.explain || "",
      });
      render();
      speakText(`唔緊要！${q.explain}`, "zh-HK");
    }
  }

  function render() {
    const q = questions[qIdx];
    const bins = q.bins || [];
    const pct = Math.round((qIdx / questions.length) * 100);
    const expectedBin = bins.find((b) => b.key === q.answer_bin);

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="gs-sort-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>♻️ 分類小超人 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${qIdx + 1} / ${questions.length} 張卡 · ✅ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="gs-sort-timer">⏱️ 00:00</div>
        </div>

        <div class="gs-sort-stage">
          <div class="gs-sort-theme">${esc(q.theme_title || "分類挑戰")}</div>

          <div class="gs-sort-card">
            <div class="gs-sort-emoji">${esc(q.emoji || "📦")}</div>
            <div class="gs-sort-item">${esc(q.item)}</div>
            <div class="gs-sort-sub">👇 應該放入邊一個分類籃子？</div>
          </div>

          ${
            answered
              ? `<div class="mb-feedback ${lastCorrect ? "ok" : "bad"}">
                   <strong>${lastCorrect ? "🎉 分類超人！完全正確！" : `💡 應該放入「${esc(expectedBin ? expectedBin.label : q.answer_bin)}」`}</strong>
                   <div class="mb-explain">${esc(q.explain || "")}</div>
                   <button type="button" class="touch-btn primary" id="gs-sort-next">${qIdx + 1 >= questions.length ? "🏁 睇成績" : "➡️ 下一張卡"}</button>
                 </div>`
              : `<div class="gs-sort-bins cols-${bins.length}">
                   ${bins
                     .map(
                       (b) => `
                     <button type="button" class="gs-sort-bin-btn bin-${esc(b.key)}" data-bin="${esc(b.key)}">
                       ${esc(b.label)}
                     </button>`
                     )
                     .join("")}
                 </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#gs-sort-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });
    container.querySelectorAll(".gs-sort-bin-btn").forEach((btn) => {
      btn.addEventListener("click", () => handleBinTap(btn.dataset.bin, btn));
    });
    container.querySelector("#gs-sort-next")?.addEventListener("click", () => {
      playSfx("click");
      qIdx += 1;
      initCard();
    });
  }

  initCard();
}
