/**
 * Game 1: 九九乘法／小一算術打怪獸 (Math Monster Battle)
 * Supports multi-tier difficulty (Easy / Normal / Hard) configured per user & Admin presets!
 */

import { playSfx, speakText } from "../audio.js";
import { createComboTracker, spawnFloatingText, spawnMagicBeam } from "../fx.js";

const BOSSES = [
  { name: "果凍史萊姆小怪", emoji: "👾", bg: "linear-gradient(180deg, #ede9fe 0%, #dbeafe 100%)" },
  { name: "火焰噴噴龍", emoji: "🐲", bg: "linear-gradient(180deg, #ffedd5 0%, #fef3c7 100%)" },
  { name: "星際鋼鐵魔王", emoji: "🤖", bg: "linear-gradient(180deg, #fce7f3 0%, #e0e7ff 100%)" },
];

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildChoices(correct, step = 1) {
  const set = new Set([correct]);
  const offsets = [-3, -2, -1, 1, 2, 3, 4, -4, 5].map((n) => n * step);
  for (const off of shuffle(offsets)) {
    const cand = correct + off;
    if (cand >= 0 && !set.has(cand)) set.add(cand);
    if (set.size >= 4) break;
  }
  while (set.size < 4) {
    set.add(correct + set.size + 1);
  }
  return shuffle([...set]);
}

function generateMathProblem(mode, stageIdx, difficulty) {
  let effectiveMode = mode || "multiplication";
  if (effectiveMode === "mixed") {
    effectiveMode = Math.random() < 0.58 ? "multiplication" : "p1_add_sub";
  }

  if (effectiveMode === "p1_add_sub") {
    const isAdd = Math.random() < 0.55;
    let a, b, ans;
    const hardBoost = difficulty === "hard" ? 15 : difficulty === "easy" ? 0 : 6;
    if (stageIdx === 0) {
      a = randInt(2, 8 + hardBoost);
      b = randInt(1, 6 + Math.floor(hardBoost / 2));
    } else if (stageIdx === 1) {
      a = randInt(6, 13 + hardBoost);
      b = randInt(3, 9 + Math.floor(hardBoost / 2));
    } else {
      a = randInt(10, 22 + hardBoost);
      b = randInt(4, 14 + Math.floor(hardBoost / 2));
    }
    if (isAdd) {
      ans = a + b;
      return {
        question: `${a} + ${b} = ?`,
        spoken: `${a} 加 ${b} 等於幾多呀？`,
        answer: ans,
        choices: buildChoices(ans, 1),
        visualHint: `💡 數數看：先有 ${a} 粒星，再加多 ${b} 粒星（${"⭐".repeat(Math.min(a, 10))}${a > 10 ? "…" : ""} ＋ ${"🌟".repeat(Math.min(b, 10))}）`,
      };
    } else {
      const big = Math.max(a, b) + randInt(2, 6);
      const small = Math.min(a, b);
      ans = big - small;
      return {
        question: `${big} - ${small} = ?`,
        spoken: `${big} 減 ${small} 等於幾多呀？`,
        answer: ans,
        choices: buildChoices(ans, 1),
        visualHint: `💡 想一想：由 ${big} 倒數減走 ${small}，或者「${small} 加幾多會等於 ${big}」？`,
      };
    }
  }

  if (difficulty === "hard" && (effectiveMode === "mixed" || effectiveMode === "double_digit_mult" || effectiveMode === "multiplication")) {
    // 雙位數相乘 (2-digit x 2-digit multiplication)
    const a = randInt(11, 25);
    const b = randInt(11, 25);
    const ans = a * b;
    const bTens = Math.floor(b / 10) * 10;
    const bOnes = b % 10;
    return {
      question: `${a} × ${b} = ?`,
      spoken: `${a} 乘 ${b} 等於幾多呀？`,
      answer: ans,
      choices: buildChoices(ans, 10),
      visualHint: `💡 分拆小秘訣：把 ${b} 拆成 ${bTens} + ${bOnes}，先計 ${a} × ${bTens} = ${a * bTens}，再計 ${a} × ${bOnes} = ${a * bOnes}，最後加埋一齊！`,
    };
  }

  if (difficulty === "normal" && effectiveMode === "multiplication" && (stageIdx >= 1 || Math.random() < 0.5)) {
    // 中階難度：3 個數相乘 (3-number multiplication)
    const a = randInt(2, 5);
    const b = randInt(2, 5);
    const c = randInt(2, 6);
    const ans = a * b * c;
    return {
      question: `${a} × ${b} × ${c} = ?`,
      spoken: `${a} 乘 ${b} 再乘 ${c} 等於幾多呀？`,
      answer: ans,
      choices: buildChoices(ans, 2),
      visualHint: `💡 逐步計：先計前面 ${a} × ${b} = ${a * b}，再用 ${a * b} × ${c}！`,
    };
  }

  let a, b;
  if (effectiveMode === "easy_mult") {
    const pool = [2, 3, 4, 5, 10];
    a = pool[randInt(0, pool.length - 1)];
    b = randInt(1, 9);
  } else {
    if (difficulty === "hard") {
      a = randInt(4, 9);
      b = randInt(4, 9);
    } else if (stageIdx === 0) {
      const pool = [2, 3, 5];
      a = pool[randInt(0, pool.length - 1)];
      b = randInt(2, 7);
    } else if (stageIdx === 1) {
      const pool = [3, 4, 6, 7];
      a = pool[randInt(0, pool.length - 1)];
      b = randInt(2, 9);
    } else {
      a = randInt(4, 9);
      b = randInt(3, 9);
    }
  }
  const ans = a * b;
  const groupIcons = [];
  if (a <= 6 && b <= 6) {
    for (let g = 0; g < a; g++) {
      groupIcons.push("🍎".repeat(b));
    }
  }
  const hintStr =
    groupIcons.length > 0
      ? `💡 圖解九因歌：${a} 組蘋果，每組有 ${b} 個 👉 ${groupIcons.join(" ｜ ")}`
      : `💡 提示：${a} × ${b} 即係「${a} 個 ${b} 加埋一齊」（可以先想 ${a} × ${b - 1} = ${a * (b - 1)}，再加 ${a}！）`;

  return {
    question: `${a} × ${b} = ?`,
    spoken: `${a} 乘 ${b} 等於幾多呀？`,
    answer: ans,
    choices: buildChoices(ans, a <= 3 ? 1 : 2),
    visualHint: hintStr,
  };
}

