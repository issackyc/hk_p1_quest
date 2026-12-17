/**
 * Main SPA Application Controller for HK P.1 Quest Academy (小一奇幻學園)
 */

import { apiGet, apiPost, cropImageFileToDataUrl, renderAvatarHtml, setToken } from "./api.js";
import {
  isBgmPlaying,
  isTtsEnabled,
  playSfx,
  setTtsEnabled,
  speakText,
  startBgm,
  stopBgm,
  toggleBgm,
} from "./audio.js";
import { getGamePlugin, launchGameWithDifficultySelector, DIFFICULTY_META, SUBJECT_META, getSubjectMeta } from "./games/registry.js";
import { renderAdminDashboard } from "./admin.js";
import { mountProgressCalendar } from "./calendar.js";
import { flyCurrencyToTopbar, initGlobalTapSparkles, spawnFloatingText, spawnTapBurst } from "./fx.js";
import { mountMistakeReview } from "./mistakes.js";
import { mountPkMode } from "./pk.js";

const appState = {
  settings: {},
  students: [],
  currentUser: null,
  dashboard: null,
  activeTab: "daily", // daily | weekly | monthly | arcade | calendar | rewards
  arcadeSubjectFilter: "all", // all | chinese | english | math | gs
  viewMode: "portal", // login | portal | game | admin
  pinTargetStudent: null,
  pinBuffer: "",
};

const appRoot = document.getElementById("app-root");

// ---------------- CONFETTI & CELEBRATION MODAL ----------------
const confettiCanvas = document.getElementById("confetti-canvas");
const cctx = confettiCanvas.getContext("2d");
let confettiList = [];
let confettiFrame = null;

export function launchConfetti() {
  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;
  const colors = ["#ffb703", "#ff6b6b", "#2ec4b6", "#3a86ff", "#9b5de5", "#38b000"];
  for (let i = 0; i < 130; i++) {
    confettiList.push({
      x: confettiCanvas.width / 2 + (Math.random() - 0.5) * 200,
      y: confettiCanvas.height * 0.42,
      vx: (Math.random() - 0.5) * 18,
      vy: -Math.random() * 16 - 5,
      size: Math.random() * 9 + 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 12,
      alpha: 1,
    });
  }
  if (!confettiFrame) animateConfetti();
}

function animateConfetti() {
  cctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiList.forEach((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.35;
    p.rot += p.vr;
    if (p.y > confettiCanvas.height - 80) p.alpha -= 0.03;
    cctx.save();
    cctx.globalAlpha = Math.max(0, p.alpha);
    cctx.translate(p.x, p.y);
    cctx.rotate((p.rot * Math.PI) / 180);
    cctx.fillStyle = p.color;
    cctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
    cctx.restore();
  });
  confettiList = confettiList.filter((p) => p.alpha > 0);
  confettiFrame = confettiList.length > 0 ? requestAnimationFrame(animateConfetti) : null;
}

export function showCelebration(emoji, title, htmlBody) {
  document.getElementById("cel-emoji").textContent = emoji;
  document.getElementById("cel-title").textContent = title;
  document.getElementById("cel-body").innerHTML = htmlBody;
  document.getElementById("celebrate-modal").classList.remove("hidden");
}

document.getElementById("cel-ok-btn").addEventListener("click", () => {
  playSfx("tap");
  document.getElementById("celebrate-modal").classList.add("hidden");
});

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

// ---------------- TOPBAR SYNC ----------------
function syncTopbar() {
  const title = appState.settings.academy_name || "🌈 小一奇幻學園";
  document.getElementById("academy-title").textContent = title.replace(/^🌈\s*/, "");

  const u = appState.currentUser;
  const statsBar = document.getElementById("user-stats-bar");
  const adminBtn = document.getElementById("goto-admin-btn");
  const staffTrigger = document.getElementById("staff-login-open-btn");
  const logoutBtn = document.getElementById("logout-btn");

  if (!u) {
    document.body.className = "";
    statsBar.classList.add("hidden");
    adminBtn.classList.add("hidden");
    logoutBtn.classList.add("hidden");
    staffTrigger.classList.remove("hidden");
  } else {
    const theme = (u.cosmetics && u.cosmetics.theme) || "sky";
    document.body.className = theme !== "sky" ? `theme-${theme}` : "";
    statsBar.classList.remove("hidden");
    logoutBtn.classList.remove("hidden");
    staffTrigger.classList.add("hidden");

    document.getElementById("nav-avatar").innerHTML = renderAvatarHtml(u.avatar, "sm");
    document.getElementById("nav-avatar").style.cursor = "pointer";
    document.getElementById("nav-avatar").title = "點擊更換頭像";
    document.getElementById("nav-avatar").onclick = () => openAvatarPickerModal();
    document.getElementById("nav-name").textContent = u.display_name;
    document.getElementById("nav-stars").textContent = u.stars;
    document.getElementById("nav-coins").textContent = u.coins;

    const canAdmin = (u.permissions || []).includes("access_admin");
    if (canAdmin) {
      adminBtn.classList.remove("hidden");
      adminBtn.textContent = appState.viewMode === "admin" ? "🎒 返回學生畫面" : "🛠️ 管理後台";
    } else {
      adminBtn.classList.add("hidden");
    }
  }

  const bgmBtn = document.getElementById("bgm-toggle-btn");
  bgmBtn.classList.toggle("active", isBgmPlaying());

  const ttsBtn = document.getElementById("tts-toggle-btn");
  ttsBtn.classList.toggle("active", isTtsEnabled());
}

// ---------------- TOPBAR EVENTS ----------------
document.getElementById("bgm-toggle-btn").addEventListener("click", () => {
  const on = toggleBgm();
  if (on) playSfx("tap");
  syncTopbar();
});

document.getElementById("tts-toggle-btn").addEventListener("click", () => {
  setTtsEnabled(!isTtsEnabled());
  playSfx("tap");
  syncTopbar();
});

