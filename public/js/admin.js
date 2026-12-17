/**
 * Full-Featured Admin Backend Control Center (管理員後台控制中心)
 * Supports:
 * - Student daily progress calendar inspection (🗓️ 查看學生日曆)
 * - Per-user default game difficulty configuration (算術 / 英文 / 中文 各自預設初階、標準或高階)
 * - 3-Tier (Easy / Normal / Hard) game parameter & question bank management
 * - Quests, Rewards, Milestones, RBAC User Permissions, and System Settings
 */

import { apiGet, apiPost, cropImageFileToDataUrl, renderAvatarHtml } from "./api.js";
import { playSfx } from "./audio.js";
import { mountProgressCalendar } from "./calendar.js";
import { DIFFICULTY_META, getSubjectMeta } from "./games/registry.js";

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function diffSelectOptions(selectedVal) {
  const cur = ["easy", "normal", "hard"].includes(selectedVal) ? selectedVal : "normal";
  return `
    <option value="easy" ${cur === "easy" ? "selected" : ""}>🌱 初階 (Easy)</option>
    <option value="normal" ${cur === "normal" ? "selected" : ""}>⭐ 標準 (Normal)</option>
    <option value="hard" ${cur === "hard" ? "selected" : ""}>🔥 高階 (Hard)</option>
  `;
}

