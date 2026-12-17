/**
 * Game 12: 🔢 數學科 · 魔法時鐘小達人 (Magic Clock Master)
 * Interactive SVG analog clock where kids spin hands or read exact time!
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

function fmtTime(h, m) {
  const hh = ((h - 1 + 12) % 12) + 1;
  return `${String(hh).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function renderClockSvg(h, m) {
  const hourAngle = ((h % 12) + m / 60) * 30;
  const minAngle = m * 6;

  let ticks = "";
  for (let i = 0; i < 60; i++) {
    const isMajor = i % 5 === 0;
    const angle = i * 6;
    ticks += `<line x1="110" y1="${isMajor ? 14 : 17}" x2="110" y2="23" stroke="${isMajor ? "#334155" : "#94a3b8"}" stroke-width="${isMajor ? 3 : 1.5}" stroke-linecap="round" transform="rotate(${angle} 110 110)" />`;
  }

  let nums = "";
  for (let n = 1; n <= 12; n++) {
    const rad = ((n * 30 - 90) * Math.PI) / 180;
    const x = 110 + Math.cos(rad) * 74;
    const y = 110 + Math.sin(rad) * 74 + 6;
    nums += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="17" font-weight="900" fill="#1e293b">${n}</text>`;
  }

  return `
    <svg class="mc-clock-svg" viewBox="0 0 220 220" aria-label="模擬時鐘">
      <circle cx="110" cy="110" r="102" fill="#ffffff" stroke="#fbbf24" stroke-width="10" />
      <circle cx="110" cy="110" r="95" fill="#fffbeb" stroke="#f59e0b" stroke-width="2" />
      ${ticks}
      ${nums}
      <!-- Hour Hand (Blue, Short) -->
      <line x1="110" y1="110" x2="110" y2="58" stroke="#2563eb" stroke-width="8" stroke-linecap="round"
            style="transform-origin: 110px 110px; transform: rotate(${hourAngle}deg); transition: transform 0.25s cubic-bezier(.34,1.56,.64,1);" />
      <!-- Minute Hand (Red, Long) -->
      <line x1="110" y1="110" x2="110" y2="34" stroke="#ef4444" stroke-width="5" stroke-linecap="round"
            style="transform-origin: 110px 110px; transform: rotate(${minAngle}deg); transition: transform 0.25s cubic-bezier(.34,1.56,.64,1);" />
      <circle cx="110" cy="110" r="8" fill="#1e293b" stroke="#fbbf24" stroke-width="3" />
    </svg>
  `;
}

export function mountMathClockGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(3, Number(cfg.questions_count || 8));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const showDigitalHelper = cfg.show_digital_helper !== undefined ? Boolean(cfg.show_digital_helper) : difficulty === "easy";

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
  let curH = 12;
  let curM = 0;
  let currentChoices = [];
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#mc-timer");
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
    const q = questions[qIdx];
    answered = false;
    lastCorrect = false;
    if (q.mode === "set_clock") {
      curH = Number(q.start_h || 12);
      curM = Number(q.start_m || 0);
    } else {
      curH = Number(q.target_h || 12);
      curM = Number(q.target_m || 0);
      currentChoices = shuffle(q.choices || []);
    }
    render();
    speakText(q.prompt, "zh-HK");
  }

  function adjustTime(deltaH, deltaM) {
    if (answered) return;
    playSfx("click");
    let totalM = (curH % 12) * 60 + curM + deltaH * 60 + deltaM;
    while (totalM < 0) totalM += 720;
    totalM = totalM % 720;
    curH = Math.floor(totalM / 60) || 12;
    curM = totalM % 60;
    render();
  }

  function submitSetClock(btnEl) {
    if (answered) return;
    answered = true;
    const q = questions[qIdx];
    const targetStr = fmtTime(Number(q.target_h), Number(q.target_m));
    const userStr = fmtTime(curH, curM);
    const isCorrect = userStr === targetStr;
    lastCorrect = isCorrect;

    if (isCorrect) {
      score += 1;
      playSfx("correct");
      combo.hit(btnEl || container, "+1 🕐");
    } else {
      playSfx("wrong");
      combo.miss();
      mistakes.push({
        subject: "math",
        game_id: "math_clock",
        prompt: q.prompt,
        expected: targetStr,
        given: userStr,
        explain: q.explain || "",
      });
      // Snap clock to target so child sees correct position
      curH = Number(q.target_h);
      curM = Number(q.target_m);
    }

    render();
    speakText(isCorrect ? `好叻呀！${q.explain}` : `正確係 ${targetStr}！${q.explain}`, "zh-HK");
  }

  function submitReadChoice(choiceVal, btnEl) {
    if (answered) return;
    answered = true;
    const q = questions[qIdx];
    const isCorrect = String(choiceVal) === String(q.answer);
    lastCorrect = isCorrect;

    if (isCorrect) {
      score += 1;
      playSfx("correct");
      combo.hit(btnEl || container, "+1 🕐");
    } else {
      playSfx("wrong");
      combo.miss();
      mistakes.push({
        subject: "math",
        game_id: "math_clock",
        prompt: q.prompt,
        expected: String(q.answer),
        given: String(choiceVal),
        explain: q.explain || "",
      });
    }

    render();
    speakText(isCorrect ? `答啱喇！${q.explain}` : `唔緊要！${q.explain}`, "zh-HK");
  }

  function render() {
    const q = questions[qIdx];
    const pct = Math.round((qIdx / questions.length) * 100);
    const isSetMode = q.mode === "set_clock";
    const targetStr = fmtTime(Number(q.target_h), Number(q.target_m));
    const curStr = fmtTime(curH, curM);

    let stepBtns = "";
    if (difficulty === "easy") {
      stepBtns = `
        <button type="button" class="mc-adj-btn" data-dh="-1" data-dm="0">⏪ -1 小時</button>
        <button type="button" class="mc-adj-btn" data-dh="1" data-dm="0">⏩ +1 小時</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="30">🕒 +30 分鐘</button>
      `;
    } else if (difficulty === "normal") {
      stepBtns = `
        <button type="button" class="mc-adj-btn" data-dh="-1" data-dm="0">-1 小時</button>
        <button type="button" class="mc-adj-btn" data-dh="1" data-dm="0">+1 小時</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="-5">-5 分鐘</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="5">+5 分鐘</button>
      `;
    } else {
      stepBtns = `
        <button type="button" class="mc-adj-btn" data-dh="-1" data-dm="0">-1 時</button>
        <button type="button" class="mc-adj-btn" data-dh="1" data-dm="0">+1 時</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="-5">-5 分</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="5">+5 分</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="-1">-1 分</button>
        <button type="button" class="mc-adj-btn min" data-dh="0" data-dm="1">+1 分</button>
      `;
    }

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="mc-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>🕐 魔法時鐘小達人 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${qIdx + 1} / ${questions.length} 題 · ✅ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="mc-timer">⏱️ 00:00</div>
        </div>

        <div class="mc-stage-card">
          <div class="mc-prompt-row">
            <span class="mc-emoji">${esc(q.emoji || "⏰")}</span>
            <div class="mc-prompt-text">${esc(q.prompt)}</div>
            <button type="button" class="mini-btn" id="mc-speak">🔊 讀題</button>
          </div>

          <div class="mc-clock-area">
            ${renderClockSvg(curH, curM)}
            <div class="mc-legend">
              <span class="mc-leg-h">🔵 短針＝時</span>
              <span class="mc-leg-m">🔴 長針＝分</span>
            </div>
            ${
              isSetMode && (showDigitalHelper || answered)
                ? `<div class="mc-digital-pill">${answered ? `正確時間：${targetStr}` : `目前：${curStr}`}</div>`
                : ""
            }
          </div>

          ${
            answered
              ? `<div class="mb-feedback ${lastCorrect ? "ok" : "bad"}">
                   <strong>${lastCorrect ? "🎉 撥鐘小達人！完全準確！" : `💡 正確時間係「${esc(isSetMode ? targetStr : q.answer)}」`}</strong>
                   <div class="mb-explain">${esc(q.explain || "")}</div>
                   <button type="button" class="touch-btn primary" id="mc-next">${qIdx + 1 >= questions.length ? "🏁 睇成績" : "➡️ 下一題"}</button>
                 </div>`
              : isSetMode
                ? `<div class="mc-controls-box">
                     <div class="mc-adj-row">${stepBtns}</div>
                     <button type="button" class="touch-btn success mc-submit-btn" id="mc-submit">✅ 確定撥好時間！</button>
                   </div>`
                : `<div class="mc-read-choices">
                     ${currentChoices
                       .map(
                         (c) => `<button type="button" class="mc-choice-btn" data-val="${esc(c)}">🕒 ${esc(c)}</button>`
                       )
                       .join("")}
                   </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#mc-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#mc-speak")?.addEventListener("click", () => {
      speakText(q.prompt, "zh-HK");
    });

    container.querySelectorAll(".mc-adj-btn").forEach((btn) => {
      btn.addEventListener("click", () => adjustTime(Number(btn.dataset.dh || 0), Number(btn.dataset.dm || 0)));
    });

    container.querySelector("#mc-submit")?.addEventListener("click", (e) => submitSetClock(e.currentTarget));

    container.querySelectorAll(".mc-choice-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => submitReadChoice(btn.dataset.val, e.currentTarget));
    });

    container.querySelector("#mc-next")?.addEventListener("click", () => {
      playSfx("click");
      qIdx += 1;
      initQuestion();
    });
  }

  initQuestion();
}
