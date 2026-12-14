/**
 * Game 10: 🌍 常識科 · 小小科學實驗室 (Little Science Lab)
 * Touch-first interactive Magnet Test, Sink-or-Float Water Tank & Primary Science Lab!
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

const EXP_META = {
  magnet: {
    badge: "🧲 磁力吸唔吸實驗台",
    bg: "linear-gradient(180deg, #fef2f2 0%, #ede9fe 100%)",
    border: "#f87171",
    propVisual: "🧲 ⬅️ ❓",
  },
  sink_float: {
    badge: "💧 浮沉實驗大水箱",
    bg: "linear-gradient(180deg, #e0f2fe 0%, #bae6fd 100%)",
    border: "#38bdf8",
    propVisual: "🌊 💧 🌊",
  },
  lab_quiz: {
    badge: "🔬 科學原理探索站",
    bg: "linear-gradient(180deg, #f5f3ff 0%, #ecfdf5 100%)",
    border: "#a78bfa",
    propVisual: "🔬 🧪 ✨",
  },
};

export function mountGsScienceLabGame(container, gamePayload, callbacks) {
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
    const el = container.querySelector("#sl-timer");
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
    const mapped = (q.choices || []).map((text, idx) => ({ text, isCorrect: idx === (q.answer_idx ?? 0) }));
    // Keep binary Magnet / Sink-Float choices in fixed order for easy muscle memory, shuffle 3+ quiz options!
    currentChoices = mapped.length <= 2 ? mapped : shuffle(mapped);
    renderStage();
    setTimeout(() => speakText(q.prompt, "zh-HK"), 250);
  }

  function renderStage() {
    const q = questions[qIdx];
    const eMeta = EXP_META[q.exp_type] || EXP_META.lab_quiz;
    const isBinary = currentChoices.length <= 2;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="sl-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-gs">🌍 常識科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🔬 實驗 ${qIdx + 1}/${questions.length}</span>
            <span class="g-pill">⭐ 預測成功 ${score} 次</span>
            <span class="g-pill" id="sl-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background:${eMeta.bg}; border-color:${eMeta.border};">
          <div style="margin-bottom:8px;">
            <span style="background:#ffffff; border:2px solid ${eMeta.border}; padding:4px 12px; border-radius:99px; font-weight:900; font-size:0.88rem; color:#1e293b;">
              ${eMeta.badge}
            </span>
          </div>
          <div style="display:flex; justify-content:center; align-items:center; gap:14px; margin:6px 0;">
            <span style="font-size:4.2rem;">${q.emoji || "🔬"}</span>
            <span style="font-size:2rem; opacity:0.85;">${eMeta.propVisual}</span>
          </div>
          ${
            q.exp_type === "sink_float"
              ? `<div class="lab-water-tank">
                   <span class="lab-obj-anim ${answered ? ((q.answer_idx === 0) ? "do-float" : "do-sink") : ""}">${q.emoji || "🔬"}</span>
                 </div>`
              : q.exp_type === "magnet"
              ? `<div class="lab-water-tank" style="background:rgba(255,255,255,0.65); border-color:#f87171; height:86px; gap:44px;">
                   <span style="font-size:2.8rem;">🧲</span>
                   <span class="lab-obj-anim ${answered ? ((q.answer_idx === 0) ? "do-attract" : "do-repel") : ""}">${q.emoji || "📎"}</span>
                 </div>`
              : ""
          }
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap; margin-top:6px;">
            <h3 style="font-size:1.28rem; font-weight:900; color:#0f172a; max-width:620px; line-height:1.4;">
              ${q.prompt}
            </h3>
            <button type="button" class="speak-mini-btn" id="sl-speak-btn" style="width:44px;height:44px;font-size:1.2rem;" title="再聽一次實驗題目">🔊</button>
          </div>
        </div>

        <div id="sl-choices-area"></div>

        ${
          answered
            ? `<div style="margin-top:16px; padding:16px; border-radius:20px; border:3px solid ${
                lastCorrect ? "#22c55e; background:#dcfce7;" : "#f59e0b; background:#fffbeb;"
              } text-align:center;">
                 <div style="font-size:1.25rem; font-weight:900; color:${lastCorrect ? "#15803d" : "#b45309"}; margin-bottom:6px;">
                   ${lastCorrect ? "🎉 實驗預測完全正確！小小科學家好叻！" : "🔬 實驗結果揭曉！又學多一個科學原理！"}
                 </div>
                 <div style="font-size:1rem; font-weight:700; color:#334155; line-height:1.5; margin-bottom:14px;">
                   🧪 實驗結論：${q.explain || ""}
                 </div>
                 <button type="button" class="chunky-btn btn-primary" id="sl-next-btn" style="min-height:56px; padding:12px 34px;">
                   ${qIdx + 1 < questions.length ? "➡️ 進行下一個實驗" : "🏆 查看科學實驗報告！"}
                 </button>
               </div>`
            : ""
        }
      </div>
    `;

    container.querySelector("#sl-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#sl-speak-btn").addEventListener("click", () => {
      speakText(q.prompt, "zh-HK");
    });

    const area = container.querySelector("#sl-choices-area");
    combo.syncArena();
    if (isBinary) {
      const grid = document.createElement("div");
      grid.className = "math-choices-grid";
      grid.style.maxWidth = "600px";
      currentChoices.forEach((opt) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "math-choice-btn";
        btn.style.minHeight = "96px";
        btn.style.fontSize = "1.35rem";
        btn.textContent = opt.text;
        btn.disabled = answered;
        if (answered && opt.isCorrect) btn.classList.add("correct");
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          lastCorrect = opt.isCorrect;
          if (lastCorrect) {
            score++;
            combo.hit(btn, "🔬 實驗成功！");
          } else {
            combo.miss();
            playSfx("wrong");
            btn.classList.add("wrong");
            const rightOpt = currentChoices.find((o) => o.isCorrect);
            if (rightOpt) {
              mistakes.push({
                prompt_text: q.prompt,
                correct_answer: rightOpt.text,
                extra: { choices: currentChoices.map((o) => o.text) },
              });
            }
          }
          renderStage();
          if (q.explain) speakText(q.explain, "zh-HK");
        });
        grid.appendChild(btn);
      });
      area.appendChild(grid);
    } else {
      const list = document.createElement("div");
      list.style.display = "flex";
      list.style.flexDirection = "column";
      list.style.gap = "12px";
      list.style.maxWidth = "640px";
      list.style.margin = "0 auto";

      currentChoices.forEach((opt) => {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "8px";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "math-choice-btn";
        btn.style.flex = "1";
        btn.style.minHeight = "68px";
        btn.style.fontSize = "1.15rem";
        btn.style.padding = "12px 18px";
        btn.textContent = opt.text;
        btn.disabled = answered;
        if (answered && opt.isCorrect) btn.classList.add("correct");

        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          lastCorrect = opt.isCorrect;
          if (lastCorrect) {
            score++;
            combo.hit(btn, "🔬 實驗成功！");
          } else {
            combo.miss();
            playSfx("wrong");
            btn.classList.add("wrong");
            const rightOpt = currentChoices.find((o) => o.isCorrect);
            if (rightOpt) {
              mistakes.push({
                prompt_text: q.prompt,
                correct_answer: rightOpt.text,
                extra: { choices: currentChoices.map((o) => o.text) },
              });
            }
          }
          renderStage();
          if (q.explain) speakText(q.explain, "zh-HK");
        });

        const spk = document.createElement("button");
        spk.type = "button";
        spk.className = "speak-mini-btn";
        spk.style.width = "46px";
        spk.style.height = "46px";
        spk.textContent = "🔊";
        spk.addEventListener("click", (e) => {
          e.stopPropagation();
          speakText(opt.text, "zh-HK");
        });

        row.appendChild(btn);
        row.appendChild(spk);
        list.appendChild(row);
      });
      area.appendChild(list);
    }

    const nextBtn = container.querySelector("#sl-next-btn");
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