export function renderAdminDashboard(container, currentUser, hooks = {}) {
  const perms = new Set(currentUser?.permissions || []);
  let activeTab = "overview"; // overview | quests | games | rewards | users | settings
  let selectedGameId = "math_monster";
  let editingTierKey = "normal"; // easy | normal | hard
  let questListPeriodTab = "daily"; // daily | weekly | monthly
  let questionListStageTab = 1; // 1 | 2 | 3
  let inspectingCalendarStudent = null;

  function mountShell() {
    container.innerHTML = `
      <div class="admin-shell">
        <div class="admin-header">
          <div>
            <h2 style="font-size:1.5rem; font-weight:900; color:#4c1d95;">
              🛠️ 小一奇幻學園 · 後台管理中心
            </h2>
            <p style="font-size:0.9rem; color:#64748b; font-weight:700; margin-top:4px;">
              目前登入：${renderAvatarHtml(currentUser.avatar, "xs")} <strong>${esc(currentUser.display_name)}</strong>
              <span class="badge-role ${esc(currentUser.role)}">${
      currentUser.role === "admin" ? "超級管理員 (Admin)" : "課程老師 (Editor)"
    }</span>
            </p>
          </div>
          <button type="button" class="chunky-btn btn-mint" id="adm-preview-btn">🎒 預覽學生觸控介面</button>
        </div>

        <div class="admin-tabs" id="adm-tabs">
          <button type="button" class="admin-tab ${activeTab === "overview" ? "active" : ""}" data-tab="overview">📊 學生進度、日曆與難度配置</button>
          <button type="button" class="admin-tab ${activeTab === "quests" ? "active" : ""}" data-tab="quests">📋 任務管理 (日/週/月)</button>
          <button type="button" class="admin-tab ${activeTab === "games" ? "active" : ""}" data-tab="games">🎮 遊戲分級難度與題庫</button>
          <button type="button" class="admin-tab ${activeTab === "rewards" ? "active" : ""}" data-tab="rewards">🎁 獎勵商店與大獎</button>
          ${
            perms.has("manage_users")
              ? `<button type="button" class="admin-tab ${activeTab === "users" ? "active" : ""}" data-tab="users">👥 用戶與權限管理</button>`
              : `<button type="button" class="admin-tab" disabled title="只有超級管理員可管理用戶權限" style="opacity:0.45;">🔒 用戶與權限 (僅限管理員)</button>`
          }
          ${
            perms.has("manage_settings")
              ? `<button type="button" class="admin-tab ${activeTab === "settings" ? "active" : ""}" data-tab="settings">⚙️ 系統設定與備份</button>`
              : ""
          }
        </div>

        <div id="adm-tab-body">
          <div class="loading-box">正在載入後台資料...</div>
        </div>
      </div>
    `;

    container.querySelector("#adm-preview-btn").addEventListener("click", () => {
      playSfx("tap");
      if (hooks.onPreviewStudentView) hooks.onPreviewStudentView();
    });

    container.querySelector("#adm-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".admin-tab");
      if (!btn || btn.disabled) return;
      playSfx("tap");
      activeTab = btn.dataset.tab;
      inspectingCalendarStudent = null;
      mountShell();
    });

    const bodyEl = container.querySelector("#adm-tab-body");
    if (activeTab === "overview") loadOverviewTab(bodyEl);
    else if (activeTab === "quests") loadQuestsTab(bodyEl);
    else if (activeTab === "games") loadGamesTab(bodyEl);
    else if (activeTab === "rewards") loadRewardsTab(bodyEl);
    else if (activeTab === "users") loadUsersTab(bodyEl);
    else if (activeTab === "settings") loadSettingsTab(bodyEl);
  }

  // ---------------- 1. OVERVIEW, STUDENT CALENDAR & PER-USER DIFFICULTY ----------------
  async function loadOverviewTab(box) {
    if (inspectingCalendarStudent) {
      box.innerHTML = `<div class="admin-card" id="adm-stu-cal-wrap"></div>`;
      mountProgressCalendar(box.querySelector("#adm-stu-cal-wrap"), {
        userId: inspectingCalendarStudent.id,
        showUserHeader: true,
        onClose: () => {
          inspectingCalendarStudent = null;
          loadOverviewTab(box);
        },
      });
      return;
    }

    const data = await apiGet("/api/admin/overview");
    const gameNames = {
      math_monster: "🔢 👾 九九乘法打怪獸",
      math_market: "🔢 🛒 超級市場小老闆",
      math_balance: "🔢 ⚖️ 天平數字怪獸",
      math_clock: "🔢 🕐 魔法時鐘小達人",
      english_match: "🔤 🫧 英文單字消消樂",
      english_phonics: "🔤 🚀 Phonics 拼字小火箭",
      english_sentence: "🔤 🚃 英文作句小火車",
      english_bingo: "🔤 🎯 Listening Bingo 聽音尋寶",
      chinese_sentence: "🀄 🚂 中文作句小火車",
      chinese_radical: "🀄 🪄 部首魔法師",
      chinese_writing: "🀄 🖌️ 魔法筆順畫室",
      chinese_measure: "🀄 🎈 量詞泡泡龍",
      gs_detective: "🌍 🔍 環保與生活小偵探",
      gs_hk_guide: "🌍 🗺️ 香港探索小導遊",
      gs_science_lab: "🌍 🔬 小小科學實驗室",
      gs_sorting: "🌍 ♻️ 分類小超人",
    };

    box.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-bottom:6px; font-weight:900;">👧👦 學生進度、學習日曆檢視與個人預設遊戲難度</h3>
        <p style="font-size:0.85rem; color:#64748b; margin-bottom:12px;">
          可在此為每位學生獨立設定三款遊戲的<strong>預設難度（初階／標準／高階）</strong>，學生進入遊戲時會自動預選該難度；亦可點選「🗓️ 查看日曆」檢視該生每天的任務與遊戲成果。
        </p>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>學生</th>
                <th>星星 / 金幣</th>
                <th>預設遊戲難度配置（修改後按儲存）</th>
                <th>學習日曆與獎懲</th>
              </tr>
            </thead>
            <tbody id="adm-stu-tbody"></tbody>
          </table>
        </div>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">⏳ 待家長／老師蓋章批核的任務</h3>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>學生</th>
                <th>提交任務</th>
                <th>待發獎勵</th>
                <th>提交時間</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="adm-pq-tbody"></tbody>
          </table>
        </div>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">🎟️ 獎品與大獎兌換審批</h3>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>學生</th>
                <th>兌換獎品</th>
                <th>花費金幣</th>
                <th>時間</th>
                <th>狀態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="adm-red-tbody"></tbody>
          </table>
        </div>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">🎮 最近遊戲挑戰紀錄（含挑戰難度）</h3>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>學生</th>
                <th>挑戰遊戲</th>
                <th>難度</th>
                <th>得分</th>
                <th>結果</th>
                <th>用時</th>
                <th>日期時間</th>
              </tr>
            </thead>
            <tbody>
              ${
                data.game_sessions.length === 0
                  ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">暫無遊戲紀錄</td></tr>`
                  : data.game_sessions
                      .map((s) => {
                        const dm = DIFFICULTY_META[s.difficulty || "normal"] || DIFFICULTY_META.normal;
                        return `
                    <tr>
                      <td>${renderAvatarHtml(s.student_avatar, "xs")} <strong>${esc(s.student_name)}</strong></td>
                      <td>${esc(gameNames[s.game_id] || s.game_id)}</td>
                      <td><span class="badge-role" style="background:${dm.bg};color:${dm.color};border:1px solid ${dm.color};">${esc(dm.badge)}</span></td>
                      <td><strong>${s.score} / ${s.max_score}</strong></td>
                      <td>${s.passed ? `<span class="badge-role student">✅ 過關</span>` : `<span class="badge-role" style="background:#fee2e2;color:#b91c1c;">未過關</span>`}</td>
                      <td>${Math.floor(s.duration_sec / 60)}分 ${s.duration_sec % 60}秒</td>
                      <td style="font-size:0.82rem;color:#64748b;">${esc(s.created_at.replace("T", " "))}</td>
                    </tr>`;
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    `;

    const stuBody = box.querySelector("#adm-stu-tbody");
    data.students.forEach((s) => {
      const prefs = s.difficulty_prefs || {};
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <div><span style="font-size:1.35rem;">${renderAvatarHtml(s.avatar, "sm")}</span> <strong>${esc(s.display_name)}</strong></div>
          <div style="font-size:0.78rem; color:#64748b;">帳號：<code>${esc(s.username)}</code> ｜ 已完成 ${s.total_quests_done} 項任務</div>
        </td>
        <td>
          <div style="color:#b45309; font-weight:900;">⭐ ${s.stars}</div>
          <div style="color:#c2410c; font-weight:900;">🪙 ${s.coins}</div>
        </td>
        <td>
          <div style="display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
            <label style="font-size:0.78rem; font-weight:800;">
              🀄中文
              <select class="js-dp-chi" style="padding:4px 6px; border-radius:8px; border:1.5px solid #cbd5e1; font-weight:700;">
                ${diffSelectOptions(prefs.chinese || prefs.default)}
              </select>
            </label>
            <label style="font-size:0.78rem; font-weight:800;">
              🔤英文
              <select class="js-dp-eng" style="padding:4px 6px; border-radius:8px; border:1.5px solid #cbd5e1; font-weight:700;">
                ${diffSelectOptions(prefs.english || prefs.default)}
              </select>
            </label>
            <label style="font-size:0.78rem; font-weight:800;">
              🔢數學
              <select class="js-dp-math" style="padding:4px 6px; border-radius:8px; border:1.5px solid #cbd5e1; font-weight:700;">
                ${diffSelectOptions(prefs.math || prefs.default)}
              </select>
            </label>
            <label style="font-size:0.78rem; font-weight:800;">
              🌍常識
              <select class="js-dp-gs" style="padding:4px 6px; border-radius:8px; border:1.5px solid #cbd5e1; font-weight:700;">
                ${diffSelectOptions(prefs.gs || prefs.default)}
              </select>
            </label>
            <button type="button" class="mini-btn primary js-save-dp">💾 儲存難度</button>
          </div>
        </td>
        <td>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <button type="button" class="mini-btn primary js-open-cal" style="background:#0891b2; border-color:#0e7490;">🗓️ 查看日曆</button>
            <button type="button" class="mini-btn success js-add-bonus">+10⭐+20🪙</button>
            <button type="button" class="mini-btn js-custom-adj">自訂獎懲</button>
          </div>
        </td>
      `;

      tr.querySelector(".js-save-dp").addEventListener("click", async () => {
        const cVal = tr.querySelector(".js-dp-chi").value;
        const eVal = tr.querySelector(".js-dp-eng").value;
        const mVal = tr.querySelector(".js-dp-math").value;
        const gVal = tr.querySelector(".js-dp-gs").value;
        await apiPost("/api/admin/students/difficulty", {
          user_id: s.id,
          difficulty_prefs: {
            default: cVal,
            chinese: cVal,
            english: eVal,
            math: mVal,
            gs: gVal,
          },
        });
        playSfx("correct");
        alert(`✅ 已更新「${s.display_name}」的四科統一預設難度！`);
      });

      tr.querySelector(".js-open-cal").addEventListener("click", () => {
        playSfx("tap");
        inspectingCalendarStudent = s;
        loadOverviewTab(box);
      });

      tr.querySelector(".js-add-bonus").addEventListener("click", async () => {
        await apiPost("/api/admin/students/adjust", { user_id: s.id, delta_stars: 10, delta_coins: 20 });
        loadOverviewTab(box);
      });

      tr.querySelector(".js-custom-adj").addEventListener("click", async () => {
        const ds = Number(prompt(`給 ${s.display_name} 增減幾多顆星星？（可輸入負數）`, "0") || "0");
        const dc = Number(prompt(`給 ${s.display_name} 增減幾多金幣？（可輸入負數）`, "0") || "0");
        await apiPost("/api/admin/students/adjust", { user_id: s.id, delta_stars: ds, delta_coins: dc });
        loadOverviewTab(box);
      });

      stuBody.appendChild(tr);
    });

    const pqBody = box.querySelector("#adm-pq-tbody");
    const pendingQuests = data.pending_quests || [];
    if (pendingQuests.length === 0) {
      pqBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#64748b;">目前沒有待批核的任務提交</td></tr>`;
    } else {
      pendingQuests.forEach((pq) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${renderAvatarHtml(pq.student_avatar, "xs")} <strong>${esc(pq.student_name)}</strong></td>
          <td>${esc(pq.quest_icon)} <strong>${esc(pq.quest_title)}</strong></td>
          <td>+${pq.star_reward}⭐ / +${pq.coin_reward}🪙</td>
          <td style="font-size:0.82rem;color:#64748b;">${esc((pq.completed_at || "").replace("T", " "))}</td>
          <td>
            <button type="button" class="mini-btn success js-pq-approve">✅ 蓋章批核</button>
            <button type="button" class="mini-btn danger js-pq-reject">↩️ 退回重做</button>
          </td>
        `;
        tr.querySelector(".js-pq-approve").addEventListener("click", async () => {
          await apiPost("/api/admin/quests/completions/resolve", { completion_id: pq.id, action: "approve" });
          playSfx("correct");
          loadOverviewTab(box);
        });
        tr.querySelector(".js-pq-reject").addEventListener("click", async () => {
          await apiPost("/api/admin/quests/completions/resolve", { completion_id: pq.id, action: "reject" });
          loadOverviewTab(box);
        });
        pqBody.appendChild(tr);
      });
    }

    const redBody = box.querySelector("#adm-red-tbody");
    if (data.redemptions.length === 0) {
      redBody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b;">暫時未有學生兌換獎品</td></tr>`;
    } else {
      data.redemptions.forEach((r) => {
        const tr = document.createElement("tr");
        const stHtml =
          r.status === "approved"
            ? `<span class="badge-role student">✅ 已派發</span>`
            : r.status === "cancelled"
            ? `<span class="badge-role" style="background:#fee2e2;color:#b91c1c;">↩️ 已取消</span>`
            : `<span class="badge-role admin">⏳ 待審批</span>`;
        tr.innerHTML = `
          <td>${renderAvatarHtml(r.student_avatar, "xs")} <strong>${esc(r.student_name)}</strong></td>
          <td>${esc(r.reward_icon)} ${esc(r.reward_title)}</td>
          <td>🪙 ${r.coin_cost}</td>
          <td style="font-size:0.82rem;color:#64748b;">${esc(r.created_at.replace("T", " "))}</td>
          <td>${stHtml}</td>
          <td>
            ${
              r.status === "pending"
                ? `<button type="button" class="mini-btn success js-approve">✅ 確認派發</button>
                   <button type="button" class="mini-btn danger js-cancel">↩️ 取消退幣</button>`
                : `—`
            }
          </td>
        `;
        const appBtn = tr.querySelector(".js-approve");
        if (appBtn) {
          appBtn.addEventListener("click", async () => {
            await apiPost("/api/admin/redemptions/resolve", { redemption_id: r.id, status: "approved" });
            loadOverviewTab(box);
          });
        }
        const canBtn = tr.querySelector(".js-cancel");
        if (canBtn) {
          canBtn.addEventListener("click", async () => {
            await apiPost("/api/admin/redemptions/resolve", { redemption_id: r.id, status: "cancelled" });
            loadOverviewTab(box);
          });
        }
        redBody.appendChild(tr);
      });
    }
  }

  // ---------------- 2. QUESTS MANAGEMENT ----------------
  async function loadQuestsTab(box) {
    const data = await apiGet("/api/admin/quests");
    const periodMap = { daily: "☀️ 每日任務", weekly: "🌈 每週任務", monthly: "🏆 每月任務" };
    const gameMap = {
      "": "無需遊戲（手動打卡）",
      "subject:chinese": "🀄 中文科挑戰（任一中文遊戲）",
      "subject:english": "🔤 英文科挑戰（任一英文遊戲）",
      "subject:math": "🔢 數學科挑戰（任一數學遊戲）",
      "subject:gs": "🌍 常識科挑戰（任一常識遊戲）",
      math_monster: "🔢 必須過關：九九乘法打怪獸",
      math_market: "🔢 必須過關：超級市場小老闆",
      math_balance: "🔢 必須過關：天平數字怪獸",
      math_clock: "🔢 必須過關：魔法時鐘小達人",
      english_match: "🔤 必須過關：英文單字消消樂",
      english_phonics: "🔤 必須過關：Phonics 拼字小火箭",
      english_sentence: "🔤 必須過關：英文作句小火車",
      english_bingo: "🔤 必須過關：Listening Bingo 聽音尋寶",
      chinese_sentence: "🀄 必須過關：中文作句小火車",
      chinese_radical: "🀄 必須過關：部首魔法師",
      chinese_writing: "🀄 必須過關：魔法筆順畫室",
      chinese_measure: "🀄 必須過關：量詞泡泡龍",
      gs_detective: "🌍 必須過關：環保與生活小偵探",
      gs_hk_guide: "🌍 必須過關：香港探索小導遊",
      gs_science_lab: "🌍 必須過關：小小科學實驗室",
      gs_sorting: "🌍 必須過關：分類小超人",
      any_game: "🎮 必須過關：任意網站遊戲",
    };

    box.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;" id="q-form-heading">➕ 新增／編輯任務</h3>
        <form id="adm-quest-form" class="form-grid-2">
          <input type="hidden" id="qf-id" value="" />
          <div>
            <label style="font-weight:800;font-size:0.85rem;">任務名稱</label>
            <input class="admin-input" id="qf-title" placeholder="例如：溫習英文生字 10 分鐘" required />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">任務週期</label>
            <select class="admin-select" id="qf-period">
              <option value="daily">☀️ 每日任務 (Daily)</option>
              <option value="weekly">🌈 每週任務 (Weekly)</option>
              <option value="monthly">🏆 每月任務 (Monthly)</option>
            </select>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">圖示 Emoji</label>
            <input class="admin-input" id="qf-icon" value="⭐" maxlength="4" />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">任務說明（支援廣東話朗讀）</label>
            <input class="admin-input" id="qf-desc" placeholder="詳細描述小一學生要完成的事項" />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">獎勵星星 ⭐</label>
            <input type="number" class="admin-input" id="qf-stars" value="5" min="0" />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">獎勵金幣 🪙</label>
            <input type="number" class="admin-input" id="qf-coins" value="5" min="0" />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">網站遊戲挑戰綁定</label>
            <select class="admin-select" id="qf-game">
              <option value="">無需遊戲（手動打卡完成）</option>
              <option value="subject:chinese">🀄 中文科挑戰（完成任一中文遊戲）</option>
              <option value="subject:english">🔤 英文科挑戰（完成任一英文遊戲）</option>
              <option value="subject:math">🔢 數學科挑戰（完成任一數學遊戲）</option>
              <option value="subject:gs">🌍 常識科挑戰（完成任一常識遊戲）</option>
              <option value="math_monster">🔢 指定遊戲：九九乘法打怪獸</option>
              <option value="math_market">🔢 必須過關：超級市場小老闆</option>
              <option value="math_balance">🔢 必須過關：天平數字怪獸</option>
              <option value="math_clock">🔢 必須過關：魔法時鐘小達人</option>
              <option value="english_match">🔤 必須過關：英文單字消消樂</option>
              <option value="english_phonics">🔤 必須過關：Phonics 拼字小火箭</option>
              <option value="english_sentence">🔤 必須過關：英文作句小火車</option>
              <option value="english_bingo">🔤 必須過關：Listening Bingo 聽音尋寶</option>
              <option value="english_story">🔤 必須過關：英文小故事劇場</option>
              <option value="chinese_sentence">🀄 必須過關：中文作句小火車</option>
              <option value="chinese_radical">🀄 必須過關：部首魔法師</option>
              <option value="chinese_writing">🀄 必須過關：魔法筆順畫室</option>
              <option value="chinese_measure">🀄 必須過關：量詞泡泡龍</option>
              <option value="gs_detective">🌍 必須過關：環保與生活小偵探</option>
              <option value="gs_hk_guide">🌍 必須過關：香港探索小導遊</option>
              <option value="gs_science_lab">🌍 必須過關：小小科學實驗室</option>
              <option value="gs_sorting">🌍 必須過關：分類小超人</option>
              <option value="any_game">🎮 必須過關：任意網站遊戲</option>
            </select>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">需過關次數（綁定遊戲時適用）</label>
            <input type="number" class="admin-input" id="qf-req-count" value="1" min="1" />
          </div>
          <div style="display:flex; align-items:center; gap:14px; padding-top:18px; flex-wrap:wrap;">
            <label style="font-weight:800;"><input type="checkbox" id="qf-active" checked /> 啟用此任務</label>
            <label style="font-weight:800; color:#b45309;"><input type="checkbox" id="qf-approval" /> 需家長／老師蓋章批核才派分</label>
          </div>
          <div style="display:flex; gap:8px; align-items:center; padding-top:14px;">
            <button type="submit" class="mini-btn primary" style="padding:10px 20px;">💾 儲存任務</button>
            <button type="button" class="mini-btn" id="qf-reset" style="padding:10px 16px;">取消編輯</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:10px; font-weight:900;">📋 現有任務列表（共 ${data.quests.length} 項）</h3>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;" id="adm-quest-period-tabs">
          <button type="button" class="admin-tab ${questListPeriodTab === "daily" ? "active" : ""}" data-qperiod="daily">
            ☀️ 每日任務 (${data.quests.filter((q) => q.period === "daily").length})
          </button>
          <button type="button" class="admin-tab ${questListPeriodTab === "weekly" ? "active" : ""}" data-qperiod="weekly">
            🌈 每週任務 (${data.quests.filter((q) => q.period === "weekly").length})
          </button>
          <button type="button" class="admin-tab ${questListPeriodTab === "monthly" ? "active" : ""}" data-qperiod="monthly">
            🏆 每月任務 (${data.quests.filter((q) => q.period === "monthly").length})
          </button>
        </div>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th>週期</th>
                <th>任務名稱</th>
                <th>獎勵</th>
                <th>完成條件</th>
                <th>狀態</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody id="adm-quest-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    box.querySelector("#adm-quest-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      await apiPost("/api/admin/quests/save", {
        id: box.querySelector("#qf-id").value || null,
        title: box.querySelector("#qf-title").value,
        period: box.querySelector("#qf-period").value,
        icon: box.querySelector("#qf-icon").value,
        description: box.querySelector("#qf-desc").value,
        star_reward: Number(box.querySelector("#qf-stars").value),
        coin_reward: Number(box.querySelector("#qf-coins").value),
        required_game_id: box.querySelector("#qf-game").value || null,
        required_count: Number(box.querySelector("#qf-req-count").value || 1),
        requires_approval: box.querySelector("#qf-approval").checked,
        active: box.querySelector("#qf-active").checked,
      });
      loadQuestsTab(box);
    });

    box.querySelector("#qf-reset").addEventListener("click", () => loadQuestsTab(box));

    box.querySelector("#adm-quest-period-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-qperiod]");
      if (!b) return;
      questListPeriodTab = b.dataset.qperiod;
      loadQuestsTab(box);
    });

    const tbody = box.querySelector("#adm-quest-tbody");
    const filteredQuests = data.quests.filter((q) => q.period === questListPeriodTab);
    if (filteredQuests.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#64748b;">此週期暫無任務</td></tr>`;
    }
    filteredQuests.forEach((q) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><strong>${esc(periodMap[q.period] || q.period)}</strong></td>
        <td>
          <div>${esc(q.icon)} <strong>${esc(q.title)}</strong></div>
          <div style="font-size:0.8rem; color:#64748b;">${esc(q.description)}</div>
        </td>
        <td>+${q.star_reward}⭐ / +${q.coin_reward}🪙</td>
        <td style="font-size:0.85rem;">${esc(gameMap[q.required_game_id || ""])}${
        q.required_game_id ? ` (${q.required_count}次)` : ""
      }</td>
        <td>${q.active ? `<span class="badge-role student">啟用中</span>` : `<span class="badge-role">已停用</span>`}</td>
        <td>
          <button type="button" class="mini-btn js-edit">✏️ 編輯</button>
          <button type="button" class="mini-btn danger js-del">🗑️ 刪除</button>
        </td>
      `;
      tr.querySelector(".js-edit").addEventListener("click", () => {
        box.querySelector("#q-form-heading").textContent = `✏️ 正在編輯任務：${q.title}`;
        box.querySelector("#qf-id").value = q.id;
        box.querySelector("#qf-title").value = q.title;
        box.querySelector("#qf-period").value = q.period;
        box.querySelector("#qf-icon").value = q.icon;
        box.querySelector("#qf-desc").value = q.description;
        box.querySelector("#qf-stars").value = q.star_reward;
        box.querySelector("#qf-coins").value = q.coin_reward;
        box.querySelector("#qf-game").value = q.required_game_id || "";
        box.querySelector("#qf-req-count").value = q.required_count || 1;
        box.querySelector("#qf-approval").checked = Boolean(q.requires_approval);
        box.querySelector("#qf-active").checked = Boolean(q.active);
        box.scrollIntoView({ behavior: "smooth" });
      });
      tr.querySelector(".js-del").addEventListener("click", async () => {
        if (!confirm(`確定刪除任務「${q.title}」？`)) return;
        await apiPost("/api/admin/quests/delete", { id: q.id });
        loadQuestsTab(box);
      });
      tbody.appendChild(tr);
    });
  }

  // ---------------- 3. MULTI-DIFFICULTY GAMES CONFIG & QUESTION BANKS ----------------
  async function loadGamesTab(box) {
    const data = await apiGet("/api/admin/games");
    const activeGame = data.games.find((g) => g.game_id === selectedGameId) || data.games[0];
    if (activeGame) selectedGameId = activeGame.game_id;
    const cfg = activeGame.config || {};
    const presets = cfg.difficulty_presets || {};
    const tCfg = presets[editingTierKey] || {};
    const gameQuestions = data.questions.filter((q) => q.game_id === selectedGameId);

    const stageTierLabels = {
      1: "🌱 初階題庫 (Stage 1)",
      2: "⭐ 標準題庫 (Stage 2)",
      3: "🔥 高階題庫 (Stage 3)",
    };

    let tierFieldsHtml = "";
    if (selectedGameId === "math_monster") {
      tierFieldsHtml = `
        <div>
          <label style="font-weight:800;font-size:0.85rem;">此難度顯示標籤</label>
          <input class="admin-input" id="tc-label" value="${esc(tCfg.label || "")}" required />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">算術題型模式</label>
          <select class="admin-select" id="tc-mode">
            <option value="p1_add_sub" ${tCfg.mode === "p1_add_sub" ? "selected" : ""}>香港小一加減法（10–50 以內加減）</option>
            <option value="easy_mult" ${tCfg.mode === "easy_mult" ? "selected" : ""}>初階九因歌（只考 2, 3, 4, 5, 10 乘法）</option>
            <option value="multiplication" ${tCfg.mode === "multiplication" ? "selected" : ""}>九九乘法表（2-9 進階九因歌）</option>
            <option value="mixed" ${tCfg.mode === "mixed" ? "selected" : ""}>加減乘混合挑戰</option>
          </select>
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">怪獸關卡數</label>
          <input type="number" class="admin-input" id="tc-stages" value="${tCfg.stages || 3}" min="1" max="5" />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">每隻怪獸題數</label>
          <input type="number" class="admin-input" id="tc-qps" value="${tCfg.questions_per_stage || 5}" min="2" max="12" />
        </div>
        <div style="padding-top:20px;">
          <label style="font-weight:800;"><input type="checkbox" id="tc-hint" ${tCfg.show_visual_hint !== false ? "checked" : ""} /> 允許點選蘋果陣列圖解小提示</label>
        </div>
      `;
    } else if (selectedGameId === "english_match") {
      tierFieldsHtml = `
        <div>
          <label style="font-weight:800;font-size:0.85rem;">此難度顯示標籤</label>
          <input class="admin-input" id="tc-label" value="${esc(tCfg.label || "")}" required />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">消消樂回合數</label>
          <input type="number" class="admin-input" id="tc-rounds" value="${tCfg.rounds || 3}" min="1" max="5" />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">每回合配對單字數</label>
          <input type="number" class="admin-input" id="tc-pairs" value="${tCfg.pairs_per_round || 6}" min="3" max="10" />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">涵蓋最高字庫等級</label>
          <select class="admin-select" id="tc-maxstage">
            <option value="1" ${Number(tCfg.max_stage) === 1 ? "selected" : ""}>只抽 Stage 1（初階基礎單字）</option>
            <option value="2" ${Number(tCfg.max_stage) === 2 ? "selected" : ""}>抽 Stage 1–2（初階＋標準單字）</option>
            <option value="3" ${Number(tCfg.max_stage || 3) === 3 ? "selected" : ""}>抽 Stage 1–3（包含高階長單字）</option>
          </select>
        </div>
        <div style="padding-top:20px;">
          <label style="font-weight:800;"><input type="checkbox" id="tc-enspeak" ${tCfg.auto_speak_english !== false ? "checked" : ""} /> 點選單字自動播放英文發音</label>
        </div>
      `;
    } else {
      tierFieldsHtml = `
        <div>
          <label style="font-weight:800;font-size:0.85rem;">此難度顯示標籤</label>
          <input class="admin-input" id="tc-label" value="${esc(tCfg.label || "")}" required />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">每次挑戰句子題數</label>
          <input type="number" class="admin-input" id="tc-qcount" value="${tCfg.questions_count || 8}" min="2" max="15" />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">過關所需答啱句數</label>
          <input type="number" class="admin-input" id="tc-passcnt" value="${tCfg.pass_correct || 5}" min="1" max="15" />
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">涵蓋最高句庫等級</label>
          <select class="admin-select" id="tc-maxstage">
            <option value="1" ${Number(tCfg.max_stage) === 1 ? "selected" : ""}>只抽 Stage 1（初階短句）</option>
            <option value="2" ${Number(tCfg.max_stage) === 2 ? "selected" : ""}>抽 Stage 1–2（初階＋標準句式）</option>
            <option value="3" ${Number(tCfg.max_stage || 3) === 3 ? "selected" : ""}>抽 Stage 1–3（包含高階複句）</option>
          </select>
        </div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">可用「提示下一個詞」次數 (99=無限)</label>
          <input type="number" class="admin-input" id="tc-maxhints" value="${tCfg.max_hints ?? 5}" min="0" max="99" />
        </div>
        <div style="padding-top:20px;">
          <label style="font-weight:800;"><input type="checkbox" id="tc-zhspeak" ${tCfg.auto_speak_cantonese !== false ? "checked" : ""} /> 自動廣東話朗讀詞語與句子</label>
        </div>
      `;
    }

    let questionFormHtml = "";
    if (selectedGameId === "english_match") {
      questionFormHtml = `
        <div><label style="font-weight:800;font-size:0.85rem;">英文生字 (Word)</label><input class="admin-input" id="gqf-word" placeholder="例如：strawberry" required /></div>
        <div><label style="font-weight:800;font-size:0.85rem;">中文意思</label><input class="admin-input" id="gqf-meaning" placeholder="例如：士多啤梨" required /></div>
        <div><label style="font-weight:800;font-size:0.85rem;">圖案 Emoji</label><input class="admin-input" id="gqf-emoji" value="🍓" /></div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">所屬難度題庫</label>
          <select class="admin-select" id="gqf-stage">
            <option value="1">🌱 初階題庫 (Stage 1)</option>
            <option value="2">⭐ 標準題庫 (Stage 2)</option>
            <option value="3">🔥 高階題庫 (Stage 3)</option>
          </select>
        </div>
      `;
    } else if (selectedGameId === "chinese_sentence" || selectedGameId === "english_sentence") {
      questionFormHtml = `
        <div><label style="font-weight:800;font-size:0.85rem;">情境 Emoji</label><input class="admin-input" id="gqf-emoji" value="🚂" /></div>
        <div><label style="font-weight:800;font-size:0.85rem;">中文提示</label><input class="admin-input" id="gqf-hint" placeholder="例如：我每天早上刷牙" required /></div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">所屬難度題庫</label>
          <select class="admin-select" id="gqf-stage">
            <option value="1">🌱 初階短句 (Stage 1)</option>
            <option value="2">⭐ 標準句子 (Stage 2)</option>
            <option value="3">🔥 高階長句 (Stage 3)</option>
          </select>
        </div>
        <div style="grid-column: 1 / -1;">
          <label style="font-weight:800;font-size:0.85rem;">句子詞語分段（請用「 / 」斜線隔開每張詞語卡，包括標點符號）</label>
          <input class="admin-input" id="gqf-segments" placeholder="例如：I / like / eating / apples / ." required />
        </div>
      `;
    } else {
      questionFormHtml = `
        <div><label style="font-weight:800;font-size:0.85rem;">自訂算式題目</label><input class="admin-input" id="gqf-mathq" placeholder="例如：6 × 7 = ?" required /></div>
        <div><label style="font-weight:800;font-size:0.85rem;">正確數字答案</label><input type="number" class="admin-input" id="gqf-mathans" placeholder="例如：42" required /></div>
        <div>
          <label style="font-weight:800;font-size:0.85rem;">所屬難度題庫</label>
          <select class="admin-select" id="gqf-stage">
            <option value="1">🌱 初階題庫 (Stage 1)</option>
            <option value="2">⭐ 標準題庫 (Stage 2)</option>
            <option value="3">🔥 高階題庫 (Stage 3)</option>
          </select>
        </div>
      `;
    }

    box.innerHTML = `
      <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px;" id="adm-game-switcher">
        ${data.games
          .map((g) => {
            const sm = getSubjectMeta(g.subject);
            return `
          <button type="button" class="chunky-btn ${g.game_id === selectedGameId ? "btn-primary" : "btn-gray"}" data-gid="${esc(g.game_id)}" style="min-height:48px; padding:8px 14px; font-size:0.95rem;">
            [${esc(sm.short)}] ${esc(g.icon)} ${esc(g.title)}
          </button>`;
          })
          .join("")}
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:10px; font-weight:900;">⚙️ 「${esc(activeGame.title)}」基本設定與三級難度參數微調</h3>
        <form id="adm-game-cfg-form" class="space-y-3">
          <div class="form-grid-2" style="margin-bottom:14px;">
            <div>
              <label style="font-weight:800;font-size:0.85rem;">遊戲顯示名稱</label>
              <input class="admin-input" id="gc-title" value="${esc(activeGame.title)}" required />
            </div>
            <div>
              <label style="font-weight:800;font-size:0.85rem;">副標題簡介</label>
              <input class="admin-input" id="gc-sub" value="${esc(activeGame.subtitle)}" required />
            </div>
            <div>
              <label style="font-weight:800;font-size:0.85rem;">全站後備預設難度（當用戶未特別指定時）</label>
              <select class="admin-select" id="gc-def-diff">
                ${diffSelectOptions(cfg.default_difficulty)}
              </select>
            </div>
            <div style="padding-top:22px;">
              <label style="font-weight:800;">
                <input type="checkbox" id="gc-allow-switch" ${cfg.allow_difficulty_switch !== false ? "checked" : ""} />
                允許學生在開始前自行切換其他難度（取消勾選則強制鎖定用戶配置難度）
              </label>
            </div>
          </div>

          <div style="border-top:2px dashed #cbd5e1; padding-top:14px; margin-bottom:12px;">
            <div style="font-weight:900; font-size:0.95rem; margin-bottom:10px; color:#334155;">
              🎚️ 點選要微調的難度等級（目前編輯：<strong>${DIFFICULTY_META[editingTierKey].badge}</strong>）：
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;" id="adm-tier-tabs">
              ${["easy", "normal", "hard"]
                .map(
                  (tk) => `
                <button type="button" class="admin-tab ${editingTierKey === tk ? "active" : ""}" data-tier="${tk}">
                  ${DIFFICULTY_META[tk].badge} 參數設定
                </button>`
                )
                .join("")}
            </div>

            <div class="form-grid-2">
              ${tierFieldsHtml}
              <div>
                <label style="font-weight:800;font-size:0.85rem;">此難度過關額外星星 ⭐</label>
                <input type="number" class="admin-input" id="tc-bstars" value="${tCfg.bonus_stars ?? 2}" min="0" />
              </div>
              <div>
                <label style="font-weight:800;font-size:0.85rem;">此難度過關額外金幣 🪙</label>
                <input type="number" class="admin-input" id="tc-bcoins" value="${tCfg.bonus_coins ?? 2}" min="0" />
              </div>
            </div>
          </div>

          <button type="submit" class="mini-btn primary" style="padding:10px 24px; font-size:0.95rem;">
            💾 儲存「${esc(activeGame.title)}」設定與 ${DIFFICULTY_META[editingTierKey].short} 參數
          </button>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">➕ 新增分級題庫至「${esc(activeGame.title)}」</h3>
        <form id="adm-gq-form" class="form-grid-2">
          ${questionFormHtml}
          <div style="display:flex; align-items:flex-end;">
            <button type="submit" class="mini-btn success" style="padding:10px 20px;">➕ 加入題庫</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:6px; font-weight:900;">📥 批次貼上匯入題庫（一次新增多題）</h3>
        <p style="font-size:0.84rem; color:#64748b; margin-bottom:10px;">
          每行一題，用逗號「<code>,</code>」分隔：
          ${
            selectedGameId === "english_match" || selectedGameId === "english_phonics"
              ? "格式：<code>英文單字, 中文解釋, Emoji</code>（例如：<code>apple, 蘋果, 🍎</code>）"
              : selectedGameId === "chinese_sentence" || selectedGameId === "english_sentence"
              ? "格式：<code>Emoji, 中文提示, 詞語1/詞語2/詞語3/。</code>"
              : selectedGameId === "chinese_radical"
              ? "格式：<code>部首, 部件, 合成字, 詞語例子, 部首意思, Emoji</code>"
              : "格式：<code>題目文字, 正確答案</code>"
          }
        </p>
        <div style="display:flex; gap:10px; align-items:center; margin-bottom:8px; flex-wrap:wrap;">
          <label style="font-weight:800; font-size:0.85rem;">匯入至難度：
            <select id="batch-stage" class="admin-select" style="width:auto; display:inline-block;">
              <option value="1">🌱 初階 (Stage 1)</option>
              <option value="2">⭐ 標準 (Stage 2)</option>
              <option value="3">🔥 高階 (Stage 3)</option>
            </select>
          </label>
          <button type="button" class="mini-btn primary" id="batch-import-btn" style="padding:8px 18px;">📥 立即批次匯入</button>
        </div>
        <textarea id="batch-textarea" class="admin-textarea" rows="4" placeholder="請貼上多行題目..."></textarea>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:10px; font-weight:900;">📚 目前分級題庫列表（共 ${gameQuestions.length} 題）</h3>
        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px;" id="adm-qstage-tabs">
          <button type="button" class="admin-tab ${questionListStageTab === 1 ? "active" : ""}" data-qstage="1">
            🌱 初階題庫 (${gameQuestions.filter((q) => q.stage === 1).length} 題)
          </button>
          <button type="button" class="admin-tab ${questionListStageTab === 2 ? "active" : ""}" data-qstage="2">
            ⭐ 標準題庫 (${gameQuestions.filter((q) => q.stage === 2).length} 題)
          </button>
          <button type="button" class="admin-tab ${questionListStageTab === 3 ? "active" : ""}" data-qstage="3">
            🔥 高階題庫 (${gameQuestions.filter((q) => q.stage === 3).length} 題)
          </button>
        </div>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr><th>難度分級</th><th>題目內容</th><th>操作</th></tr>
            </thead>
            <tbody id="adm-gq-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    box.querySelector("#adm-game-switcher").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-gid]");
      if (!b) return;
      selectedGameId = b.dataset.gid;
      loadGamesTab(box);
    });

    box.querySelector("#adm-tier-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-tier]");
      if (!b) return;
      editingTierKey = b.dataset.tier;
      loadGamesTab(box);
    });

    box.querySelector("#adm-game-cfg-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const updatedTier = {
        ...tCfg,
        label: box.querySelector("#tc-label").value.trim(),
        bonus_stars: Number(box.querySelector("#tc-bstars").value),
        bonus_coins: Number(box.querySelector("#tc-bcoins").value),
      };

      if (selectedGameId === "math_monster") {
        updatedTier.mode = box.querySelector("#tc-mode").value;
        updatedTier.stages = Number(box.querySelector("#tc-stages").value);
        updatedTier.questions_per_stage = Number(box.querySelector("#tc-qps").value);
        updatedTier.show_visual_hint = box.querySelector("#tc-hint").checked;
      } else if (selectedGameId === "english_match") {
        updatedTier.rounds = Number(box.querySelector("#tc-rounds").value);
        updatedTier.pairs_per_round = Number(box.querySelector("#tc-pairs").value);
        updatedTier.max_stage = Number(box.querySelector("#tc-maxstage").value);
        updatedTier.auto_speak_english = box.querySelector("#tc-enspeak").checked;
      } else {
        const qcEl = box.querySelector("#tc-qcount");
        const pcEl = box.querySelector("#tc-passcnt");
        const msEl = box.querySelector("#tc-maxstage");
        const mhEl = box.querySelector("#tc-maxhints");
        const zsEl = box.querySelector("#tc-zhspeak");
        if (qcEl) updatedTier.questions_count = Number(qcEl.value);
        if (pcEl) updatedTier.pass_correct = Number(pcEl.value);
        if (msEl) updatedTier.max_stage = Number(msEl.value);
        if (mhEl) updatedTier.max_hints = Number(mhEl.value);
        if (zsEl) updatedTier.auto_speak_cantonese = zsEl.checked;
      }

      const newCfg = {
        ...cfg,
        default_difficulty: box.querySelector("#gc-def-diff").value,
        allow_difficulty_switch: box.querySelector("#gc-allow-switch").checked,
        difficulty_presets: {
          ...presets,
          [editingTierKey]: updatedTier,
        },
      };

      await apiPost("/api/admin/games/config", {
        game_id: selectedGameId,
        title: box.querySelector("#gc-title").value,
        subtitle: box.querySelector("#gc-sub").value,
        icon: activeGame.icon,
        config: newCfg,
        active: true,
      });
      playSfx("correct");
      alert(`✅ 已儲存「${activeGame.title}」及 ${DIFFICULTY_META[editingTierKey].badge} 設定！`);
      loadGamesTab(box);
    });

    box.querySelector("#adm-gq-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const stage = Number(box.querySelector("#gqf-stage").value || 1);
      let payload = {};
      if (selectedGameId === "english_match") {
        payload = {
          word: box.querySelector("#gqf-word").value.trim(),
          meaning: box.querySelector("#gqf-meaning").value.trim(),
          emoji: box.querySelector("#gqf-emoji").value.trim() || "🌟",
        };
      } else if (selectedGameId === "chinese_sentence" || selectedGameId === "english_sentence") {
        const rawSegs = box.querySelector("#gqf-segments").value;
        const segments = rawSegs
          .split("/")
          .map((s) => s.trim())
          .filter(Boolean);
        if (segments.length < 2) {
          alert("請至少用「 / 」分成 2 張詞語卡！");
          return;
        }
        payload = {
          emoji: box.querySelector("#gqf-emoji").value.trim() || "🚂",
          hint: box.querySelector("#gqf-hint").value.trim(),
          segments,
        };
      } else {
        payload = {
          question: box.querySelector("#gqf-mathq").value.trim(),
          answer: Number(box.querySelector("#gqf-mathans").value),
        };
      }

      await apiPost("/api/admin/games/question/save", {
        game_id: selectedGameId,
        stage,
        data: payload,
        active: true,
      });
      loadGamesTab(box);
    });

    box.querySelector("#batch-import-btn").addEventListener("click", async () => {
      const raw = box.querySelector("#batch-textarea").value.trim();
      if (!raw) return;
      const stage = Number(box.querySelector("#batch-stage").value || 1);
      const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const items = [];

      for (const line of lines) {
        const parts = line.split(",").map((s) => s.trim());
        if (selectedGameId === "english_match" || selectedGameId === "english_phonics") {
          if (parts.length >= 2) {
            items.push({ word: parts[0], meaning: parts[1], emoji: parts[2] || "🌟", chunks: parts[0].split("") });
          }
        } else if (selectedGameId === "chinese_sentence" || selectedGameId === "english_sentence") {
          if (parts.length >= 3) {
            const segments = parts[2].split("/").map((s) => s.trim()).filter(Boolean);
            if (segments.length >= 2) {
              items.push({ emoji: parts[0] || "🚂", hint: parts[1], segments });
            }
          }
        } else if (selectedGameId === "chinese_radical") {
          if (parts.length >= 4) {
            items.push({
              radical: parts[0],
              part: parts[1],
              target_char: parts[2],
              word_example: parts[3],
              radical_meaning: parts[4] || "部首識字",
              emoji: parts[5] || "🪄",
              distractors: ["口", "木", "日"],
            });
          }
        } else if (parts.length >= 2) {
          items.push({ question: parts[0], answer: Number(parts[1]) || parts[1] });
        }
      }

      if (items.length === 0) {
        alert("⚠️ 無法解析任何題目，請檢查每行格式是否正確！");
        return;
      }
      const res = await apiPost("/api/admin/games/question/batch", {
        game_id: selectedGameId,
        stage,
        items,
      });
      playSfx("correct");
      alert(`✅ 成功批次匯入 ${res.inserted} 題至 Stage ${stage}！`);
      loadGamesTab(box);
    });

    box.querySelector("#adm-qstage-tabs").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-qstage]");
      if (!b) return;
      questionListStageTab = Number(b.dataset.qstage);
      loadGamesTab(box);
    });

    const qTbody = box.querySelector("#adm-gq-tbody");
    const stageQuestions = gameQuestions.filter((q) => q.stage === questionListStageTab);
    if (stageQuestions.length === 0) {
      qTbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:#64748b;">此難度分級暫無題目</td></tr>`;
    }
    stageQuestions.forEach((q) => {
      const tr = document.createElement("tr");
      let summary = "";
      if (selectedGameId === "english_match") {
        summary = `${esc(q.data.emoji)} <strong>${esc(q.data.word)}</strong> ＝ ${esc(q.data.meaning)}`;
      } else if (selectedGameId === "chinese_sentence" || selectedGameId === "english_sentence") {
        summary = `${esc(q.data.emoji)} [${esc((q.data.segments || []).join(" ｜ "))}] <span style="color:#64748b;">（提示：${esc(q.data.hint)}）</span>`;
      } else if (selectedGameId === "chinese_radical") {
        summary = `${esc(q.data.emoji)} <strong>${esc(q.data.radical)} + ${esc(q.data.part)} = ${esc(q.data.display_target || q.data.target_char)}</strong>（${esc(q.data.word_example)} · ${esc(q.data.radical_meaning)}）`;
      } else if (selectedGameId === "english_phonics") {
        summary = `${esc(q.data.emoji)} <strong>${esc(q.data.word)}</strong>（${esc(q.data.meaning)}）｜ Phonics: <code>${esc(q.data.phonics || "")}</code>`;
      } else if (selectedGameId === "math_market") {
        const t10 = Number(q.data.target10 || 0);
        const hkd = t10 % 10 === 0 ? `$${t10 / 10}` : `$${(t10 / 10).toFixed(2)}`;
        summary = `${esc(q.data.customer_emoji || "🛒")} <strong>${esc(q.data.prompt || q.data.question || "")}</strong> 👉 正確金額：<strong>${hkd}</strong>`;
      } else if (selectedGameId === "math_balance") {
        summary = `${esc(q.data.monster || "⚖️")} <strong>${esc(q.data.left_text)} ＝ ${esc(q.data.right_text)}</strong> 👉 答案：<strong>${esc(q.data.answer)}</strong>`;
      } else if (selectedGameId === "math_clock") {
        const hh = String(q.data.target_h || 12).padStart(2, "0");
        const mm = String(q.data.target_m || 0).padStart(2, "0");
        summary = `${esc(q.data.emoji || "🕐")} [${esc(q.data.mode)}] <strong>${esc(q.data.prompt)}</strong> 👉 <strong>${hh}:${mm}</strong>`;
      } else if (selectedGameId === "english_bingo") {
        summary = `${esc(q.data.emoji || "🎯")} <strong>${esc(q.data.word)}</strong>（${esc(q.data.hint_zh || "")}）｜ 🔊 <code>${esc(q.data.speak_text || "")}</code>`;
      } else if (selectedGameId === "english_story") {
        const sLen = (q.data.sentences || []).length;
        const qLen = (q.data.questions || []).length;
        summary = `${esc(q.data.emoji || "📖")} <strong>${esc(q.data.title_en)}</strong>（${esc(q.data.title_zh || "")}）· ${sLen} 句 · ${qLen} 題理解`;
      } else if (selectedGameId === "gs_hk_guide") {
        summary = `${esc(q.data.emoji)} [${esc(q.data.mode || "導遊")}] <strong>${esc(q.data.prompt)}</strong> 👉 ${esc((q.data.choices || [])[q.data.answer_idx || 0] || "")}`;
      } else if (selectedGameId === "gs_science_lab") {
        summary = `${esc(q.data.emoji)} [${esc(q.data.exp_type || "實驗")}] <strong>${esc(q.data.prompt)}</strong> 👉 ${esc((q.data.choices || [])[q.data.answer_idx || 0] || "")}`;
      } else if (selectedGameId === "chinese_writing") {
        summary = `${esc(q.data.emoji || "🖌️")} <strong>${esc(q.data.char)}</strong>（${esc(q.data.word)}）· ${(q.data.strokes || []).length} 畫`;
      } else if (selectedGameId === "chinese_measure") {
        summary = `${esc(q.data.emoji || "🎈")} ${esc(q.data.prefix)} <strong>[${esc(q.data.answer)}]</strong> ${esc(q.data.noun)}`;
      } else if (selectedGameId === "gs_sorting") {
        summary = `${esc(q.data.emoji || "♻️")} [${esc(q.data.theme_title)}] <strong>${esc(q.data.item)}</strong> 👉 ${esc(q.data.answer_bin)}`;
      } else if (selectedGameId === "gs_detective") {
        summary =
          q.data.qtype === "recycle"
            ? `${esc(q.data.emoji)} [回收分類] <strong>${esc(q.data.item)}</strong> 👉 ${esc(q.data.answer_bin)}`
            : `${esc(q.data.emoji)} [常識問答] <strong>${esc(q.data.question)}</strong>`;
      } else {
        summary = `<strong>${esc(q.data.question)}</strong> 👉 答案：<strong>${esc(q.data.answer)}</strong>`;
      }
      tr.innerHTML = `
        <td><strong>${esc(stageTierLabels[q.stage] || `Stage ${q.stage}`)}</strong></td>
        <td>${summary}</td>
        <td><button type="button" class="mini-btn danger">🗑️ 刪除</button></td>
      `;
      tr.querySelector("button").addEventListener("click", async () => {
        await apiPost("/api/admin/games/question/delete", { id: q.id });
        loadGamesTab(box);
      });
      qTbody.appendChild(tr);
    });
  }

  // ---------------- 4. REWARDS SHOP & GRAND MILESTONES ----------------
  async function loadRewardsTab(box) {
    const data = await apiGet("/api/admin/rewards");

    box.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">🎁 新增／管理「金幣獎勵小商店」獎品</h3>
        <form id="adm-rew-form" class="form-grid-2" style="margin-bottom:14px;">
          <input type="hidden" id="rf-id" value="" />
          <div><label style="font-weight:800;font-size:0.85rem;">獎品名稱</label><input class="admin-input" id="rf-title" placeholder="例如：去圖書館借漫畫" required /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">圖示 Emoji</label><input class="admin-input" id="rf-icon" value="🎁" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">所需金幣 🪙</label><input type="number" class="admin-input" id="rf-cost" value="100" min="1" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">說明</label><input class="admin-input" id="rf-desc" placeholder="獎品詳情" /></div>
          <div><button type="submit" class="mini-btn primary" style="padding:10px 20px;">💾 儲存商店獎品</button></div>
        </form>
        <table class="admin-table">
          <thead><tr><th>獎品</th><th>所需金幣</th><th>操作</th></tr></thead>
          <tbody id="adm-rew-tbody"></tbody>
        </table>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">👑 新增／管理「累積星星里程碑大獎寶箱」</h3>
        <form id="adm-ms-form" class="form-grid-2" style="margin-bottom:14px;">
          <input type="hidden" id="mf-id" value="" />
          <div><label style="font-weight:800;font-size:0.85rem;">寶箱名稱</label><input class="admin-input" id="mf-title" placeholder="例如：超級星際大獎" required /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">圖示 Emoji</label><input class="admin-input" id="mf-icon" value="👑" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">目標累積星星 ⭐</label><input type="number" class="admin-input" id="mf-stars" value="300" min="10" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">額外贈送金幣紅包 🪙</label><input type="number" class="admin-input" id="mf-bonus" value="100" min="0" /></div>
          <div style="grid-column: 1 / -1;"><label style="font-weight:800;font-size:0.85rem;">大獎內容描述</label><input class="admin-input" id="mf-desc" placeholder="例如：週末去主題樂園玩一日！" required /></div>
          <div><button type="submit" class="mini-btn primary" style="padding:10px 20px;">💾 儲存里程碑大獎</button></div>
        </form>
        <table class="admin-table">
          <thead><tr><th>寶箱名稱</th><th>目標星星</th><th>大獎內容</th><th>操作</th></tr></thead>
          <tbody id="adm-ms-tbody"></tbody>
        </table>
      </div>
    `;

    box.querySelector("#adm-rew-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      await apiPost("/api/admin/rewards/save", {
        id: box.querySelector("#rf-id").value || null,
        title: box.querySelector("#rf-title").value,
        icon: box.querySelector("#rf-icon").value,
        coin_cost: Number(box.querySelector("#rf-cost").value),
        description: box.querySelector("#rf-desc").value,
        stock: -1,
        active: true,
      });
      loadRewardsTab(box);
    });

    const rewTbody = box.querySelector("#adm-rew-tbody");
    data.rewards.forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${esc(r.icon)} <strong>${esc(r.title)}</strong> <span style="color:#64748b;font-size:0.82rem;">${esc(r.description)}</span></td>
        <td>🪙 ${r.coin_cost}</td>
        <td>
          <button type="button" class="mini-btn js-ed">✏️ 編輯</button>
          <button type="button" class="mini-btn danger js-del">🗑️</button>
        </td>
      `;
      tr.querySelector(".js-ed").addEventListener("click", () => {
        box.querySelector("#rf-id").value = r.id;
        box.querySelector("#rf-title").value = r.title;
        box.querySelector("#rf-icon").value = r.icon;
        box.querySelector("#rf-cost").value = r.coin_cost;
        box.querySelector("#rf-desc").value = r.description;
      });
      tr.querySelector(".js-del").addEventListener("click", async () => {
        if (!confirm(`確定刪除獎品「${r.title}」？`)) return;
        await apiPost("/api/admin/rewards/delete", { id: r.id });
        loadRewardsTab(box);
      });
      rewTbody.appendChild(tr);
    });

    box.querySelector("#adm-ms-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      await apiPost("/api/admin/milestones/save", {
        id: box.querySelector("#mf-id").value || null,
        title: box.querySelector("#mf-title").value,
        icon: box.querySelector("#mf-icon").value,
        target_stars: Number(box.querySelector("#mf-stars").value),
        bonus_coins: Number(box.querySelector("#mf-bonus").value),
        prize_desc: box.querySelector("#mf-desc").value,
        active: true,
      });
      loadRewardsTab(box);
    });

    const msTbody = box.querySelector("#adm-ms-tbody");
    data.milestones.forEach((m) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${esc(m.icon)} <strong>${esc(m.title)}</strong></td>
        <td>⭐ ${m.target_stars} 顆星 (+${m.bonus_coins}🪙)</td>
        <td style="font-size:0.86rem;">${esc(m.prize_desc)}</td>
        <td>
          <button type="button" class="mini-btn js-ed">✏️ 編輯</button>
          <button type="button" class="mini-btn danger js-del">🗑️</button>
        </td>
      `;
      tr.querySelector(".js-ed").addEventListener("click", () => {
        box.querySelector("#mf-id").value = m.id;
        box.querySelector("#mf-title").value = m.title;
        box.querySelector("#mf-icon").value = m.icon;
        box.querySelector("#mf-stars").value = m.target_stars;
        box.querySelector("#mf-bonus").value = m.bonus_coins;
        box.querySelector("#mf-desc").value = m.prize_desc;
      });
      tr.querySelector(".js-del").addEventListener("click", async () => {
        if (!confirm(`確定刪除里程碑「${m.title}」？`)) return;
        await apiPost("/api/admin/milestones/delete", { id: m.id });
        loadRewardsTab(box);
      });
      msTbody.appendChild(tr);
    });
  }

  // ---------------- 5. USERS, ROLE PERMISSIONS & DEFAULT DIFFICULTY (ADMIN ONLY) ----------------
  async function loadUsersTab(box) {
    const data = await apiGet("/api/admin/users");

    box.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-bottom:6px; font-weight:900;" id="uf-heading">👥 新增／管理用戶帳號、角色權限與預設遊戲難度</h3>
        <p style="font-size:0.86rem; color:#64748b; margin-bottom:14px;">
          權限說明：<strong>學生 (student)</strong> 使用頭像＋4位PIN碼登入前端；<strong>課程老師 (editor)</strong> 可登入後台修改任務、題庫與學生難度；<strong>超級管理員 (admin)</strong> 擁有完整權限與用戶管理權。
        </p>
        <form id="adm-user-form" class="form-grid-2">
          <input type="hidden" id="uf-id" value="" />
          <div><label style="font-weight:800;font-size:0.85rem;">登入帳號代號 (Username)</label><input class="admin-input" id="uf-uname" placeholder="例如：ming1a" required /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">顯示姓名</label><input class="admin-input" id="uf-dname" placeholder="例如：小明 (1A班)" required /></div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">頭像 Emoji 或相片網址</label>
            <div style="display:flex; gap:6px; align-items:center;">
              <input class="admin-input" id="uf-avatar" value="🐯" style="flex:1;" />
              <label class="mini-btn primary" style="cursor:pointer; white-space:nowrap;" title="上傳或自拍頭像（需先點選編輯現有用戶）">
                📸 換相片
                <input type="file" id="uf-avatar-file" accept="image/*" hidden />
              </label>
            </div>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">角色權限 (Role)</label>
            <select class="admin-select" id="uf-role">
              <option value="student">🎒 小一學生 (student - 僅限學生樂園)</option>
              <option value="editor">👩‍🏫 課程老師／協作員 (editor - 管理課程與任務)</option>
              <option value="admin">👑 超級管理員 (admin - 完整權限與用戶管理)</option>
            </select>
          </div>
          <div><label style="font-weight:800;font-size:0.85rem;">學生 4 位數字 PIN 碼（留空則不修改／預設1234）</label><input class="admin-input" id="uf-pin" placeholder="例如：1234" pattern="\\d{4}" maxlength="4" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">後台管理密碼（管理員／老師必填，編輯時留空不改）</label><input type="password" class="admin-input" id="uf-pwd" placeholder="設定後台登入密碼" /></div>

          <div><label style="font-weight:800;font-size:0.85rem;">⭐ 累積星星數（可直接修改）</label><input type="number" class="admin-input" id="uf-stars" value="0" min="0" /></div>
          <div><label style="font-weight:800;font-size:0.85rem;">🪙 金幣錢包數（可直接修改）</label><input type="number" class="admin-input" id="uf-coins" value="0" min="0" /></div>

          <div>
            <label style="font-weight:800;font-size:0.85rem;">🀄 中文科預設難度（統一套用至所有中文遊戲）</label>
            <select class="admin-select" id="uf-diff-chi">${diffSelectOptions("normal")}</select>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">🔤 英文科預設難度（統一套用至所有英文遊戲）</label>
            <select class="admin-select" id="uf-diff-eng">${diffSelectOptions("normal")}</select>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">🔢 數學科預設難度（統一套用至所有數學遊戲）</label>
            <select class="admin-select" id="uf-diff-math">${diffSelectOptions("normal")}</select>
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">🌍 常識科預設難度（統一套用至所有常識遊戲）</label>
            <select class="admin-select" id="uf-diff-gs">${diffSelectOptions("normal")}</select>
          </div>

          <div style="padding-top:18px;"><label style="font-weight:800;"><input type="checkbox" id="uf-active" checked /> 帳號啟用中</label></div>
          <div style="grid-column: 1 / -1; padding-top:8px; display:flex; gap:8px;">
            <button type="submit" class="mini-btn primary" style="padding:10px 20px;">💾 儲存用戶、權限與難度配置</button>
            <button type="button" class="mini-btn" id="uf-cancel">清除重填</button>
          </div>
        </form>
      </div>

      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">🔐 所有系統用戶列表</h3>
        <div style="overflow-x:auto;">
          <table class="admin-table">
            <thead>
              <tr><th>用戶</th><th>帳號代號</th><th>角色權限</th><th>⭐ 星星 / 🪙 金幣</th><th>預設難度 (中/英/數/常)</th><th>狀態</th><th>操作</th></tr>
            </thead>
            <tbody id="adm-users-tbody"></tbody>
          </table>
        </div>
      </div>
    `;

    box.querySelector("#adm-user-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const dc = box.querySelector("#uf-diff-chi").value;
      const de = box.querySelector("#uf-diff-eng").value;
      const dm = box.querySelector("#uf-diff-math").value;
      const dg = box.querySelector("#uf-diff-gs").value;
      try {
        await apiPost("/api/admin/users/save", {
          id: box.querySelector("#uf-id").value || null,
          username: box.querySelector("#uf-uname").value,
          display_name: box.querySelector("#uf-dname").value,
          avatar: box.querySelector("#uf-avatar").value,
          role: box.querySelector("#uf-role").value,
          pin: box.querySelector("#uf-pin").value,
          password: box.querySelector("#uf-pwd").value,
          stars: Number(box.querySelector("#uf-stars").value || 0),
          coins: Number(box.querySelector("#uf-coins").value || 0),
          difficulty_prefs: {
            default: dc,
            chinese: dc,
            english: de,
            math: dm,
            gs: dg,
          },
          active: box.querySelector("#uf-active").checked,
        });
        loadUsersTab(box);
      } catch (err) {
        alert(err.message);
      }
    });

    box.querySelector("#uf-cancel").addEventListener("click", () => loadUsersTab(box));

    box.querySelector("#uf-avatar-file").addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      const uid = box.querySelector("#uf-id").value;
      if (!file) return;
      if (!uid) {
        alert("請先點選下方列表中的「✏️ 編輯」現有用戶，再上傳該用戶相片；或先建立用戶後再上傳相片！");
        e.target.value = "";
        return;
      }
      try {
        const dataUrl = await cropImageFileToDataUrl(file, 256, 0.86);
        const res = await apiPost("/api/profile/avatar", { user_id: Number(uid), image_data_url: dataUrl });
        box.querySelector("#uf-avatar").value = res.avatar;
        playSfx("correct");
        loadUsersTab(box);
      } catch (err) {
        alert(err.message || "上傳頭像失敗");
      }
    });

    const tbody = box.querySelector("#adm-users-tbody");
    data.users.forEach((u) => {
      const p = u.difficulty_prefs || {};
      const shortLbl = (k) => (DIFFICULTY_META[k] ? DIFFICULTY_META[k].badge : "⭐ 標準");
      const diffSummary =
        u.role === "student"
          ? `${shortLbl(p.chinese)} / ${shortLbl(p.english)} / ${shortLbl(p.math)} / ${shortLbl(p.gs)}`
          : "—";

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><span style="font-size:1.35rem;">${renderAvatarHtml(u.avatar, "sm")}</span> <strong>${esc(u.display_name)}</strong></td>
        <td><code>${esc(u.username)}</code></td>
        <td><span class="badge-role ${esc(u.role)}">${esc(u.role)}</span></td>
        <td style="font-weight:800;">⭐ ${u.stars} / 🪙 ${u.coins}</td>
        <td style="font-size:0.82rem;">${esc(diffSummary)}</td>
        <td>${u.active ? "✅ 啟用" : "⛔ 停用"}</td>
        <td>
          <button type="button" class="mini-btn js-ed">✏️ 編輯</button>
          ${u.id !== currentUser.id ? `<button type="button" class="mini-btn danger js-del">🗑️ 刪除</button>` : ""}
        </td>
      `;
      tr.querySelector(".js-ed").addEventListener("click", () => {
        box.querySelector("#uf-heading").textContent = `✏️ 編輯用戶：${u.display_name}`;
        box.querySelector("#uf-id").value = u.id;
        box.querySelector("#uf-uname").value = u.username;
        box.querySelector("#uf-dname").value = u.display_name;
        box.querySelector("#uf-avatar").value = u.avatar;
        box.querySelector("#uf-role").value = u.role;
        box.querySelector("#uf-pin").value = "";
        box.querySelector("#uf-pwd").value = "";
        box.querySelector("#uf-stars").value = u.stars ?? 0;
        box.querySelector("#uf-coins").value = u.coins ?? 0;
        box.querySelector("#uf-diff-chi").value = p.chinese || p.default || "normal";
        box.querySelector("#uf-diff-eng").value = p.english || p.default || "normal";
        box.querySelector("#uf-diff-math").value = p.math || p.default || "normal";
        box.querySelector("#uf-diff-gs").value = p.gs || p.default || "normal";
        box.querySelector("#uf-active").checked = Boolean(u.active);
        box.scrollIntoView({ behavior: "smooth" });
      });
      const delBtn = tr.querySelector(".js-del");
      if (delBtn) {
        delBtn.addEventListener("click", async () => {
          if (!confirm(`確定刪除帳號「${u.display_name}」？`)) return;
          try {
            await apiPost("/api/admin/users/delete", { id: u.id });
            loadUsersTab(box);
          } catch (err) {
            alert(err.message);
          }
        });
      }
      tbody.appendChild(tr);
    });
  }

  // ---------------- 6. SYSTEM SETTINGS & BACKUP ----------------
  async function loadSettingsTab(box) {
    const boot = await apiGet("/api/bootstrap");
    const s = boot.settings || {};

    box.innerHTML = `
      <div class="admin-card">
        <h3 style="margin-bottom:12px; font-weight:900;">⚙️ 學園外觀、音樂與系統設定</h3>
        <form id="adm-set-form" class="form-grid-2">
          <div>
            <label style="font-weight:800;font-size:0.85rem;">網站學園名稱</label>
            <input class="admin-input" id="sf-name" value="${esc(s.academy_name || "🌈 小一奇幻學園")}" required />
          </div>
          <div>
            <label style="font-weight:800;font-size:0.85rem;">首頁歡迎鼓勵標語</label>
            <input class="admin-input" id="sf-banner" value="${esc(s.welcome_banner || "")}" required />
          </div>
          <div style="padding-top:12px;">
            <label style="font-weight:800;"><input type="checkbox" id="sf-bgm" ${s.bgm_default_on !== false ? "checked" : ""} /> 學生登入後自動播放輕鬆背景音樂</label>
          </div>
          <div style="padding-top:12px;">
            <label style="font-weight:800;"><input type="checkbox" id="sf-tts" ${s.tts_enabled !== false ? "checked" : ""} /> 預設開啟廣東話／英文語音朗讀輔助</label>
          </div>
          <div style="padding-top:12px;">
            <label style="font-weight:800;"><input type="checkbox" id="sf-pinhint" ${s.show_pin_hint_on_login !== false ? "checked" : ""} /> 在登入畫面顯示體驗預設 PIN 碼提示 (1234)</label>
          </div>
          <div style="grid-column: 1 / -1; padding-top:10px; display:flex; gap:12px; flex-wrap:wrap; align-items:center;">
            <button type="submit" class="mini-btn primary" style="padding:10px 22px;">💾 儲存系統設定</button>
            <button type="button" class="mini-btn success" id="sf-export-btn" style="padding:10px 20px;">📥 下載題庫與設定 JSON 備份</button>
            <label class="mini-btn" style="padding:10px 20px; cursor:pointer; background:#fef3c7; border-color:#f59e0b; color:#92400e;">
              📤 上傳 JSON 備份還原
              <input type="file" id="sf-import-file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </form>
      </div>
    `;

    box.querySelector("#adm-set-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const res = await apiPost("/api/admin/settings/save", {
        settings: {
          academy_name: box.querySelector("#sf-name").value.trim(),
          welcome_banner: box.querySelector("#sf-banner").value.trim(),
          bgm_default_on: box.querySelector("#sf-bgm").checked,
          tts_enabled: box.querySelector("#sf-tts").checked,
          show_pin_hint_on_login: box.querySelector("#sf-pinhint").checked,
        },
      });
      if (hooks.onSettingsUpdated) hooks.onSettingsUpdated(res.settings);
      alert("✅ 系統設定已儲存並即時生效！");
    });

    box.querySelector("#sf-export-btn").addEventListener("click", async () => {
      const dump = await apiGet("/api/admin/export");
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hk_p1_quest_backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    box.querySelector("#sf-import-file").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const res = await apiPost("/api/admin/import", { data: parsed });
        alert(
          `✅ JSON 備份匯入還原完成！\n新增任務：${res.imported.quests} 項\n新增題目：${res.imported.questions} 題\n新增獎品：${res.imported.rewards} 項`
        );
        loadSettingsTab(box);
      } catch (err) {
        alert(`⚠️ 匯入失敗：${err.message}`);
      }
    });
  }

  mountShell();
}