document.getElementById("brand-home-btn").addEventListener("click", () => {
  if (!appState.currentUser) {
    renderLoginScreen();
  } else if ((appState.currentUser.permissions || []).includes("access_admin") && appState.viewMode === "admin") {
    openAdminView();
  } else {
    loadAndRenderStudentPortal();
  }
});

document.getElementById("goto-admin-btn").addEventListener("click", () => {
  playSfx("tap");
  if (appState.viewMode === "admin") {
    loadAndRenderStudentPortal();
  } else {
    openAdminView();
  }
});

document.getElementById("logout-btn").addEventListener("click", async () => {
  playSfx("tap");
  try {
    await apiPost("/api/auth/logout");
  } catch {}
  setToken("");
  appState.currentUser = null;
  appState.dashboard = null;
  appState.viewMode = "login";
  stopBgm();
  await initGlobalTapSparkles();
bootstrapApp();
});

// ---------------- LOGIN SCREEN & PIN PAD ----------------
function renderLoginScreen() {
  appState.viewMode = "login";
  syncTopbar();

  const banner = appState.settings.welcome_banner || "歡迎來到小一奇幻學園！點選你嘅頭像開始今日嘅挑戰啦！";
  const showPinHint = appState.settings.show_pin_hint_on_login !== false;
  document.getElementById("pin-hint-text").classList.toggle("hidden", !showPinHint);

  appRoot.innerHTML = `
    <div class="login-hero">
      <h1>${escapeHtml(appState.settings.academy_name || "🌈 小一奇幻學園")}</h1>
      <div class="welcome-banner-pill">${escapeHtml(banner)}</div>
    </div>

    <h2 class="avatar-grid-title">👆 小朋友，請點選你嘅頭像登入：</h2>
    <div class="student-avatar-grid" id="student-avatar-grid"></div>
  `;

  const grid = document.getElementById("student-avatar-grid");
  if (appState.students.length === 0) {
    grid.innerHTML = `<div class="loading-box">目前未有學生帳號，請點選右上角「家長／老師後台」新增學生。</div>`;
    return;
  }

  appState.students.forEach((stu) => {
    const card = document.createElement("div");
    card.className = "student-login-card";
    card.innerHTML = `
      <div class="big-avatar-circle">${renderAvatarHtml(stu.avatar, "lg")}</div>
      <div class="student-card-name">${escapeHtml(stu.display_name)}</div>
      <div class="student-card-stars">⭐ ${stu.stars} 顆星 ｜ 🪙 ${stu.coins}</div>
    `;
    card.addEventListener("click", () => openPinModal(stu));
    grid.appendChild(card);
  });
}

function openPinModal(student) {
  playSfx("tap");
  appState.pinTargetStudent = student;
  appState.pinBuffer = "";
  document.getElementById("pin-modal-avatar").innerHTML = renderAvatarHtml(student.avatar, "md");
  document.getElementById("pin-modal-name").textContent = `你好，${student.display_name}！`;
  document.getElementById("pin-error-msg").textContent = "";
  updatePinDots();
  document.getElementById("pin-modal").classList.remove("hidden");
  speakText(`你好呀，${student.display_name.split("(")[0]}，請輸入你嘅四位密碼！`, "zh-HK");
}

function updatePinDots() {
  const dots = document.querySelectorAll("#pin-dots .pin-dot");
  dots.forEach((d, idx) => {
    d.classList.toggle("filled", idx < appState.pinBuffer.length);
  });
}

document.getElementById("pin-close-btn").addEventListener("click", () => {
  document.getElementById("pin-modal").classList.add("hidden");
});

document.getElementById("pin-keypad").addEventListener("click", async (e) => {
  const btn = e.target.closest(".pin-key");
  if (!btn || !appState.pinTargetStudent) return;
  playSfx("tap");

  const digit = btn.dataset.digit;
  const action = btn.dataset.action;

  if (action === "clear") {
    appState.pinBuffer = "";
    document.getElementById("pin-error-msg").textContent = "";
    updatePinDots();
    return;
  }
  if (action === "back") {
    appState.pinBuffer = appState.pinBuffer.slice(0, -1);
    updatePinDots();
    return;
  }

  if (digit !== undefined && appState.pinBuffer.length < 4) {
    appState.pinBuffer += digit;
    updatePinDots();

    if (appState.pinBuffer.length === 4) {
      try {
        const res = await apiPost("/api/auth/pin-login", {
          user_id: appState.pinTargetStudent.id,
          pin: appState.pinBuffer,
        });
        setToken(res.token);
        appState.currentUser = res.user;
        document.getElementById("pin-modal").classList.add("hidden");
        playSfx("fanfare");
        if (appState.settings.bgm_default_on !== false && !isBgmPlaying()) {
          startBgm();
        }
        await loadAndRenderStudentPortal();
      } catch (err) {
        playSfx("wrong");
        document.getElementById("pin-error-msg").textContent = err.message;
        appState.pinBuffer = "";
        setTimeout(updatePinDots, 320);
      }
    }
  }
});

// ---------------- STAFF / ADMIN LOGIN MODAL ----------------
document.getElementById("staff-login-open-btn").addEventListener("click", () => {
  playSfx("tap");
  document.getElementById("staff-error-msg").textContent = "";
  document.getElementById("staff-modal").classList.remove("hidden");
});

document.getElementById("staff-close-btn").addEventListener("click", () => {
  document.getElementById("staff-modal").classList.add("hidden");
});

document.getElementById("staff-login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("staff-username").value.trim();
  const password = document.getElementById("staff-password").value;
  try {
    const res = await apiPost("/api/auth/staff-login", { username, password });
    setToken(res.token);
    appState.currentUser = res.user;
    document.getElementById("staff-modal").classList.add("hidden");
    document.getElementById("staff-password").value = "";
    playSfx("correct");
    openAdminView();
  } catch (err) {
    playSfx("wrong");
    document.getElementById("staff-error-msg").textContent = err.message;
  }
});

