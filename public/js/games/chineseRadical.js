/**
 * Game 4: 🀄 中文科 · 部首魔法師 (Chinese Radical Wizard)
 * Touch-first radical & character synthesis game for HK Primary 1-3 students.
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

export function mountChineseRadicalGame(container, gamePayload, callbacks) {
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
  let locked = false;
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#cr-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function renderQuestion() {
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
    const isPickRadical = q.mode === "pick_radical";
    const correctVal = isPickRadical ? q.radical : q.part;
    const displayChar = q.display_target || q.target_char;
    const options = shuffle([correctVal, ...(q.distractors || ["口", "木", "日"]).slice(0, 3)]);
    const maskedWord = (q.word_example || displayChar).replace(displayChar, "＿");
    const spokenHint = `${q.word_example}，${q.radical_meaning}，揀邊一塊魔法部首卡好呢？`;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="cr-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-chinese">🀄 中文科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🪄 第 ${qIdx + 1}/${questions.length} 題</span>
            <span class="g-pill">⭐ 答啱 ${score} 題</span>
            <span class="g-pill" id="cr-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background: linear-gradient(180deg, #fff1f2 0%, #fef9c3 100%); border-color:#fda4af;">
          <div style="font-size:3.6rem; margin-bottom:6px;">${q.emoji || "🪄"}</div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap;">
            <span style="font-size:1.35rem; font-weight:900; color:#9f1239;">
              詞語提示：「${maskedWord}」（${q.radical_meaning}）
            </span>
            <button type="button" class="speak-mini-btn" id="cr-speak-btn" style="width:44px;height:44px;font-size:1.25rem;" title="廣東話讀提示">🔊</button>
          </div>

          <div class="radical-formula-row" id="cr-formula">
            <span class="formula-box ${isPickRadical ? "mystery" : ""}">${isPickRadical ? "？" : q.radical}</span>
            <span class="formula-op">＋</span>
            <span class="formula-box ${isPickRadical ? "" : "mystery"}">${isPickRadical ? q.part : "？"}</span>
            <span class="formula-op">＝</span>
            <span class="formula-result" id="cr-result-char">✨</span>
          </div>
        </div>

        <div style="text-align:center; font-size:1.05rem; font-weight:900; color:#475569; margin-bottom:14px;">
          👆 點選正確嘅${isPickRadical ? "「部首魔法石」" : "「部件魔法卡」"}合成完整漢字：
        </div>

        <div class="math-choices-grid" id="cr-choices"></div>
      </div>
    `;

    container.querySelector("#cr-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#cr-speak-btn").addEventListener("click", () => {
      speakText(spokenHint, "zh-HK");
    });

    const choicesGrid = container.querySelector("#cr-choices");
    combo.syncArena();
    options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "math-choice-btn";
      btn.style.fontSize = "2.2rem";
      btn.textContent = opt;
      btn.addEventListener("click", () => {
        if (locked) return;
        locked = true;
        const resEl = container.querySelector("#cr-result-char");

        if (opt === correctVal) {
          score++;
          btn.classList.add("correct");
          combo.hit(resEl || btn, "🪄 魔法合成！");
          if (resEl) {
            const rr = resEl.getBoundingClientRect();
            spawnTapBurst(rr.left + rr.width / 2, rr.top + rr.height / 2, 10, ["✨", "🌟", "🪄"]);
          }
          if (resEl) {
            resEl.textContent = displayChar;
            resEl.style.background = "#dcfce7";
            resEl.style.borderColor = "#22c55e";
          }
          speakText(`${q.word_example}，答啱啦！`, "zh-HK");
          setTimeout(() => {
            locked = false;
            qIdx++;
            renderQuestion();
          }, 1150);
        } else {
          btn.classList.add("wrong");
          combo.miss();
          playSfx("wrong");
          mistakes.push({
            prompt_text: `${q.radical} + ？ = ${displayChar}（${q.word_example}）`,
            correct_answer: String(correctVal),
            extra: { choices: options },
          });
          [...choicesGrid.children].forEach((b) => {
            if (b.textContent === correctVal) b.classList.add("correct");
          });
          if (resEl) resEl.textContent = displayChar;
          setTimeout(() => {
            locked = false;
            qIdx++;
            renderQuestion();
          }, 1450);
        }
      });
      choicesGrid.appendChild(btn);
    });
  }

  renderQuestion();
}
