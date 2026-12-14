/**
 * Game 7: 🌍 常識科 · 環保與生活小偵探 (HK General Studies & Recycling Detective)
 * Combines HK 3-Color Recycling Bin touch sorting + HK Primary 1-3 General Studies quiz!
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

const RECYCLE_BINS = [
  { key: "blue", title: "藍廢紙", sub: "紙張／紙皮", emoji: "🟦📄", bg: "#dbeafe", border: "#2563eb", color: "#1e3a8a" },
  { key: "yellow", title: "黃鋁罐", sub: "鋁罐／金屬", emoji: "🟨🥫", bg: "#fef9c3", border: "#ca8a04", color: "#713f12" },
  { key: "brown", title: "啡膠樽", sub: "塑膠容器", emoji: "🟫🧴", bg: "#ffedd5", border: "#b45309", color: "#7c2d12" },
  { key: "food", title: "綠廚餘", sub: "果皮／剩菜", emoji: "🟩🍌", bg: "#dcfce7", border: "#16a34a", color: "#14532d" },
];

export function mountGsDetectiveGame(container, gamePayload, callbacks) {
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
  let currentShuffledOpts = [];
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#gs-timer");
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
    if (q.qtype === "quiz" && Array.isArray(q.options)) {
      currentShuffledOpts = shuffle(
        q.options.map((text, idx) => ({ text, isCorrect: idx === (q.answer_idx ?? 0) }))
      );
    }
    renderStage();
    const autoText =
      q.qtype === "recycle"
        ? `請幫小偵探分類，${q.item}，應該放入邊個回收箱？`
        : q.question;
    setTimeout(() => speakText(autoText, "zh-HK"), 250);
  }

  function renderStage() {
    const q = questions[qIdx];
    const isRecycle = q.qtype === "recycle";
    const headline = isRecycle
      ? `請幫小偵探分類：「${q.item}」應該放入邊個回收箱？`
      : q.question;

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="gs-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-gs">🌍 常識科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🔍 第 ${qIdx + 1}/${questions.length} 題</span>
            <span class="g-pill">⭐ 答啱 ${score} 題</span>
            <span class="g-pill" id="gs-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background: linear-gradient(180deg, #ecfeff 0%, #dcfce7 100%); border-color:#6ee7b7;">
          <div style="font-size:4rem; margin-bottom:6px;">${q.emoji || "🌍"}</div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap;">
            <h3 style="font-size:1.3rem; font-weight:900; color:#065f46; max-width:600px; line-height:1.4;">
              ${headline}
            </h3>
            <button type="button" class="speak-mini-btn" id="gs-speak-btn" style="width:44px;height:44px;font-size:1.25rem;" title="廣東話讀題目">🔊</button>
          </div>
        </div>

        <div id="gs-options-area"></div>

        ${
          answered
            ? `<div style="margin-top:16px; padding:16px; border-radius:20px; border:3px solid ${
                lastCorrect ? "#22c55e; background:#dcfce7;" : "#f59e0b; background:#fffbeb;"
              } text-align:center;">
                 <div style="font-size:1.25rem; font-weight:900; color:${lastCorrect ? "#15803d" : "#b45309"}; margin-bottom:6px;">
                   ${lastCorrect ? "🎉 答啱啦！小偵探好叻！" : "💡 學多一個生活常識！"}
                 </div>
                 <div style="font-size:1rem; font-weight:700; color:#334155; line-height:1.5; margin-bottom:14px;">
                   🔍 知識小卡：${q.explain || ""}
                 </div>
                 <button type="button" class="chunky-btn btn-primary" id="gs-next-btn" style="min-height:56px; padding:12px 34px;">
                   ${qIdx + 1 < questions.length ? "➡️ 下一題" : "🏆 查看總成績！"}
                 </button>
               </div>`
            : ""
        }
      </div>
    `;

    container.querySelector("#gs-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#gs-speak-btn").addEventListener("click", () => {
      speakText(headline, "zh-HK");
    });

    const optArea = container.querySelector("#gs-options-area");
    combo.syncArena();

    if (isRecycle) {
      const grid = document.createElement("div");
      grid.className = "math-choices-grid";
      RECYCLE_BINS.forEach((bin) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "recycle-bin-btn";
        btn.style.background = bin.bg;
        btn.style.borderColor = bin.border;
        btn.style.color = bin.color;
        if (answered && bin.key === q.answer_bin) {
          btn.style.boxShadow = "0 0 0 4px #22c55e";
        }
        btn.innerHTML = `
          <div style="font-size:2.1rem;">${bin.emoji}</div>
          <div style="font-size:1.25rem; font-weight:900;">${bin.title}</div>
          <div style="font-size:0.86rem; font-weight:700; opacity:0.85;">${bin.sub}</div>
        `;
        btn.disabled = answered;
        btn.addEventListener("click", () => {
          if (answered) return;
          answered = true;
          lastCorrect = bin.key === q.answer_bin;
          if (lastCorrect) {
            score++;
            combo.hit(btn, "🔍 偵探答啱！");
          } else {
            combo.miss();
            playSfx("wrong");
            const binNames = { blue: "藍廢紙", yellow: "黃鋁罐", brown: "啡膠樽", food: "綠廚餘" };
            mistakes.push({
              prompt_text: `分類：${q.item}`,
              correct_answer: binNames[q.answer_bin] || q.answer_bin,
              extra: { choices: ["藍廢紙", "黃鋁罐", "啡膠樽", "綠廚餘"] },
            });
          }
          renderStage();
          if (q.explain) speakText(q.explain, "zh-HK");
        });
        grid.appendChild(btn);
      });
      optArea.appendChild(grid);
    } else {
      const list = document.createElement("div");
      list.style.display = "flex";
      list.style.flexDirection = "column";
      list.style.gap = "12px";
      list.style.maxWidth = "640px";
      list.style.margin = "0 auto";

      currentShuffledOpts.forEach((opt) => {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.alignItems = "center";
        row.style.gap = "8px";

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "math-choice-btn";
        btn.style.flex = "1";
        btn.style.fontSize = "1.15rem";
        btn.style.minHeight = "68px";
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
            combo.hit(btn, "🔍 偵探答啱！");
          } else {
            combo.miss();
            playSfx("wrong");
            btn.classList.add("wrong");
            const rightOpt = currentShuffledOpts.find((o) => o.isCorrect);
            if (rightOpt) {
              mistakes.push({
                prompt_text: q.question,
                correct_answer: rightOpt.text,
                extra: { choices: currentShuffledOpts.map((o) => o.text) },
              });
            }
          }
          renderStage();
          if (q.explain) speakText(q.explain, "zh-HK");
        });

        const spkBtn = document.createElement("button");
        spkBtn.type = "button";
        spkBtn.className = "speak-mini-btn";
        spkBtn.style.width = "48px";
        spkBtn.style.height = "48px";
        spkBtn.style.fontSize = "1.2rem";
        spkBtn.title = "朗讀此選項";
        spkBtn.textContent = "🔊";
        spkBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          speakText(opt.text, "zh-HK");
        });

        row.appendChild(btn);
        row.appendChild(spkBtn);
        list.appendChild(row);
      });
      optArea.appendChild(list);
    }

    const nextBtn = container.querySelector("#gs-next-btn");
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