// ---------------- STUDENT PORTAL ----------------
export async function loadAndRenderStudentPortal() {
  try {
    const data = await apiGet("/api/student/dashboard");
    appState.currentUser = data.user;
    appState.dashboard = data;
    appState.settings = data.settings || appState.settings;
    appState.viewMode = "portal";
    syncTopbar();
    renderStudentPortal();
  } catch (err) {
    if (err.status === 401) {
      setToken("");
      appState.currentUser = null;
      await initGlobalTapSparkles();
bootstrapApp();
    } else {
      appRoot.innerHTML = `<div class="loading-box">⚠️ 載入失敗：${escapeHtml(err.message)}</div>`;
    }
  }
}

function getPetStageInfo(stars) {
  const s = Number(stars || 0);
  if (s >= 700) return { emoji: "👑", name: "黃金傳奇守護神", nextStars: null, prevStars: 700 };
  if (s >= 350) return { emoji: "🐉", name: "守護小神龍", nextStars: 700, prevStars: 350 };
  if (s >= 150) return { emoji: "🦄", name: "閃亮獨角小精靈", nextStars: 350, prevStars: 150 };
  if (s >= 50) return { emoji: "🐣", name: "破殼小寶寶", nextStars: 150, prevStars: 50 };
  return { emoji: "🥚", name: "神秘精靈蛋", nextStars: 50, prevStars: 0 };
}

function renderStudentPortal() {
  const d = appState.dashboard;
  const u = appState.currentUser;
  if (!d || !u) return;

  // Count claimable milestones for badge excitement!
  const claimableCount = (d.milestones || []).filter((m) => m.can_claim).length;
  const pet = getPetStageInfo(u.stars);
  const petPct = pet.nextStars
    ? Math.min(100, Math.round(((u.stars - pet.prevStars) / (pet.nextStars - pet.prevStars)) * 100))
    : 100;

  appRoot.innerHTML = `
    <div class="portal-banner">
      <div class="portal-greeting">
        <button type="button" class="greeting-avatar greeting-avatar-btn" id="greeting-avatar-btn" title="點擊自拍或上載新頭像！">
          ${renderAvatarHtml(u.avatar, "lg")}
          <span class="avatar-edit-badge">📸</span>
        </button>
        <div class="greeting-text">
          <h2>加油呀，${escapeHtml(u.display_name)}！✨</h2>
          <p>${escapeHtml(appState.settings.welcome_banner || "完成今日任務，收集星星解鎖超級大獎寶箱！")}</p>
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <button type="button" class="pet-companion-btn" id="pet-companion-btn" title="摸摸我打氣！">
          <span class="pet-hat-badge">
            ${u.cosmetics && u.cosmetics.hat ? `<span class="pet-hat-overlay">${escapeHtml(u.cosmetics.hat)}</span>` : ""}
            <span class="pet-emoji-bob">${pet.emoji}</span>
          </span>
          <div>
            <div style="font-size:0.9rem; font-weight:900; color:#92400e;">夥伴：${pet.name}</div>
            <div style="font-size:0.76rem; font-weight:800; color:#b45309;">
              ${pet.nextStars ? `再儲 ${pet.nextStars - u.stars}⭐ 進化` : "✨ 已達最高形態！"}
            </div>
            <div class="pet-xp-bar"><div class="pet-xp-fill" style="width:${petPct}%;"></div></div>
          </div>
        </button>
        <span class="progress-pill-big">🔥 連續 <strong>${d.streak_days || 0}</strong> 天 ｜ 🏅 <strong>${u.total_quests_done}</strong> 項</span>
      </div>
    </div>

    <!-- Big Touch Navigation Tabs -->
    <nav class="touch-tabs tabs-6" id="portal-tabs">
      <button type="button" class="touch-tab-btn ${appState.activeTab === "daily" ? "active" : ""}" data-tab="daily">
        <span class="tab-ico">☀️</span><span>每日任務</span>
      </button>
      <button type="button" class="touch-tab-btn ${appState.activeTab === "weekly" ? "active" : ""}" data-tab="weekly">
        <span class="tab-ico">🌈</span><span>每週任務</span>
      </button>
      <button type="button" class="touch-tab-btn ${appState.activeTab === "monthly" ? "active" : ""}" data-tab="monthly">
        <span class="tab-ico">🏆</span><span>每月任務</span>
      </button>
      <button type="button" class="touch-tab-btn ${appState.activeTab === "arcade" ? "active" : ""}" data-tab="arcade">
        <span class="tab-ico">🎮</span><span>挑戰樂園</span>
      </button>
      <button type="button" class="touch-tab-btn ${appState.activeTab === "calendar" ? "active" : ""}" data-tab="calendar">
        <span class="tab-ico">🗓️</span><span>學習日曆</span>
      </button>
      <button type="button" class="touch-tab-btn ${appState.activeTab === "rewards" ? "active" : ""}" data-tab="rewards">
        <span class="tab-ico">🎁</span><span>獎勵與大獎${claimableCount > 0 ? ` (${claimableCount}!)` : ""}</span>
      </button>
    </nav>

    <div id="portal-tab-content"></div>
  `;

  document.getElementById("greeting-avatar-btn")?.addEventListener("click", () => {
    playSfx("tap");
    openAvatarPickerModal();
  });

  let lastPetMsgIdx = -1;
  document.getElementById("pet-companion-btn").addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const rect = btn.getBoundingClientRect();
    playSfx("correct");
    spawnTapBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 8, ["💖", "⭐", "✨", pet.emoji]);
    const msgs = [
      `加油呀！${u.display_name.split("(")[0]}！`,
      "你今日表現超棒！",
      "儲多啲星星我就可以進化啦！",
      "我陪你一齊完成挑戰！",
      "你越嚟越叻呀，繼續努力！",
      "唔使驚答錯，慢慢諗一定得！",
      "每一次練習都會令你更強大！",
      "今日你係最叻嘅小勇士！",
      "一齊向滿分進發啦，我撐你！",
    ];
    let idx = Math.floor(Math.random() * msgs.length);
    if (idx === lastPetMsgIdx) idx = (idx + 1) % msgs.length;
    lastPetMsgIdx = idx;
    const msg = msgs[idx];
    spawnFloatingText(btn, `${pet.emoji} ${msg}`, "#d97706");
    speakText(msg, "zh-HK");
  });

  document.getElementById("portal-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".touch-tab-btn");
    if (!btn) return;
    playSfx("tap");
    appState.activeTab = btn.dataset.tab;
    renderStudentPortal();
  });

  const contentBox = document.getElementById("portal-tab-content");
  if (["daily", "weekly", "monthly"].includes(appState.activeTab)) {
    renderQuestListTab(contentBox, appState.activeTab);
  } else if (appState.activeTab === "arcade") {
    renderArcadeTab(contentBox);
  } else if (appState.activeTab === "calendar") {
    mountProgressCalendar(contentBox);
  } else if (appState.activeTab === "rewards") {
    renderRewardsTab(contentBox);
  }
}

