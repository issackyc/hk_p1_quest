/**
 * 2-Player Local Wi-Fi PK Battle Mode (⚔️ 雙人連線 PK 賽)
 * Two tablets on the same Wi-Fi enter a 4-digit Room Code and race for 60 seconds!
 */

import { apiGet, apiPost, renderAvatarHtml } from "./api.js";
import { playSfx, speakRandomPraise } from "./audio.js";
import { createComboTracker } from "./fx.js";
import { getSubjectMeta } from "./games/registry.js";

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

export function mountPkMode(container, currentUser, hooks = {}) {
  let room = null;
  let pollTimer = null;
  let myScore = 0;
  let myIdx = 0;
  let locked = false;
  const combo = createComboTracker(container);

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function renderLobby() {
    stopPolling();
    container.innerHTML = `
      <div class="game-arena" style="max-width:740px; margin:0 auto; text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
          <button type="button" class="chunky-btn btn-gray" id="pk-exit-btn">⬅ 返回學園</button>
          <span class="g-pill">⚔️ 同 Wi-Fi 雙人 60 秒 PK</span>
        </div>

        <div style="font-size:4rem; margin-bottom:6px;">⚔️</div>
        <h2 style="font-size:1.75rem; font-weight:900; color:#0f172a;">雙人搶答 PK 競技場</h2>
        <p style="color:#64748b; font-weight:700; margin:6px 0 22px;">
          同一 Wi-Fi 下兩部平板／電腦可以輸入房間密碼一齊限時搶答！
        </p>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:18px; text-align:left;">
          <div class="admin-card" style="background:#eff6ff; border-color:#93c5fd;">
            <h3 style="font-weight:900; color:#1d4ed8; margin-bottom:10px;">🏠 開新 PK 房間</h3>
            <label style="font-weight:800; font-size:0.9rem; display:block; margin-bottom:6px;">選擇比賽科目：</label>
            <select class="admin-select" id="pk-subj-select" style="margin-bottom:14px;">
              <option value="math">🔢 數學科（九九乘法快算）</option>
              <option value="english">🔤 英文科（生字配對）</option>
              <option value="chinese">🀄 中文科（部首配對）</option>
              <option value="gs">🌍 常識科（香港與科學）</option>
            </select>
            <button type="button" class="chunky-btn btn-primary full-w" id="pk-create-btn">🚀 建立 PK 房間</button>
          </div>

          <div class="admin-card" style="background:#fffbeb; border-color:#fcd34d;">
            <h3 style="font-weight:900; color:#b45309; margin-bottom:10px;">🔑 加入朋友房間</h3>
            <label style="font-weight:800; font-size:0.9rem; display:block; margin-bottom:6px;">輸入 4 位數字房號：</label>
            <input type="tel" maxlength="4" class="admin-input" id="pk-code-input" placeholder="例如：4821" style="font-size:1.4rem; text-align:center; font-weight:900; margin-bottom:14px;" />
            <button type="button" class="chunky-btn btn-sunny full-w" id="pk-join-btn">⚡ 立即加入對戰</button>
          </div>
        </div>
      </div>
    `;

    container.querySelector("#pk-exit-btn").addEventListener("click", () => {
      stopPolling();
      if (hooks.onExit) hooks.onExit();
    });

    container.querySelector("#pk-create-btn").addEventListener("click", async () => {
      playSfx("tap");
      const subj = container.querySelector("#pk-subj-select").value;
      const res = await apiPost("/api/pk/create", { subject: subj });
      room = res.room;
      myScore = 0;
      myIdx = 0;
      startPolling();
      renderRoom();
    });

    container.querySelector("#pk-join-btn").addEventListener("click", async () => {
      playSfx("tap");
      const code = container.querySelector("#pk-code-input").value.trim();
      if (!code) return;
      try {
        const res = await apiPost("/api/pk/join", { code });
        room = res.room;
        myScore = 0;
        myIdx = 0;
        startPolling();
        renderRoom();
      } catch (err) {
        alert(err.message);
      }
    });
  }

  function startPolling() {
    stopPolling();
    pollTimer = setInterval(async () => {
      if (!room) return;
      try {
        const prevStatus = room.status;
        const res = await apiGet(`/api/pk/state?code=${encodeURIComponent(room.code)}`);
        room = res.room;
        if (prevStatus !== room.status) {
          if (room.status === "playing") playSfx("fanfare");
          renderRoom();
        } else if (room.status === "waiting" || room.status === "finished") {
          renderRoom();
        } else {
          // Update opponent scoreboard & timer without resetting buttons mid-click
          updateLiveHud(res.server_time);
        }
      } catch {}
    }, 1000);
  }

  function updateLiveHud(serverTime) {
    if (!room) return;
    const tEl = container.querySelector("#pk-timer-pill");
    if (tEl && room.started_at) {
      const rem = Math.max(0, Math.ceil(room.duration - (serverTime - room.started_at)));
      tEl.textContent = `⏱️ ${rem}秒`;
    }
    const sbEl = container.querySelector("#pk-scoreboard");
    if (sbEl) sbEl.innerHTML = buildScoreboardHtml();
  }

  function buildScoreboardHtml() {
    const players = Object.values(room.players || {});
    return players
      .map(
        (p) => `
      <div style="background:#ffffff; border:2.5px solid ${p.id === currentUser.id ? "#3b82f6" : "#fbbf24"}; border-radius:16px; padding:8px 16px; display:flex; align-items:center; gap:8px;">
        <span style="font-size:1.7rem;">${renderAvatarHtml(p.avatar, "sm")}</span>
        <div>
          <div style="font-weight:900; font-size:0.9rem;">${esc(p.name)}</div>
          <div style="font-weight:900; color:#d97706;">⭐ ${p.score} 分</div>
        </div>
      </div>`
      )
      .join("");
  }

  function renderRoom() {
    if (!room) return;
    const subj = getSubjectMeta(room.subject);

    if (room.status === "waiting") {
      container.innerHTML = `
        <div class="game-arena" style="max-width:680px; margin:0 auto; text-align:center;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
            <button type="button" class="chunky-btn btn-gray" id="pk-leave-wait">⬅ 取消離開</button>
            <span class="subject-badge ${subj.cls}">${esc(subj.label)}</span>
          </div>
          <div style="font-size:3.5rem;">⏳</div>
          <h2 style="font-size:1.6rem; font-weight:900; margin:8px 0;">等待對手加入中...</h2>
          <p style="color:#64748b; font-weight:700;">請另一位同學喺平板輸入以下 4 位房間號碼：</p>
          <div style="font-size:3.4rem; font-weight:900; letter-spacing:8px; color:#1d4ed8; background:#eff6ff; border:4px dashed #3b82f6; border-radius:24px; padding:16px; margin:16px auto; max-width:300px;">
            ${esc(room.code)}
          </div>
          <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;" id="pk-scoreboard">
            ${buildScoreboardHtml()}
          </div>
        </div>
      `;
      container.querySelector("#pk-leave-wait").addEventListener("click", () => {
        stopPolling();
        if (hooks.onExit) hooks.onExit();
      });
      return;
    }

    if (room.status === "finished" || myIdx >= room.questions.length) {
      stopPolling();
      const players = Object.values(room.players || {}).sort((a, b) => b.score - a.score);
      const winner = players[0];
      const isTie = players.length >= 2 && players[0].score === players[1].score;
      speakRandomPraise("zh-HK");

      container.innerHTML = `
        <div class="game-arena" style="max-width:680px; margin:0 auto; text-align:center;">
          <div style="font-size:4.4rem; margin-bottom:6px;">🏆</div>
          <h2 style="font-size:1.8rem; font-weight:900; color:#b45309;">
            ${isTie ? "打成平手！兩位都好犀利！" : `恭喜 ${renderAvatarHtml(winner.avatar, "sm")} ${esc(winner.name)} 勝出！`}
          </h2>
          <div style="display:flex; justify-content:center; gap:14px; flex-wrap:wrap; margin:20px 0;">
            ${buildScoreboardHtml()}
          </div>
          <button type="button" class="chunky-btn btn-primary" id="pk-back-home">✨ 返回 PK 大廳</button>
        </div>
      `;
      container.querySelector("#pk-back-home").addEventListener("click", () => {
        renderLobby();
      });
      return;
    }

    const q = room.questions[myIdx];
    container.innerHTML = `
      <div class="game-arena" style="max-width:760px; margin:0 auto;">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="pk-quit-game">⬅ 退出</button>
          <div style="display:flex; gap:10px; flex-wrap:wrap;" id="pk-scoreboard">${buildScoreboardHtml()}</div>
          <div class="game-status-pills">
            <span class="g-pill" id="pk-timer-pill" style="background:#fee2e2; color:#b91c1c;">⏱️ 60秒</span>
            <span class="g-pill">題目 ${myIdx + 1}/${room.questions.length}</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background:linear-gradient(180deg, #eff6ff 0%, #fef9c3 100%);">
          <h3 style="font-size:1.85rem; font-weight:900; color:#0f172a;">${esc(q.prompt)}</h3>
        </div>

        <div class="math-choices-grid" id="pk-choices"></div>
      </div>
    `;

    container.querySelector("#pk-quit-game").addEventListener("click", () => {
      stopPolling();
      if (hooks.onExit) hooks.onExit();
    });

    const grid = container.querySelector("#pk-choices");
    combo.syncArena();
    (q.choices || []).forEach((ch) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "math-choice-btn";
      btn.style.fontSize = "1.35rem";
      btn.textContent = ch;
      btn.addEventListener("click", async () => {
        if (locked) return;
        locked = true;
        if (ch === q.answer) {
          myScore += 10;
          btn.classList.add("correct");
          combo.hit(btn, "+10 分！");
        } else {
          btn.classList.add("wrong");
          combo.miss();
          playSfx("wrong");
        }
        myIdx++;
        const isDone = myIdx >= room.questions.length;
        try {
          const res = await apiPost("/api/pk/score", {
            code: room.code,
            score: myScore,
            q_idx: myIdx,
            finished: isDone,
          });
          room = res.room;
        } catch {}
        setTimeout(() => {
          locked = false;
          renderRoom();
        }, 380);
      });
      grid.appendChild(btn);
    });
  }

  renderLobby();
}
