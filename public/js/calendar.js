/**
 * Interactive Daily Progress Calendar Component (學習進度日曆)
 * Shared by both Student Portal (checking own progress) and Admin Backend (inspecting any student)!
 */

import { apiGet, renderAvatarHtml } from "./api.js";
import { playSfx } from "./audio.js";
import { DIFFICULTY_META } from "./games/registry.js";

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

export function mountProgressCalendar(container, options = {}) {
  const targetUserId = options.userId || "";
  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth() + 1; // 1..12
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  let selectedDate = todayStr;
  let calPayload = null;

  function currentMonthStr() {
    return `${viewYear}-${String(viewMonth).padStart(2, "0")}`;
  }

  async function fetchAndRender() {
    container.innerHTML = `<div class="loading-box">🗓️ 正在載入學習日曆...</div>`;
    try {
      const qs = new URLSearchParams({ month: currentMonthStr() });
      if (targetUserId) qs.set("user_id", String(targetUserId));
      calPayload = await apiGet(`/api/calendar?${qs.toString()}`);

      // Keep selectedDate within viewed month if user navigated months
      if (!selectedDate.startsWith(calPayload.month)) {
        selectedDate = calPayload.month === todayStr.slice(0, 7) ? todayStr : `${calPayload.month}-01`;
      }
      renderCalendarUI();
    } catch (err) {
      container.innerHTML = `<div class="loading-box">⚠️ 載入日曆失敗：${esc(err.message)}</div>`;
    }
  }

  function renderCalendarUI() {
    const sum = calPayload.summary || {};
    const daysMap = calPayload.days || {};
    const dailyTarget = calPayload.daily_quest_target || 5;
    const tUser = calPayload.target_user || {};

    const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth, 0).getDate();

    container.innerHTML = `
      ${
        options.showUserHeader
          ? `<div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
               <div style="font-size:1.25rem; font-weight:900; color:#1e293b;">
                 ${renderAvatarHtml(tUser.avatar, "sm")} ${esc(tUser.display_name)} 嘅每日學習日曆
               </div>
               ${options.onClose ? `<button type="button" class="mini-btn" id="pcal-close-btn">⬅ 返回學生總覽</button>` : ""}
             </div>`
          : ""
      }

      <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; flex-wrap:wrap; gap:8px;">
        <h3 style="font-size:1.25rem; font-weight:900; color:#0f172a;">
          📅 ${renderAvatarHtml(tUser.avatar || "", "xs")} ${esc(tUser.display_name || "")} · ${viewYear}年${viewMonth}月 學習進度報告
        </h3>
        <button type="button" class="mini-btn primary" id="pcal-print-btn" style="padding:8px 16px;">🖨️ 匯出／列印本月成績單</button>
      </div>

      <!-- Monthly Stats Cards -->
      <div class="cal-stats-row">
        <div class="cal-stat-card">
          <div class="cal-stat-val">🔥 ${sum.streak_days || 0} 天</div>
          <div class="cal-stat-lbl">連續學習打卡</div>
        </div>
        <div class="cal-stat-card">
          <div class="cal-stat-val">📅 ${sum.active_days || 0} 天</div>
          <div class="cal-stat-lbl">本月活躍學習</div>
        </div>
        <div class="cal-stat-card">
          <div class="cal-stat-val">✅ ${sum.month_quests_done || 0} 項</div>
          <div class="cal-stat-lbl">本月完成任務</div>
        </div>
        <div class="cal-stat-card">
          <div class="cal-stat-val">🎮 ${sum.month_games_passed || 0} 次</div>
          <div class="cal-stat-lbl">本月遊戲過關</div>
        </div>
      </div>

      <div class="cal-split-layout">
        <!-- Left: Monthly Grid -->
        <div class="pcal-box">
          <div class="pcal-header">
            <button type="button" class="mini-btn" id="pcal-prev" style="padding:8px 14px; font-size:1rem;">◀ 上月</button>
            <div style="text-align:center;">
              <div class="pcal-month-title">🗓️ ${viewYear}年 ${viewMonth}月</div>
              <button type="button" class="mini-btn" id="pcal-today" style="margin-top:4px; font-size:0.78rem;">📍 回到今天</button>
            </div>
            <button type="button" class="mini-btn" id="pcal-next" style="padding:8px 14px; font-size:1rem;">下月 ▶</button>
          </div>

          <div class="pcal-weekdays">
            <div>日</div><div>一</div><div>二</div><div>三</div><div>四</div><div>五</div><div>六</div>
          </div>

          <div class="pcal-grid" id="pcal-grid"></div>

          <div style="display:flex; justify-content:center; gap:14px; flex-wrap:wrap; margin-top:12px; font-size:0.82rem; color:#64748b; font-weight:800;">
            <span>🏆 完成全部每日任務 (${dailyTarget}項)</span>
            <span>✅ 已完成任務數</span>
            <span>🎮 遊戲過關次數</span>
          </div>
        </div>

        <!-- Right: Selected Day Progress Detail -->
        <div class="pcal-detail-card" id="pcal-detail"></div>
      </div>

      <div class="print-report-footer">
        <div style="display:flex; justify-content:space-between; font-weight:800; font-size:0.95rem;">
          <span>學生姓名：${esc(tUser.display_name || "")}</span>
          <span>報告月份：${viewYear}年${viewMonth}月</span>
          <span>家長／老師簽名：______________________</span>
        </div>
      </div>
    `;

    if (options.onClose) {
      const closeBtn = container.querySelector("#pcal-close-btn");
      if (closeBtn) closeBtn.addEventListener("click", options.onClose);
    }

    const printBtn = container.querySelector("#pcal-print-btn");
    if (printBtn) {
      printBtn.addEventListener("click", () => {
        playSfx("tap");
        window.print();
      });
    }

    container.querySelector("#pcal-prev").addEventListener("click", () => {
      playSfx("tap");
      viewMonth--;
      if (viewMonth < 1) {
        viewMonth = 12;
        viewYear--;
      }
      fetchAndRender();
    });

    container.querySelector("#pcal-next").addEventListener("click", () => {
      playSfx("tap");
      viewMonth++;
      if (viewMonth > 12) {
        viewMonth = 1;
        viewYear++;
      }
      fetchAndRender();
    });

    container.querySelector("#pcal-today").addEventListener("click", () => {
      playSfx("tap");
      viewYear = now.getFullYear();
      viewMonth = now.getMonth() + 1;
      selectedDate = todayStr;
      fetchAndRender();
    });

    const grid = container.querySelector("#pcal-grid");
    for (let i = 0; i < firstWeekday; i++) {
      const empty = document.createElement("div");
      empty.className = "pcal-cell empty";
      grid.appendChild(empty);
    }

    for (let d = 1; d <= totalDays; d++) {
      const dStr = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const info = daysMap[dStr];
      const qCnt = info ? info.quests_count : 0;
      const dQCnt = info ? info.daily_quests_done : 0;
      const gPass = info ? info.games_passed : 0;
      const isFull = dQCnt >= dailyTarget && dailyTarget > 0;
      const hasAny = qCnt > 0 || gPass > 0 || (info && info.games_played > 0);

      const cell = document.createElement("button");
      cell.type = "button";
      let cls = "pcal-cell";
      if (isFull) cls += " full-clear";
      else if (hasAny) cls += " has-progress";
      if (dStr === calPayload.today) cls += " is-today";
      if (dStr === selectedDate) cls += " is-selected";
      cell.className = cls;

      let badgeHtml = `<span class="pcal-stamp" style="color:#cbd5e1;">·</span>`;
      if (isFull) {
        badgeHtml = `<span class="pcal-stamp" style="color:#b45309;">🏆 滿貫<br/>✅${qCnt}</span>`;
      } else if (hasAny) {
        const parts = [];
        if (qCnt > 0) parts.push(`✅${qCnt}`);
        if (gPass > 0) parts.push(`🎮${gPass}`);
        else if (info.games_played > 0) parts.push(`🕹️${info.games_played}`);
        badgeHtml = `<span class="pcal-stamp" style="color:#15803d;">${parts.join(" ")}</span>`;
      }

      cell.innerHTML = `
        <span class="pcal-day-num">${d}${dStr === calPayload.today ? " <small style='color:#0284c7;'>今</small>" : ""}</span>
        ${badgeHtml}
      `;

      cell.addEventListener("click", () => {
        playSfx("tap");
        selectedDate = dStr;
        renderCalendarUI();
      });
      grid.appendChild(cell);
    }

    renderDayDetail(container.querySelector("#pcal-detail"), selectedDate, daysMap[selectedDate]);
  }

  function renderDayDetail(detailBox, dateStr, dayData) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const weekdayNames = ["日", "一", "二", "三", "四", "五", "六"];
    const wk = weekdayNames[new Date(y, m - 1, d).getDay()];
    const isToday = dateStr === calPayload.today;

    if (!dayData || (dayData.quests.length === 0 && dayData.games.length === 0 && dayData.redemptions.length === 0)) {
      detailBox.innerHTML = `
        <h4 style="font-size:1.2rem; font-weight:900; color:#92400e; margin-bottom:10px;">
          📅 ${m}月${d}日（星期${wk}）${isToday ? "· 今天" : ""}
        </h4>
        <div style="padding:28px 12px; text-align:center; color:#64748b; font-weight:800;">
          <div style="font-size:2.6rem; margin-bottom:8px;">🌱</div>
          <div>這一天未有任務或遊戲紀錄喔！</div>
          ${isToday ? `<div style="margin-top:6px; color:#0284c7;">快去「每日任務」或「挑戰樂園」開始今日嘅探險啦！</div>` : ""}
        </div>
      `;
      return;
    }

    const periodBadges = { daily: "每日", weekly: "每週", monthly: "每月" };

    const questsHtml =
      dayData.quests.length === 0
        ? `<div style="color:#94a3b8; font-size:0.9rem; font-weight:700; margin-bottom:10px;">未有完成任務紀錄</div>`
        : dayData.quests
            .map(
              (q) => `
          <div class="detail-item-row">
            <div style="font-weight:800; font-size:0.95rem;">
              ${esc(q.icon)} ${esc(q.title)}
              <span style="font-size:0.75rem; background:#e0f2fe; color:#0369a1; padding:2px 7px; border-radius:99px; margin-left:4px;">
                ${esc(periodBadges[q.period] || "任務")}
              </span>
            </div>
            <div style="font-size:0.84rem; font-weight:900; color:#b45309; white-space:nowrap;">
              +${q.stars}⭐ +${q.coins}🪙 ${q.time ? `<span style="color:#94a3b8;font-weight:700;">(${esc(q.time)})</span>` : ""}
            </div>
          </div>`
            )
            .join("");

    const gamesHtml =
      dayData.games.length === 0
        ? `<div style="color:#94a3b8; font-size:0.9rem; font-weight:700; margin-bottom:10px;">未有遊戲挑戰紀錄</div>`
        : dayData.games
            .map((g) => {
              const dMeta = DIFFICULTY_META[g.difficulty] || DIFFICULTY_META.normal;
              return `
          <div class="detail-item-row">
            <div>
              <div style="font-weight:800; font-size:0.95rem;">
                ${esc(g.icon)} ${esc(g.title)}
                <span style="font-size:0.75rem; background:${dMeta.bg}; color:${dMeta.color}; padding:2px 8px; border-radius:99px; border:1px solid ${dMeta.color};">
                  ${esc(dMeta.badge)}
                </span>
              </div>
              <div style="font-size:0.8rem; color:#64748b; font-weight:700; margin-top:2px;">
                得分：${g.score}/${g.max_score} ｜ 用時：${Math.floor(g.duration_sec / 60)}分${g.duration_sec % 60}秒 ${g.time ? `｜ ${esc(g.time)}` : ""}
              </div>
            </div>
            <div>
              ${
                g.passed
                  ? `<span class="badge-role student">✅ 過關</span>`
                  : `<span class="badge-role" style="background:#fee2e2;color:#b91c1c;">💪 練習</span>`
              }
            </div>
          </div>`;
            })
            .join("");

    const redHtml =
      dayData.redemptions.length === 0
        ? ""
        : `<div style="font-weight:900; font-size:0.95rem; color:#be123c; margin:12px 0 6px;">🎁 當日兌換獎品：</div>` +
          dayData.redemptions
            .map(
              (r) => `
          <div class="detail-item-row">
            <div style="font-weight:800; font-size:0.92rem;">${esc(r.icon)} ${esc(r.title)}</div>
            <div style="font-size:0.82rem; font-weight:800; color:#c2410c;">${r.coin_cost > 0 ? `-${r.coin_cost}🪙` : "🏆 大獎"}</div>
          </div>`
            )
            .join("");

    detailBox.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <h4 style="font-size:1.2rem; font-weight:900; color:#92400e;">
          📅 ${m}月${d}日（星期${wk}）${isToday ? "· 今天" : ""}
        </h4>
        <span style="background:#fef3c7; color:#b45309; padding:4px 12px; border-radius:99px; font-size:0.86rem; font-weight:900;">
          任務獎勵 +${dayData.stars_earned}⭐ +${dayData.coins_earned}🪙
        </span>
      </div>

      <div style="font-weight:900; font-size:0.95rem; color:#15803d; margin-bottom:6px;">
        ✅ 完成任務（${dayData.quests.length} 項）：
      </div>
      ${questsHtml}

      <div style="font-weight:900; font-size:0.95rem; color:#1d4ed8; margin:12px 0 6px;">
        🎮 遊戲挑戰（${dayData.games.length} 次）：
      </div>
      ${gamesHtml}

      ${redHtml}
    `;
  }

  fetchAndRender();
}