function renderQuestListTab(container, period) {
  const labels = {
    daily: { title: "☀️ 今日任務清單", sub: "每日完成好習慣與學習小挑戰！" },
    weekly: { title: "🌈 本週任務清單", sub: "每個星期持續努力，賺取豐厚星星與金幣！" },
    monthly: { title: "🏆 本月大任務清單", sub: "堅持成個月嘅好表現，贏取超高額獎勵！" },
  }[period];

  const list = (appState.dashboard.quests || []).filter((q) => q.period === period);
  const doneCnt = list.filter((q) => q.completed).length;

  container.innerHTML = `
    <div class="section-header-bar">
      <div>
        <h3>${labels.title}</h3>
        <p style="color:#64748b; font-weight:700; font-size:0.95rem;">${labels.sub}</p>
      </div>
      <div class="progress-pill-big">已完成：${doneCnt} / ${list.length}</div>
    </div>
    <div class="quest-cards-grid" id="quest-cards-grid"></div>
  `;

  const grid = container.querySelector("#quest-cards-grid");
  if (list.length === 0) {
    grid.innerHTML = `<div class="loading-box">暫時未有任務，老師或家長可在後台新增喔！</div>`;
    return;
  }

  list.forEach((q) => {
    const card = document.createElement("div");
    card.className = `quest-card ${q.completed ? "is-completed" : ""} ${q.required_game_id ? "is-game-quest" : ""}`;

    let actionBtnHtml = "";
    if (q.completed) {
      actionBtnHtml = `<button type="button" class="chunky-btn btn-green" disabled style="opacity:0.9; cursor:default;">✅ 已完成！</button>`;
    } else if (q.pending_approval) {
      actionBtnHtml = `<button type="button" class="chunky-btn btn-gray" disabled style="background:#fef3c7; color:#b45309; cursor:default;">⏳ 待家長／老師蓋章</button>`;
    } else if (q.required_game_id) {
      if (q.required_game_id === "any_game") {
        if (q.progress_count >= q.required_count) {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-sunny js-complete-quest">🎉 領取獎勵！</button>`;
        } else {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-primary js-go-arcade">🎮 去挑戰 (${q.progress_count}/${q.required_count})</button>`;
        }
      } else if (q.required_game_id.startsWith("subject:")) {
        if (q.progress_count >= q.required_count) {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-sunny js-complete-quest">🎉 領取獎勵！</button>`;
        } else {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-primary js-go-subject-arcade">🎮 揀一款遊戲挑戰</button>`;
        }
      } else {
        if (q.progress_count >= q.required_count) {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-sunny js-complete-quest">🎉 領取獎勵！</button>`;
        } else {
          actionBtnHtml = `<button type="button" class="chunky-btn btn-primary js-play-game">🎮 開始挑戰解鎖</button>`;
        }
      }
    } else {
      actionBtnHtml = `<button type="button" class="chunky-btn btn-sunny js-complete-quest">✔ 我完成了！</button>`;
    }

    card.innerHTML = `
      <div class="quest-top">
        <div class="quest-icon-box">${escapeHtml(q.icon)}</div>
        <div class="quest-info">
          <div class="quest-title-row">
            <span class="quest-title">${escapeHtml(q.title)}</span>
            <button type="button" class="speak-mini-btn js-speak-quest" title="廣東話讀出任務">🔊</button>
          </div>
          <div class="quest-desc">${escapeHtml(q.description)}</div>
        </div>
      </div>
      <div class="quest-bottom">
        <div class="reward-tags">
          <span class="r-tag star">+${q.star_reward} ⭐</span>
          <span class="r-tag coin">+${q.coin_reward} 🪙</span>
        </div>
        <div>${actionBtnHtml}</div>
      </div>
    `;

    card.querySelector(".js-speak-quest").addEventListener("click", () => {
      speakText(`${q.title}。${q.description}`, "zh-HK");
    });

    const completeBtn = card.querySelector(".js-complete-quest");
    if (completeBtn) {
      completeBtn.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/quests/complete", { quest_id: q.id });
          playSfx("fanfare");
          if (res.pending_approval) {
            showCelebration(
              "⏳",
              "已提交！等待家長／老師蓋章",
              `你已經完成「<strong>${escapeHtml(q.title)}</strong>」！<br/>請爸媽或老師去後台按「✅ 蓋章批核」，就會即刻派發 <strong>+${res.reward.stars}⭐ 同 +${res.reward.coins}🪙</strong> 啦！`
            );
          } else {
            flyCurrencyToTopbar(card);
            launchConfetti();
            showCelebration(
              "🌟",
              "任務完成！做得好！",
              `你完成了「<strong>${escapeHtml(q.title)}</strong>」<br/>獲得 <strong>+${res.reward.stars} ⭐ 星星</strong> 同 <strong>+${res.reward.coins} 🪙 金幣</strong>！`
            );
          }
          await loadAndRenderStudentPortal();
        } catch (err) {
          playSfx("wrong");
          alert(err.message);
        }
      });
    }

    const playBtn = card.querySelector(".js-play-game");
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        playSfx("tap");
        startMiniGame(q.required_game_id);
      });
    }

    const subjArcadeBtn = card.querySelector(".js-go-subject-arcade");
    if (subjArcadeBtn) {
      subjArcadeBtn.addEventListener("click", () => {
        playSfx("tap");
        appState.arcadeSubjectFilter = q.required_game_id.split(":")[1] || "all";
        appState.activeTab = "arcade";
        renderStudentPortal();
      });
    }

    const arcadeBtn = card.querySelector(".js-go-arcade");
    if (arcadeBtn) {
      arcadeBtn.addEventListener("click", () => {
        playSfx("tap");
        appState.activeTab = "arcade";
        renderStudentPortal();
      });
    }

    grid.appendChild(card);
  });
}

