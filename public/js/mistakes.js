/**
 * Personal Mistake Notebook Review Mode (📝 錯題小重溫)
 * Students review questions they previously missed, and earn +3 ⭐ +5 🪙 for each mastered item!
 */

import { apiGet, apiPost } from "./api.js";
import { playSfx, speakText } from "./audio.js";
import { createComboTracker, flyCurrencyToTopbar } from "./fx.js";
import { getSubjectMeta } from "./games/registry.js";

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function mountMistakeReview(container, hooks = {}) {
  container.innerHTML = `<div class="loading-box">📝 正在載入你嘅錯題小重溫本...</div>`;
  let mistakes = [];
  try {
    const res = await apiGet("/api/mistakes");
    mistakes = res.mistakes || [];
  } catch (err) {
    container.innerHTML = `<div class="loading-box">⚠️ 載入失敗：${esc(err.message)}</div>`;
    return;
  }

  if (mistakes.length === 0) {
    container.innerHTML = `
      <div class="game-arena" style="text-align:center; max-width:640px; margin:0 auto;">
        <div style="font-size:4.2rem; margin-bottom:8px;">🎉</div>
        <h2 style="font-size:1.65rem; font-weight:900; color:#15803d;">太棒了！錯題本已經清零！</h2>
        <p style="color:#64748b; font-weight:700; margin:10px 0 20px;">你暫時未有任何錯題需要重溫，繼續挑戰其他關卡吧！</p>
        <button type="button" class="chunky-btn btn-primary" id="mk-back-empty">⬅ 返回挑戰樂園</button>
      </div>
    `;
    container.querySelector("#mk-back-empty").addEventListener("click", () => {
      if (hooks.onExit) hooks.onExit();
    });
    return;
  }

  let idx = 0;
  let masteredCount = 0;
  let locked = false;
  const combo = createComboTracker(container);

  function renderItem() {
    if (idx >= mistakes.length) {
      container.innerHTML = `
        <div class="game-arena" style="text-align:center; max-width:640px; margin:0 auto;">
          <div style="font-size:4.4rem; margin-bottom:8px;">🏆</div>
          <h2 style="font-size:1.7rem; font-weight:900; color:#b45309;">錯題重溫完成！</h2>
          <p style="font-size:1.05rem; font-weight:800; color:#334155; margin:10px 0 20px;">
            今次成功克服咗 <strong>${masteredCount}</strong> 題錯題！每克服一題都獲得 +3 ⭐ 同 +5 🪙！
          </p>
          <button type="button" class="chunky-btn btn-sunny" id="mk-done-btn">✨ 返回挑戰樂園</button>
        </div>
      `;
      container.querySelector("#mk-done-btn").addEventListener("click", () => {
        if (hooks.onExit) hooks.onExit();
      });
      return;
    }

    const m = mistakes[idx];
    const subj = getSubjectMeta(m.subject);
    const extra = m.extra || {};
    const choices =
      Array.isArray(extra.choices) && extra.choices.length >= 2
        ? shuffle(extra.choices.map(String))
        : null;

    container.innerHTML = `
      <div class="game-arena" style="max-width:740px; margin:0 auto;">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="mr-quit-btn">⬅ 返回樂園</button>
          <div class="game-status-pills">
            <span class="subject-badge ${subj.cls}">${esc(subj.label)}</span>
            <span class="g-pill">📝 錯題 ${idx + 1}/${mistakes.length}</span>
            <span class="g-pill" style="background:#fee2e2; color:#b91c1c;">曾答錯 ${m.wrong_count} 次</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background:linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%); border-color:#fbbf24;">
          <div style="font-size:2.4rem; margin-bottom:6px;">📝</div>
          <div style="display:flex; justify-content:center; align-items:center; gap:10px; flex-wrap:wrap;">
            <h3 style="font-size:1.45rem; font-weight:900; color:#0f172a; max-width:560px;">
              ${esc(m.prompt_text)}
            </h3>
            <button type="button" class="speak-mini-btn" id="mr-speak" style="width:44px;height:44px;font-size:1.2rem;">🔊</button>
          </div>
        </div>

        <div id="mr-answer-area"></div>
      </div>
    `;

    container.querySelector("#mr-quit-btn").addEventListener("click", () => {
      if (hooks.onExit) hooks.onExit();
    });
    container.querySelector("#mr-speak").addEventListener("click", () => {
      speakText(m.prompt_text, m.subject === "english" ? "en-GB" : "zh-HK");
    });

    const area = container.querySelector("#mr-answer-area");
    combo.syncArena();

    if (choices) {
      const grid = document.createElement("div");
      grid.className = "math-choices-grid";
      choices.forEach((ch) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "math-choice-btn";
        btn.style.fontSize = "1.25rem";
        btn.textContent = ch;
        btn.addEventListener("click", async () => {
          if (locked) return;
          locked = true;
          if (ch === String(m.correct_answer)) {
            btn.classList.add("correct");
            masteredCount++;
            combo.hit(btn, "🎯 克服錯題 +3⭐ +5🪙");
            flyCurrencyToTopbar(btn);
            try {
              const res = await apiPost("/api/mistakes/master", { mistake_id: m.id });
              if (hooks.onUserUpdate && res.user) hooks.onUserUpdate(res.user);
            } catch {}
            setTimeout(() => {
              locked = false;
              idx++;
              renderItem();
            }, 900);
          } else {
            btn.classList.add("wrong");
            combo.miss();
            playSfx("wrong");
            [...grid.children].forEach((b) => {
              if (b.textContent === String(m.correct_answer)) b.classList.add("correct");
            });
            setTimeout(() => {
              locked = false;
              idx++;
              renderItem();
            }, 1450);
          }
        });
        grid.appendChild(btn);
      });
      area.appendChild(grid);
    } else {
      area.innerHTML = `
        <div style="text-align:center; padding:16px; background:#f8fafc; border-radius:20px; border:2px solid #cbd5e1;">
          <div style="font-size:1rem; font-weight:800; color:#64748b;">正確答案係：</div>
          <div style="font-size:1.7rem; font-weight:900; color:#15803d; margin:8px 0 16px;">${esc(m.correct_answer)}</div>
          <button type="button" class="chunky-btn btn-green" id="mr-master-btn">✅ 我明白點做啦！標記為已學會 (+3⭐ +5🪙)</button>
        </div>
      `;
      area.querySelector("#mr-master-btn").addEventListener("click", async (e) => {
        masteredCount++;
        combo.hit(e.currentTarget, "🎯 已學會 +3⭐ +5🪙");
        flyCurrencyToTopbar(e.currentTarget);
        try {
          const res = await apiPost("/api/mistakes/master", { mistake_id: m.id });
          if (hooks.onUserUpdate && res.user) hooks.onUserUpdate(res.user);
        } catch {}
        setTimeout(() => {
          idx++;
          renderItem();
        }, 700);
      });
    }
  }

  renderItem();
}
