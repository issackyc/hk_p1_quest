/**
 * Global Touch VFX Engine (全站觸控與動畫特效引擎)
 * - Finger-tap star/bubble burst particles on buttons & cards
 * - Floating "+1 ⭐" / "🔥 3 Combo!" text popups
 * - Arcing Coins & Stars fly-to-topbar animation
 * - Magic beam & Combo Tracker with Rainbow Aura mode
 */

import { playComboSfx, playCoinFlySfx } from "./audio.js";

const SPARKLE_COLORS = ["#ffb703", "#ff6b6b", "#2ec4b6", "#3a86ff", "#9b5de5", "#f472b6"];

let globalTapFxInitialized = false;

export function initGlobalTapSparkles() {
  if (globalTapFxInitialized) return;
  globalTapFxInitialized = true;

  document.addEventListener(
    "pointerdown",
    (e) => {
      const target = e.target.closest(
        "button, .student-login-card, .quest-card, .arcade-card, .shop-card, .pcal-cell"
      );
      if (!target || target.disabled) return;
      spawnTapBurst(e.clientX, e.clientY, 6);
    },
    { passive: true }
  );
}

export function spawnTapBurst(x, y, count = 6, emojis = null) {
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "vfx-sparkle";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.6;
    const dist = 26 + Math.random() * 34;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist - 10;

    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty("--tx", `${tx}px`);
    p.style.setProperty("--ty", `${ty}px`);

    if (emojis && emojis.length > 0) {
      p.textContent = emojis[i % emojis.length];
      p.style.fontSize = `${14 + Math.random() * 8}px`;
    } else {
      p.textContent = i % 2 === 0 ? "✦" : "★";
      p.style.color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
      p.style.fontSize = `${13 + Math.random() * 7}px`;
    }

    document.body.appendChild(p);
    setTimeout(() => p.remove(), 620);
  }
}

export function spawnFloatingText(anchorElOrPoint, text, color = "#d97706") {
  let x = window.innerWidth / 2;
  let y = window.innerHeight * 0.4;

  if (anchorElOrPoint instanceof Element) {
    const rect = anchorElOrPoint.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + 10;
  } else if (anchorElOrPoint && typeof anchorElOrPoint.x === "number") {
    x = anchorElOrPoint.x;
    y = anchorElOrPoint.y;
  }

  const el = document.createElement("div");
  el.className = "vfx-float-text";
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.color = color;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

/**
 * Animates glowing ⭐ and 🪙 flying from `sourceEl` (or screen center) into the topbar wallet pills!
 */
export function flyCurrencyToTopbar(sourceEl = null) {
  const starDest = document.getElementById("nav-stars");
  const coinDest = document.getElementById("nav-coins");
  if (!starDest && !coinDest) return;

  let startX = window.innerWidth / 2;
  let startY = window.innerHeight * 0.45;
  if (sourceEl instanceof Element) {
    const r = sourceEl.getBoundingClientRect();
    startX = r.left + r.width / 2;
    startY = r.top + r.height / 2;
  }

  playCoinFlySfx();

  const items = [
    { icon: "⭐", dest: starDest, delay: 0 },
    { icon: "⭐", dest: starDest, delay: 90 },
    { icon: "🪙", dest: coinDest, delay: 140 },
    { icon: "🪙", dest: coinDest, delay: 230 },
    { icon: "🪙", dest: coinDest, delay: 310 },
  ];

  items.forEach(({ icon, dest, delay }) => {
    if (!dest) return;
    setTimeout(() => {
      const dr = dest.getBoundingClientRect();
      const endX = dr.left + dr.width / 2;
      const endY = dr.top + dr.height / 2;

      const flyer = document.createElement("span");
      flyer.className = "vfx-fly-currency";
      flyer.textContent = icon;
      flyer.style.left = `${startX}px`;
      flyer.style.top = `${startY}px`;
      document.body.appendChild(flyer);

      requestAnimationFrame(() => {
        flyer.style.transform = `translate(${endX - startX}px, ${endY - startY}px) scale(0.75)`;
        flyer.style.opacity = "0.2";
      });

      setTimeout(() => {
        flyer.remove();
        const pill = dest.closest(".currency-pill");
        if (pill) {
          pill.classList.remove("pill-bounce");
          void pill.offsetWidth;
          pill.classList.add("pill-bounce");
        }
      }, 650);
    }, delay);
  });
}

/**
 * Shoots a glowing magic star beam from bottom-center toward `targetEl` (e.g. Monster Sprite).
 */
export function spawnMagicBeam(targetEl) {
  if (!(targetEl instanceof Element)) return;
  const tr = targetEl.getBoundingClientRect();
  const endX = tr.left + tr.width / 2;
  const endY = tr.top + tr.height / 2;
  const startX = endX + (Math.random() - 0.5) * 80;
  const startY = Math.min(window.innerHeight - 60, endY + 180);

  const beam = document.createElement("span");
  beam.className = "vfx-magic-beam";
  beam.textContent = "🌟";
  beam.style.left = `${startX}px`;
  beam.style.top = `${startY}px`;
  document.body.appendChild(beam);

  requestAnimationFrame(() => {
    beam.style.transform = `translate(${endX - startX}px, ${endY - startY}px) scale(1.7) rotate(240deg)`;
    beam.style.opacity = "0.15";
  });

  setTimeout(() => {
    beam.remove();
    spawnTapBurst(endX, endY, 8, ["💥", "✨", "⭐", "💫"]);
  }, 340);
}

/**
 * Reusable Combo Tracker for all 10 mini-games!
 * Plays ascending musical chimes, shows 🔥 Combo badge, and turns on .rainbow-aura at 3+ / 5+ combo!
 */
export function createComboTracker(container) {
  let combo = 0;

  return {
    hit(anchorEl = null, customLabel = null) {
      combo++;
      playComboSfx(combo);

      const arena = container.querySelector(".game-arena");
      if (arena) {
        arena.classList.toggle("rainbow-aura", combo >= 3);
      }

      if (combo >= 2) {
        const label =
          combo >= 5
            ? `⚡ ${combo} 連擊！超級學霸！`
            : `🔥 ${combo} Combo！${customLabel || "好犀利！"}`;
        spawnFloatingText(anchorEl || arena, label, combo >= 5 ? "#7c3aed" : "#ea580c");
      } else if (customLabel) {
        spawnFloatingText(anchorEl || arena, customLabel, "#16a34a");
      }
      return combo;
    },
    miss() {
      combo = 0;
      const arena = container.querySelector(".game-arena");
      if (arena) arena.classList.remove("rainbow-aura");
    },
    get() {
      return combo;
    },
    syncArena() {
      const arena = container.querySelector(".game-arena");
      if (arena) arena.classList.toggle("rainbow-aura", combo >= 3);
    },
  };
}