function renderArcadeTab(container) {
  const allGames = appState.dashboard.games || [];
  const activeFilter = appState.arcadeSubjectFilter || "all";
  const games = activeFilter === "all" ? allGames : allGames.filter((g) => g.subject === activeFilter);

  const filterButtons = [
    { key: "all", label: `🌈 全部科目 (${allGames.length})` },
    { key: "chinese", label: "🀄 中文科" },
    { key: "english", label: "🔤 英文科" },
    { key: "math", label: "🔢 數學科" },
    { key: "gs", label: "🌍 常識科" },
  ];

  container.innerHTML = `
    <div class="section-header-bar">
      <div>
        <h3>🎮 奇幻挑戰樂園（中、英、數、常識 5 分鐘小遊戲）</h3>
        <p style="color:#64748b; font-weight:700; font-size:0.95rem;">
          過關不但有額外星星同金幣，仲會自動解鎖對應嘅每日／每週／每月挑戰任務喔！
        </p>
      </div>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <button type="button" class="chunky-btn btn-sunny" id="open-mistakes-btn">
          📝 錯題小重溫 (${appState.dashboard.mistakes_count || 0})
        </button>
        <button type="button" class="chunky-btn btn-purple" id="open-pk-btn">
          ⚔️ 雙人連線 PK 賽
        </button>
      </div>
    </div>
    <div class="subject-filter-bar" id="arcade-subject-bar">
      ${filterButtons
        .map(
          (f) => `
        <button type="button" class="subject-filter-btn ${activeFilter === f.key ? "active" : ""}" data-subj="${f.key}">
          ${f.label}
        </button>`
        )
        .join("")}
    </div>
    <div class="arcade-grid" id="arcade-grid"></div>
  `;

  container.querySelector("#open-mistakes-btn").addEventListener("click", () => {
    playSfx("tap");
    appState.viewMode = "game";
    syncTopbar();
    mountMistakeReview(appRoot, {
      onUserUpdate: (u) => {
        appState.currentUser = u;
        syncTopbar();
      },
      onExit: () => loadAndRenderStudentPortal(),
    });
  });

  container.querySelector("#open-pk-btn").addEventListener("click", () => {
    playSfx("tap");
    appState.viewMode = "game";
    syncTopbar();
    mountPkMode(appRoot, appState.currentUser, {
      onExit: () => loadAndRenderStudentPortal(),
    });
  });

  container.querySelector("#arcade-subject-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-subj]");
    if (!btn) return;
    playSfx("tap");
    appState.arcadeSubjectFilter = btn.dataset.subj;
    renderArcadeTab(container);
  });

  const grid = container.querySelector("#arcade-grid");
  games.forEach((g) => {
    const cfg = g.config || {};
    const recDiff = g.recommended_difficulty || "normal";
    const diffMeta = DIFFICULTY_META[recDiff] || DIFFICULTY_META.normal;
    const subjMeta = getSubjectMeta(g.subject);
    const tierCfg = (cfg.difficulty_presets || {})[recDiff] || cfg;
    const card = document.createElement("div");
    card.className = "arcade-card";
    card.innerHTML = `
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span class="subject-badge ${subjMeta.cls}">${escapeHtml(subjMeta.label)}</span>
          <span style="font-size:0.82rem; font-weight:800; color:#64748b;">今日已過關 ${g.today_wins || 0} 次</span>
        </div>
        <div class="arcade-big-icon">${escapeHtml(g.icon)}</div>
        <h4>${escapeHtml(g.title)}</h4>
        <p style="margin-top:6px;">${escapeHtml(g.subtitle)}</p>
      </div>
      <div class="arcade-meta">
        <span class="meta-badge" style="background:${diffMeta.bg}; color:${diffMeta.color}; border:1px solid ${diffMeta.color};">
          預設難度：${escapeHtml(diffMeta.badge)}
        </span>
        <span class="meta-badge">⏱️ 約 ${cfg.target_minutes || 5} 分鐘</span>
        <span class="meta-badge">過關獎勵 +${tierCfg.bonus_stars || 2}⭐ +${tierCfg.bonus_coins || 2}🪙</span>
      </div>
      <button type="button" class="chunky-btn btn-primary full-w">🚀 選擇難度並挑戰！</button>
    `;
    card.querySelector("button").addEventListener("click", () => {
      playSfx("tap");
      startMiniGame(g.game_id);
    });
    grid.appendChild(card);
  });
}

