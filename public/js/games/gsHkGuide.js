/**
 * Game 9: 🌍 常識科 · 香港探索小導遊 (HK Explorer Tour Guide)
 * Touch-first Hong Kong landmarks, transport, HKO weather gear & healthy lunchbox adventure!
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

const MODE_META = {
  landmark: { badge: "🗺️ 香港地標與交通", bg: "linear-gradient(180deg, #eff6ff 0%, #fef9c3 100%)", border: "#93c5fd" },
  weather: { badge: "🌦️ 香港天文台裝備", bg: "linear-gradient(180deg, #ecfeff 0%, #e0e7ff 100%)", border: "#67e8f9" },
  lunchbox: { badge: "🍱 健康營養餐盤", bg: "linear-gradient(180deg, #f0fdf4 0%, #fef3c7 100%)", border: "#86efac" },
};

export function mountGsHkGuideGame(container, gamePayload, callbacks) {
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
  let shuffledChoices = [];
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#hkg-timer");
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
    shuffledChoices = shuffle(
      (q.choices || []).map((text, idx) => ({ text, isCorrect: idx === (q.answer_idx ?? 0) }))
    );
    renderStage();
    setTimeout(() => speakText(`${q.visitor || ""}問你，${q.prompt}`, "zh-HK"), 250);
  }

  function renderStage() {
    const q = questions[qIdx];
    const mInfo = MODE_META[q.mode] || MODE_META.landmark;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="hkg-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-gs">🌍 常識科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🗺️ 第 ${qIdx + 1}/${questions.length} 站</span>
            <span class="g-pill">⭐ 導遊印章 ${score} 個</span>
            <span class="g-pill" id="hkg-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background:${mInfo.bg}; border-color:${mInfo.border};">
          <div style="margin-bottom:8px;">
            <span style="background:#ffffff; border:2px solid ${mInfo.border}; padding:4px 12px; border-radius:99px; font-weight:900; font-size:0.88rem; color:#1e293b;">
              ${mInfo.badge}
            </span>
          </div>
          <div style="font-size:3.8rem; margin-bottom:4px;">${q.emoji || "🗺️"}</div>
          <div style="font-size:0.95rem; font-weight:900; color:#475569; margin-bottom:4px;">
            ${q.visitor || "🐻 可愛旅客"} 話：
          </div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap;">
            <h3 style="font-size:1.28rem; font-weight:900; color:#0f172a; max-width:600px; line-height:1.4;">
              「${q.prompt}」
            </h3>
            <button type="button" class="speak-mini-btn" id="hkg-speak-btn" style="width:44px;height:44px;font-size:1.2rem;" title="再聽一次題目">🔊</button>
          </div>
        </div>

        <div class="math-choices-grid" id="hkg-choices" style="max-width:680px;"></div>

        ${
          answered
            ? `<div style="margin-top:16px; padding:16px; border-radius:20px; border:3px solid ${
                lastCorrect ? "#22c55e; background:#dcfce7;" : "#f59e0b; background:#fffbeb;"
              } text-align:center;">
                 <div style="font-size:1.25rem; font-weight:900; color:${lastCorrect ? "#15803d" : "#b45309"}; margin-bottom:6px;">
                   ${lastCorrect ? "🎉 帶路成功！獲得香港小導遊印章 🏅" : "💡 下次就識帶路啦！"}
                 </div>
                 <div style="font-size:1rem; font-weight:700; color:#334155; line-height:1.5; margin-bottom:14px;">
                   🗺️ 導遊小知識：${q.explain || ""}
                 </div>
                 <button type="button" class="chunky-btn btn-primary" id="hkg-next-btn" style="min-height:56px; padding:12px 34px;">
                   ${qIdx + 1 < questions.length ? "➡️ 前往下一站" : "🏆 查看導遊總成績！"}
                 </button>
               </div>`
            : ""
        }
      </div>
    `;

    container.querySelector("#hkg-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#hkg-speak-btn").addEventListener("click", () => {
      speakText(q.prompt, "zh-HK");
    });

    const grid = container.querySelector("#hkg-choices");
    combo.syncArena();
    shuffledChoices.forEach((opt) => {
      const wrap = document.createElement("div");
      wrap.style.display = "flex";
      wrap.style.alignItems = "center";
      wrap.style.gap = "6px";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "math-choice-btn";
      btn.style.flex = "1";
      btn.style.fontSize = "1.12rem";
      btn.style.minHeight = "74px";
      btn.style.padding = "10px 14px";
      btn.textContent = opt.text;
      btn.disabled = answered;
      if (answered && opt.isCorrect) btn.classList.add("correct");

      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        lastCorrect = opt.isCorrect;
        if (lastCorrect) {
          score++;
          combo.hit(btn, "🏅 帶路成功！");
        } else {
          combo.miss();
          playSfx("wrong");
          btn.classList.add("wrong");
          const rightOpt = shuffledChoices.find((o) => o.isCorrect);
          if (rightOpt) {
            mistakes.push({
              prompt_text: q.prompt,
              correct_answer: rightOpt.text,
              extra: { choices: shuffledChoices.map((o) => o.text) },
            });
          }
        }
        renderStage();
        if (q.explain) speakText(q.explain, "zh-HK");
      });

      const spk = document.createElement("button");
      spk.type = "button";
      spk.className = "speak-mini-btn";
      spk.style.width = "42px";
      spk.style.height = "42px";
      spk.textContent = "🔊";
      spk.title = "朗讀選項";
      spk.addEventListener("click", (e) => {
        e.stopPropagation();
        speakText(opt.text, "zh-HK");
      });

      wrap.appendChild(btn);
      wrap.appendChild(spk);
      grid.appendChild(wrap);
    });

    const nextBtn = container.querySelector("#hkg-next-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        playSfx("tap");
        qIdx++;
        initQuestion();
      });
    }
  }

  initQuestion();
}