export function mountMathMonsterGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const stagesCount = Math.max(1, Number(cfg.stages || 3));
  const perStage = Math.max(2, Number(cfg.questions_per_stage || 5));
  const totalQuestions = stagesCount * perStage;
  const mode = cfg.mode || "multiplication";
  const allowHint = cfg.show_visual_hint !== false;

  const tierMaxStage = difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3;
  const customList = (gamePayload.questions || [])
    .filter((q) => (q.stage || 1) <= tierMaxStage)
    .map((q) => ({
      question: q.data.question,
      spoken: String(q.data.question).replace("×", "乘").replace("+", "加").replace("-", "減").replace("?", "幾多"),
      answer: Number(q.data.answer),
      choices: Array.isArray(q.data.choices) ? shuffle(q.data.choices.map(Number)) : buildChoices(Number(q.data.answer)),
      visualHint: q.data.hint_groups
        ? `💡 圖解：${q.data.hint_groups[0]} 組，每組 ${q.data.hint_groups[1]} 個！`
        : "💡 慢慢心算，你可以㗎！",
    }));

  const problemQueue = [];
  for (let s = 0; s < stagesCount; s++) {
    for (let i = 0; i < perStage; i++) {
      if (customList.length > 0 && i === 0) {
        problemQueue.push({ ...customList.shift(), stageIdx: s });
      } else {
        problemQueue.push({ ...generateMathProblem(mode, s, difficulty), stageIdx: s });
      }
    }
  }

  let currentIdx = 0;
  let score = 0;
  let hintOpen = false;
  let locked = false;
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#mm-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    el.textContent = `⏱️ ${m}:${s}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function renderBattle() {
    if (currentIdx >= totalQuestions) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passAccuracy = Number(cfg.pass_accuracy || 0.6);
      const passed = score / totalQuestions >= passAccuracy;
      callbacks.onFinish({
        score,
        max_score: totalQuestions,
        passed,
        duration_sec: durationSec,
        mistakes,
      });
      return;
    }

    const prob = problemQueue[currentIdx];
    const stageIdx = Math.min(BOSSES.length - 1, prob.stageIdx);
    const boss = BOSSES[stageIdx];
    const stageHitInWave = currentIdx % perStage;
    const hpPercent = Math.max(0, Math.round(((perStage - stageHitInWave) / perStage) * 100));

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="mm-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-math">🔢 數學科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">⚔️ 第 ${prob.stageIdx + 1}/${stagesCount} 關</span>
            <span class="g-pill">題目 ${currentIdx + 1}/${totalQuestions}</span>
            <span class="g-pill">⭐ 答啱 ${score} 題</span>
            <span class="g-pill" id="mm-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background: ${boss.bg};">
          <div style="font-weight:900; font-size:1.15rem; color:#312e81; margin-bottom:4px;">
            ${boss.name}（血量 ${perStage - stageHitInWave}/${perStage}）
          </div>
          <div class="monster-sprite" id="mm-sprite">${boss.emoji}</div>
          <div class="hp-bar-wrap">
            <div class="hp-bar-inner" id="mm-hp-bar" style="width: ${hpPercent}%;"></div>
          </div>
        </div>

        <div style="display:flex; justify-content:center; align-items:center; gap:12px;">
          <div class="math-question-text">${prob.question}</div>
          <button type="button" class="speak-mini-btn" id="mm-speak-btn" title="讀出題目" style="width:46px;height:46px;font-size:1.3rem;">🔊</button>
        </div>

        ${
          allowHint
            ? `<div style="text-align:center; margin-bottom:14px;">
                 <button type="button" class="mini-btn" id="mm-hint-btn" style="font-size:0.98rem; padding:8px 16px; background:#fffbeb; border-color:#f59e0b; color:#b45309;">
                   💡 點我看圖解小提示
                 </button>
                 <div class="math-visual-hint ${hintOpen ? "" : "hidden"}" id="mm-hint-box">${prob.visualHint}</div>
               </div>`
            : ""
        }

        <div class="math-choices-grid" id="mm-choices"></div>
      </div>
    `;

    container.querySelector("#mm-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#mm-speak-btn").addEventListener("click", () => {
      speakText(prob.spoken, "zh-HK");
    });

    const hintBtn = container.querySelector("#mm-hint-btn");
    if (hintBtn) {
      hintBtn.addEventListener("click", () => {
        playSfx("tap");
        hintOpen = !hintOpen;
        container.querySelector("#mm-hint-box").classList.toggle("hidden", !hintOpen);
      });
    }

    const choicesGrid = container.querySelector("#mm-choices");
    combo.syncArena();
    prob.choices.forEach((choiceVal) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "math-choice-btn";
      btn.textContent = choiceVal;
      btn.addEventListener("click", () => {
        if (locked) return;
        locked = true;

        if (choiceVal === prob.answer) {
          score++;
          btn.classList.add("correct");
          playSfx("laser");
          const sprite = container.querySelector("#mm-sprite");
          spawnMagicBeam(sprite);
          setTimeout(() => {
            combo.hit(sprite, "💥 擊中怪獸！");
            const arena = container.querySelector(".game-arena");
            if (arena) {
              arena.classList.remove("arena-shake");
              void arena.offsetWidth;
              arena.classList.add("arena-shake");
            }
            if (sprite) {
              sprite.classList.add("hit");
              spawnFloatingText(sprite, "💫", "#7c3aed");
            }
          }, 160);
          const hpBar = container.querySelector("#mm-hp-bar");
          const nextHp = Math.max(0, Math.round(((perStage - stageHitInWave - 1) / perStage) * 100));
          if (hpBar) hpBar.style.width = `${nextHp}%`;

          setTimeout(() => {
            locked = false;
            hintOpen = false;
            currentIdx++;
            renderBattle();
          }, 750);
        } else {
          btn.classList.add("wrong");
          combo.miss();
          playSfx("wrong");
          mistakes.push({
            prompt_text: prob.question,
            correct_answer: String(prob.answer),
            extra: { choices: prob.choices },
          });
          [...choicesGrid.children].forEach((b) => {
            if (Number(b.textContent) === prob.answer) b.classList.add("correct");
          });
          if (allowHint) {
            const hb = container.querySelector("#mm-hint-box");
            if (hb) hb.classList.remove("hidden");
          }
          setTimeout(() => {
            locked = false;
            hintOpen = false;
            currentIdx++;
            renderBattle();
          }, 1350);
        }
      });
      choicesGrid.appendChild(btn);
    });
  }

  renderBattle();
}