function renderRewardsTab(container) {
  const u = appState.currentUser;
  const milestones = appState.dashboard.milestones || [];
  const rewards = appState.dashboard.rewards || [];
  const redemptions = appState.dashboard.redemptions || [];

  container.innerHTML = `
    <!-- Tier 2: Cumulative Grand Milestones -->
    <section class="milestone-panel">
      <div class="section-header-bar" style="margin-bottom:4px;">
        <div>
          <h3>👑 累積成長里程碑大獎寶箱</h3>
          <p style="color:#92400e; font-weight:700; font-size:0.95rem;">
            累積越多 ⭐ 經驗星星，就可以開啟超級大獎寶箱！（星星只增不減，換小禮物唔會扣星星！）
          </p>
        </div>
        <div class="progress-pill-big" style="border-color:#f59e0b; color:#b45309;">
          目前累積：⭐ ${u.stars} 顆星
        </div>
      </div>
      <div class="milestone-grid" id="milestone-grid"></div>
    </section>

    <!-- Tier 1: Coin Reward Shop -->
    <div class="section-header-bar">
      <div>
        <h3>🎁 金幣獎勵小商店</h3>
        <p style="color:#64748b; font-weight:700; font-size:0.95rem;">用任務賺到嘅 🪙 金幣兌換鍾意嘅小獎勵券，請爸媽或老師蓋章實現！</p>
      </div>
      <div class="progress-pill-big" style="border-color:#f59e0b; color:#92400e;">
        可用金幣：🪙 ${u.coins}
      </div>
    </div>
    <div class="shop-grid" id="shop-grid"></div>

    <!-- Tier 1B: Virtual Pet Dress-Up & Background Theme Shop -->
    <div class="section-header-bar">
      <div>
        <h3>🎨 小精靈裝扮與主題商店</h3>
        <p style="color:#64748b; font-weight:700; font-size:0.95rem;">用 🪙 金幣幫你嘅小精靈買可愛頭飾，或者解鎖太空、恐龍、海洋背景主題！</p>
      </div>
      <button type="button" class="mini-btn" id="reset-cosmetics-btn" style="padding:8px 14px;">🔄 恢復預設雲朵主題 / 除下頭飾</button>
    </div>
    <div class="shop-grid" id="cosmetics-grid"></div>

    <!-- My Redeemed Prize Coupons -->
    <div class="section-header-bar">
      <h3>🎟️ 我嘅獎勵兌換券紀錄</h3>
    </div>
    <div id="my-coupons-box"></div>
  `;

  const msGrid = container.querySelector("#milestone-grid");
  milestones.forEach((m) => {
    const pct = Math.min(100, Math.round((u.stars / m.target_stars) * 100));
    const card = document.createElement("div");
    card.className = `milestone-chest-card ${m.claimed ? "unlocked" : ""}`;

    let btnHtml = "";
    if (m.claimed) {
      btnHtml = `<button type="button" class="chunky-btn btn-green full-w" disabled style="opacity:0.9;">🎉 已開啟領取</button>`;
    } else if (m.can_claim) {
      btnHtml = `<button type="button" class="chunky-btn btn-sunny full-w js-claim-ms">🔓 立即開啟大獎寶箱！</button>`;
    } else {
      btnHtml = `<button type="button" class="chunky-btn btn-gray full-w" disabled>🔒 還差 ${m.target_stars - u.stars} 顆星</button>`;
    }

    card.innerHTML = `
      <div>
        <div class="chest-icon">${escapeHtml(m.icon)}</div>
        <h4 style="font-size:1.18rem; font-weight:900; margin-top:4px;">${escapeHtml(m.title)}</h4>
        <p style="font-size:0.88rem; color:#64748b; font-weight:700; margin-top:4px; line-height:1.4;">
          ${escapeHtml(m.prize_desc)}
        </p>
      </div>
      <div>
        <div style="font-size:0.84rem; font-weight:900; color:#b45309; margin-bottom:4px;">
          目標：${Math.min(u.stars, m.target_stars)} / ${m.target_stars} ⭐
        </div>
        <div class="ms-bar-bg"><div class="ms-bar-fill" style="width:${pct}%;"></div></div>
      </div>
      ${btnHtml}
    `;

    const claimBtn = card.querySelector(".js-claim-ms");
    if (claimBtn) {
      claimBtn.addEventListener("click", async () => {
        try {
          const res = await apiPost("/api/milestones/claim", { milestone_id: m.id });
          playSfx("fanfare");
          launchConfetti();
          setTimeout(launchConfetti, 400);
          showCelebration(
            m.icon,
            `恭喜解鎖：${m.title}！`,
            `${escapeHtml(m.prize_desc)}<br/><br/>額外獲得紅包：<strong>+${m.bonus_coins} 🪙 金幣</strong>！已自動產生大獎兌換券！`
          );
          await loadAndRenderStudentPortal();
        } catch (err) {
          alert(err.message);
        }
      });
    }
    msGrid.appendChild(card);
  });

  const sGrid = container.querySelector("#shop-grid");
  rewards.forEach((r) => {
    const canAfford = u.coins >= r.coin_cost && r.stock !== 0;
    const card = document.createElement("div");
    card.className = "shop-card";
    card.innerHTML = `
      <div>
        <div class="shop-ico">${escapeHtml(r.icon)}</div>
        <h4 style="font-size:1.15rem; font-weight:900; margin-top:6px;">${escapeHtml(r.title)}</h4>
        <p style="font-size:0.88rem; color:#64748b; font-weight:700; margin-top:4px;">${escapeHtml(r.description)}</p>
        ${r.stock > 0 ? `<div style="font-size:0.8rem; color:#e11d48; font-weight:800; margin-top:4px;">剩餘名額：${r.stock}</div>` : ""}
      </div>
      <button type="button" class="chunky-btn ${canAfford ? "btn-coral" : "btn-gray"} full-w" ${canAfford ? "" : "disabled"}>
        🪙 ${r.coin_cost} 金幣兌換
      </button>
    `;

    if (canAfford) {
      card.querySelector("button").addEventListener("click", async () => {
        if (!confirm(`確定要用 ${r.coin_cost} 金幣兌換「${r.title}」嗎？`)) return;
        try {
          await apiPost("/api/rewards/redeem", { reward_id: r.id });
          playSfx("fanfare");
          launchConfetti();
          showCelebration(
            r.icon,
            "兌換成功！🎁",
            `你已成功換領「<strong>${escapeHtml(r.title)}</strong>」！<br/>快啲去搵爸媽或老師核對領取啦！`
          );
          await loadAndRenderStudentPortal();
        } catch (err) {
          alert(err.message);
        }
      });
    }
    sGrid.appendChild(card);
  });

  const cosGrid = container.querySelector("#cosmetics-grid");
  const catalog = appState.dashboard.cosmetics_catalog || [];
  const ownedCos = new Set(u.owned_cosmetics || []);
  const curCos = u.cosmetics || { hat: "", theme: "sky" };

  container.querySelector("#reset-cosmetics-btn").addEventListener("click", async () => {
    await apiPost("/api/cosmetics/equip", { kind: "hat", value: "" });
    await apiPost("/api/cosmetics/equip", { kind: "theme", value: "sky" });
    await loadAndRenderStudentPortal();
  });

  catalog.forEach((item) => {
    const isOwned = ownedCos.has(item.id);
    const isEquipped =
      (item.kind === "hat" && curCos.hat === item.icon) ||
      (item.kind === "theme" && curCos.theme === item.id.replace("theme_", ""));
    const canAfford = u.coins >= item.cost;

    const card = document.createElement("div");
    card.className = "shop-card";
    card.style.borderColor = isEquipped ? "#22c55e" : "#c4b5fd";
    card.innerHTML = `
      <div>
        <div class="shop-ico">${escapeHtml(item.icon)}</div>
        <h4 style="font-size:1.12rem; font-weight:900; margin-top:6px;">${escapeHtml(item.name)}</h4>
        <p style="font-size:0.86rem; color:#64748b; font-weight:700; margin-top:4px;">${escapeHtml(item.desc)}</p>
      </div>
      <button type="button" class="chunky-btn ${
        isEquipped ? "btn-green" : isOwned ? "btn-primary" : canAfford ? "btn-purple" : "btn-gray"
      } full-w" ${!isOwned && !canAfford ? "disabled" : ""}>
        ${isEquipped ? "✅ 正在使用中" : isOwned ? "✨ 立即套用" : `🪙 ${item.cost} 金幣購買`}
      </button>
    `;
    card.querySelector("button").addEventListener("click", async () => {
      if (isEquipped) return;
      if (isOwned) {
        playSfx("tap");
        await apiPost("/api/cosmetics/equip", {
          kind: item.kind,
          value: item.kind === "hat" ? item.icon : item.id.replace("theme_", ""),
        });
        await loadAndRenderStudentPortal();
      } else if (canAfford) {
        try {
          await apiPost("/api/cosmetics/buy", { cosmetic_id: item.id });
          playSfx("fanfare");
          launchConfetti();
          showCelebration(item.icon, "解鎖並套用成功！✨", `你已經獲得「<strong>${escapeHtml(item.name)}</strong>」並已立即戴上／換上啦！`);
          await loadAndRenderStudentPortal();
        } catch (err) {
          alert(err.message);
        }
      }
    });
    cosGrid.appendChild(card);
  });

  const couponsBox = container.querySelector("#my-coupons-box");
  if (redemptions.length === 0) {
    couponsBox.innerHTML = `<div class="admin-card" style="text-align:center; color:#64748b; font-weight:700;">暫時未有兌換紀錄，努力賺金幣換禮物啦！</div>`;
  } else {
    couponsBox.innerHTML = redemptions
      .map((c) => {
        const statusBadge =
          c.status === "approved"
            ? `<span class="badge-role student">✅ 已派發完成</span>`
            : c.status === "cancelled"
            ? `<span class="badge-role" style="background:#fee2e2;color:#b91c1c;">↩️ 已取消並退幣</span>`
            : `<span class="badge-role admin">⏳ 等待家長／老師確認</span>`;
        return `
          <div class="admin-card" style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; background:#ffffff;">
            <div style="display:flex; align-items:center; gap:10px; font-weight:800;">
              <span style="font-size:1.8rem;">${escapeHtml(c.reward_icon || "🎁")}</span>
              <div>
                <div>${escapeHtml(c.reward_title)}</div>
                <div style="font-size:0.8rem; color:#64748b;">兌換時間：${escapeHtml(c.created_at.replace("T", " "))}</div>
              </div>
            </div>
            <div>${statusBadge}</div>
          </div>
        `;
      })
      .join("");
  }
}

// ---------------- LAUNCH MINI-GAME ----------------
async function startMiniGame(gameId) {
  const plugin = getGamePlugin(gameId);
  if (!plugin) {
    alert("此遊戲模組尚未註冊");
    return;
  }

  try {
    const payload = await apiGet(`/api/games/${gameId}/play`);
    appState.viewMode = "game";
    syncTopbar();

    launchGameWithDifficultySelector(appRoot, payload, {
      onExit: () => {
        loadAndRenderStudentPortal();
      },
      onFinish: async (result) => {
        try {
          const res = await apiPost(`/api/games/${gameId}/finish`, result);
          const dMeta = DIFFICULTY_META[res.difficulty] || DIFFICULTY_META.normal;
          if (res.passed) {
            playSfx("fanfare");
            flyCurrencyToTopbar();
            launchConfetti();
            setTimeout(launchConfetti, 450);

            let autoQuestsHtml = "";
            if (res.auto_completed_quests && res.auto_completed_quests.length > 0) {
              const names = res.auto_completed_quests
                .map((q) => `<div>✅ 自動完成任務：<strong>${escapeHtml(q.icon)} ${escapeHtml(q.title)}</strong> (+${q.stars}⭐ +${q.coins}🪙)</div>`)
                .join("");
              autoQuestsHtml = `<div style="margin-top:12px; padding:10px; border-radius:14px; background:#ecfdf5; color:#047857; text-align:left; font-size:0.95rem;">${names}</div>`;
            }

            showCelebration(
              "🏆",
              `挑戰大成功！（${dMeta.badge} · 得分 ${result.score}/${result.max_score}）`,
              `太叻啦！今次過關總共獲得：<strong>+${res.earned_stars} ⭐ 星星</strong> 同 <strong>+${res.earned_coins} 🪙 金幣</strong>！${autoQuestsHtml}`
            );
          } else {
            playSfx("wrong");
            showCelebration(
              "💪",
              `差少少就過關啦！（得分 ${result.score}/${result.max_score}）`,
              `唔緊要！勝敗乃兵家常事，再挑戰一次一定可以打敗難關！`
            );
          }
        } catch (err) {
          alert(err.message);
        }
        await loadAndRenderStudentPortal();
      },
    });
  } catch (err) {
    alert(err.message);
  }
}

// ---------------- OPEN ADMIN VIEW ----------------
function openAdminView() {
  appState.viewMode = "admin";
  syncTopbar();
  renderAdminDashboard(appRoot, appState.currentUser, {
    onSettingsUpdated: (newSettings) => {
      appState.settings = newSettings;
      syncTopbar();
    },
    onPreviewStudentView: () => {
      loadAndRenderStudentPortal();
    },
  });
}

// ---------------- INITIAL BOOTSTRAP ----------------
async function bootstrapApp() {
  try {
    const data = await apiGet("/api/bootstrap");
    appState.settings = data.settings || {};
    appState.students = data.students || [];
    appState.currentUser = data.current_user || null;

    setTtsEnabled(appState.settings.tts_enabled !== false);

    if (appState.currentUser) {
      if ((appState.currentUser.permissions || []).includes("access_admin") && appState.currentUser.role !== "student") {
        openAdminView();
      } else {
        await loadAndRenderStudentPortal();
      }
    } else {
      renderLoginScreen();
    }
  } catch (err) {
    appRoot.innerHTML = `<div class="loading-box">⚠️ 無法連線到伺服器：${escapeHtml(err.message)}</div>`;
  }
}

initGlobalTapSparkles();
bootstrapApp();


const PRESET_AVATAR_EMOJIS = ["🦁", "🐰", "🐼", "🦊", "🐯", "🦄", "🐸", "🐨", "🐙", "🦖", "🚀", "👑"];

function openAvatarPickerModal() {
  const u = appState.currentUser;
  if (!u) return;

  const existing = document.getElementById("avatar-picker-modal");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "avatar-picker-modal";
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-card avatar-picker-card">
      <button type="button" class="modal-close-x" id="avm-close">✕</button>
      <h2 style="margin-bottom:8px; font-weight:900;">📸 更換我的個人頭像</h2>
      <p style="font-size:0.9rem; color:#64748b; margin-bottom:14px;">可以用 iPad 即時自拍、上載相片，或者揀一個可愛動物頭像！</p>

      <div class="avm-preview-wrap">
        <div class="avm-preview-circle" id="avm-preview">${renderAvatarHtml(u.avatar, "xl")}</div>
      </div>

      <div class="avm-action-row">
        <label class="touch-btn primary avm-upload-label">
          📸 即時自拍
          <input type="file" id="avm-selfie-input" accept="image/*" capture="user" hidden />
        </label>
        <label class="touch-btn success avm-upload-label">
          🖼️ 從相簿／電腦選圖
          <input type="file" id="avm-file-input" accept="image/*" hidden />
        </label>
      </div>

      <div id="avm-status" style="font-size:0.88rem; font-weight:800; color:#4f46e5; min-height:22px; margin:8px 0;"></div>

      <div style="font-weight:800; font-size:0.9rem; color:#475569; margin:10px 0 8px;">或者改用可愛 Emoji 頭像：</div>
      <div class="avm-emoji-grid">
        ${PRESET_AVATAR_EMOJIS.map((em) => `<button type="button" class="avm-emoji-btn" data-emoji="${em}">${em}</button>`).join("")}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  overlay.querySelector("#avm-close").addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });

  const statusEl = overlay.querySelector("#avm-status");

  async function applyAvatarUpdate(payload) {
    statusEl.textContent = "⏳ 正在儲存新頭像...";
    try {
      const res = await apiPost("/api/profile/avatar", payload);
      appState.currentUser = res.user;
      if (appState.dashboard && appState.dashboard.user) {
        appState.dashboard.user = res.user;
      }
      playSfx("fanfare");
      close();
      renderHeader();
      if (appState.viewMode === "admin") {
        renderAdminView();
      } else {
        renderStudentPortal();
      }
    } catch (err) {
      playSfx("wrong");
      statusEl.textContent = `❌ ${err.message || "更換頭像失敗"}`;
    }
  }

  async function handleFileSelect(file) {
    if (!file) return;
    statusEl.textContent = "🎨 正在裁切並壓縮相片...";
    try {
      const dataUrl = await cropImageFileToDataUrl(file, 256, 0.86);
      overlay.querySelector("#avm-preview").innerHTML = renderAvatarHtml(dataUrl, "xl");
      await applyAvatarUpdate({ image_data_url: dataUrl });
    } catch (err) {
      playSfx("wrong");
      statusEl.textContent = `❌ ${err.message || "相片處理失敗"}`;
    }
  }

  overlay.querySelector("#avm-selfie-input").addEventListener("change", (e) => {
    handleFileSelect(e.target.files?.[0]);
  });
  overlay.querySelector("#avm-file-input").addEventListener("change", (e) => {
    handleFileSelect(e.target.files?.[0]);
  });
  overlay.querySelectorAll(".avm-emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      playSfx("tap");
      applyAvatarUpdate({ avatar_emoji: btn.dataset.emoji });
    });
  });
}
