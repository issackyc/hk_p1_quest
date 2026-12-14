/**
 * Game 6: 🔢 數學科 · 超級市場小老闆 (HKD Supermarket Cash Register)
 * Touch-screen HKD coins & banknotes payment and change game for HK Primary 1-3 students!
 */

import { playSfx, speakText } from "../audio.js";
import { createComboTracker } from "../fx.js";

const CUSTOMERS = [
  { emoji: "🐰", name: "兔仔客人" },
  { emoji: "🐼", name: "熊貓客人" },
  { emoji: "🦁", name: "獅仔客人" },
  { emoji: "🐱", name: "貓仔客人" },
  { emoji: "🐶", name: "小狗客人" },
];

const SHOP_ITEMS = [
  { emoji: "🍎", name: "蘋果" },
  { emoji: "🥛", name: "鮮牛奶" },
  { emoji: "🍞", name: "方包" },
  { emoji: "🍌", name: "香蕉" },
  { emoji: "🍦", name: "雪糕" },
  { emoji: "🧃", name: "果汁" },
  { emoji: "🍪", name: "曲奇餅" },
  { emoji: "✏️", name: "鉛筆盒" },
  { emoji: "🧸", name: "小熊公仔" },
  { emoji: "📕", name: "故事書" },
];

// Values stored in 10-cent units (10 = $1.0, 5 = $0.5) to avoid floating-point issues!
const HKD_DENOMS = [
  { val10: 5, label: "5毫", sub: "$0.5", kind: "coin", bg: "#fde68a", border: "#d97706", text: "#78350f" },
  { val10: 10, label: "$1", sub: "一元", kind: "coin", bg: "#e2e8f0", border: "#64748b", text: "#1e293b" },
  { val10: 20, label: "$2", sub: "二元", kind: "coin", bg: "#cbd5e1", border: "#475569", text: "#0f172a" },
  { val10: 50, label: "$5", sub: "五元", kind: "coin", bg: "#f1f5f9", border: "#475569", text: "#0f172a" },
  { val10: 100, label: "$10", sub: "十元", kind: "coin", bg: "#fef08a", border: "#ca8a04", text: "#713f12" },
  { val10: 200, label: "$20", sub: "廿元紙幣", kind: "bill", bg: "#dbeafe", border: "#2563eb", text: "#1e3a8a" },
  { val10: 500, label: "$50", sub: "五十元紙幣", kind: "bill", bg: "#dcfce7", border: "#16a34a", text: "#14532d" },
  { val10: 1000, label: "$100", sub: "百元紙幣", kind: "bill", bg: "#ffe4e6", border: "#e11d48", text: "#9f1239" },
];

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatHKD(val10) {
  const dollars = Math.floor(val10 / 10);
  const dimes = val10 % 10;
  return dimes === 0 ? `$${dollars}` : `$${dollars}.${dimes}0`;
}

function generateMarketProblem(marketMode) {
  const cust = CUSTOMERS[randInt(0, CUSTOMERS.length - 1)];
  const idx1 = randInt(0, SHOP_ITEMS.length - 1);
  let idx2 = randInt(0, SHOP_ITEMS.length - 1);
  if (idx2 === idx1) idx2 = (idx1 + 1) % SHOP_ITEMS.length;
  const item1 = SHOP_ITEMS[idx1];
  const item2 = SHOP_ITEMS[idx2];

  if (marketMode === "pay_simple") {
    // Stage 1: Single item $3 to $10 integer payment
    const price10 = randInt(3, 10) * 10;
    return {
      customer: cust,
      taskType: "pay",
      items: [{ ...item1, price10 }],
      paid10: 0,
      target10: price10,
      prompt: `${cust.name}買咗 1 個「${item1.name}（${formatHKD(price10)}）」，請點選硬幣放入收銀盤收款！`,
      spoken: `${cust.name}買咗一個${item1.name}，價錢係${price10 / 10}蚊，請幫佢放啱銀仔收錢！`,
      allowCents: false,
      allowBills: false,
    };
  }

  if (marketMode === "pay_and_change") {
    const isChange = Math.random() < 0.5;
    if (!isChange) {
      const p1 = randInt(3, 9) * 10;
      const p2 = randInt(4, 10) * 10;
      const total = p1 + p2;
      return {
        customer: cust,
        taskType: "pay",
        items: [
          { ...item1, price10: p1 },
          { ...item2, price10: p2 },
        ],
        paid10: 0,
        target10: total,
        prompt: `${cust.name}買咗「${item1.name} ${formatHKD(p1)}」同「${item2.name} ${formatHKD(p2)}」，合共要收幾多錢？`,
        spoken: `${cust.name}買咗${item1.name}${p1 / 10}蚊，同埋${item2.name}${p2 / 10}蚊，總共要收幾多蚊？`,
        allowCents: false,
        allowBills: true,
      };
    } else {
      const total = randInt(6, 17) * 10;
      const paid = 200; // $20
      const change = paid - total;
      return {
        customer: cust,
        taskType: "change",
        items: [{ ...item1, price10: total }],
        paid10: paid,
        target10: change,
        prompt: `${cust.name}買咗「${item1.name} ${formatHKD(total)}」，俾咗一張 $20 紙幣，請問應該找回幾多錢？`,
        spoken: `${cust.name}買咗${item1.name}${total / 10}蚊，佢俾咗廿蚊紙，請問應該找返幾多蚊俾佢？`,
        allowCents: false,
        allowBills: true,
      };
    }
  }

  // Hard: cents ($0.5) & $50/$20 change
  const isChange = Math.random() < 0.6;
  if (!isChange) {
    const p1 = randInt(4, 15) * 10 + 5; // X.5
    const p2 = randInt(5, 18) * 10 + (Math.random() < 0.5 ? 5 : 0);
    const total = p1 + p2;
    return {
      customer: cust,
      taskType: "pay",
      items: [
        { ...item1, price10: p1 },
        { ...item2, price10: p2 },
      ],
      paid10: 0,
      target10: total,
      prompt: `${cust.name}買咗「${item1.name} ${formatHKD(p1)}」同「${item2.name} ${formatHKD(p2)}」，合共幾多錢？`,
      spoken: `${cust.name}買咗兩件貨品，合共要收幾多錢呢？留意五毫子喔！`,
      allowCents: true,
      allowBills: true,
    };
  } else {
    const paid = Math.random() < 0.5 ? 200 : 500; // $20 or $50
    const maxDollars = paid === 500 ? 42 : 16;
    const minDollars = paid === 500 ? 15 : 5;
    const total = randInt(minDollars, maxDollars) * 10 + 5; // ends in .50
    const change = paid - total;
    return {
      customer: cust,
      taskType: "change",
      items: [{ ...item1, price10: total }],
      paid10: paid,
      target10: change,
      prompt: `${cust.name}買咗「${item1.name} ${formatHKD(total)}」，俾咗 ${formatHKD(paid)} 紙幣，應該找回幾多錢？`,
      spoken: `${cust.name}俾咗${paid / 10}蚊紙買${formatHKD(total)}嘅${item1.name}，應該找返幾多錢？`,
      allowCents: true,
      allowBills: true,
    };
  }
}

export function mountMathMarketGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const totalCount = Math.max(3, Number(cfg.questions_count || 8));
  const marketMode =
    cfg.market_mode ||
    (difficulty === "easy" ? "pay_simple" : difficulty === "normal" ? "pay_and_change" : "cents_and_bills");

  const targetStage = difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3;
  let dbPool = (gamePayload.questions || []).filter((q) => (q.stage || 1) === targetStage);
  if (dbPool.length < totalCount) {
    dbPool = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= targetStage);
  }
  const problems = shuffle(dbPool)
    .slice(0, totalCount)
    .map((q) => {
      const d = q.data || {};
      return {
        customer: { emoji: d.customer_emoji || "🐰", name: d.customer_name || "小客人" },
        taskType: d.task_type || "pay",
        items: Array.isArray(d.items) ? d.items : [],
        paid10: Number(d.paid10 || 0),
        target10: Number(d.target10 || 100),
        prompt: d.prompt || "請幫客人計算正確金額！",
        spoken: d.prompt || "請幫客人計算正確金額！",
        allowCents: Boolean(d.allow_cents),
        allowBills: d.allow_bills !== false,
      };
    });
  while (problems.length < totalCount) {
    problems.push(generateMarketProblem(marketMode));
  }

  let qIdx = 0;
  let score = 0;
  let trayCoins = [];
  let feedbackMsg = "";
  let feedbackOk = false;
  let locked = false;
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#mk-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function renderCounter() {
    if (qIdx >= problems.length) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      const passNeed = Math.min(problems.length, Number(cfg.pass_correct || Math.ceil(problems.length * 0.6)));
      callbacks.onFinish({
        score,
        max_score: problems.length,
        passed: score >= passNeed,
        duration_sec: durationSec,
      });
      return;
    }

    const p = problems[qIdx];
    const currentSum10 = trayCoins.reduce((acc, c) => acc + c.val10, 0);
    const availableDenoms = HKD_DENOMS.filter((d) => {
      if (d.val10 === 5 && !p.allowCents) return false;
      if (d.kind === "bill" && !p.allowBills) return false;
      return true;
    });

    const itemsHtml = p.items
      .map(
        (it) => `
        <div class="market-item-pill">
          <span style="font-size:2rem;">${it.emoji}</span>
          <div>
            <div style="font-weight:900;">${it.name}</div>
            <div style="color:#d97706; font-weight:900; font-size:1.15rem;">${formatHKD(it.price10)}</div>
          </div>
        </div>`
      )
      .join("");

    container.innerHTML = `
      <div class="game-arena">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="mk-quit-btn">⬅ 返回學園</button>
          <div class="game-status-pills">
            <span class="subject-badge subj-math">🔢 數學科</span>
            <span class="g-pill" style="background:#fef3c7; color:#b45309;">${diffBadge}</span>
            <span class="g-pill">🛒 第 ${qIdx + 1}/${problems.length} 位客人</span>
            <span class="g-pill">⭐ 成功 ${score} 次</span>
            <span class="g-pill" id="mk-timer">⏱️ 00:00</span>
          </div>
        </div>

        <div class="monster-stage-box" style="background: linear-gradient(180deg, #ecfdf5 0%, #fef9c3 100%); border-color:#86efac;">
          <div style="display:flex; align-items:center; justify-content:center; gap:12px; flex-wrap:wrap; margin-bottom:10px;">
            <span style="font-size:3rem;">${p.customer.emoji}</span>
            <span style="font-size:1.18rem; font-weight:900; color:#14532d; max-width:540px;">${p.prompt}</span>
            <button type="button" class="speak-mini-btn" id="mk-speak-btn" style="width:44px;height:44px;font-size:1.2rem;">🔊</button>
          </div>
          <div style="display:flex; justify-content:center; gap:12px; flex-wrap:wrap;">
            ${itemsHtml}
            ${
              p.paid10 > 0
                ? `<div class="market-item-pill" style="background:#dbeafe; border-color:#3b82f6;">
                     <span style="font-size:1.8rem;">💵</span>
                     <div>
                       <div style="font-weight:900; color:#1e3a8a;">客人付款</div>
                       <div style="font-weight:900; font-size:1.15rem; color:#1d4ed8;">${formatHKD(p.paid10)}</div>
                     </div>
                   </div>`
                : ""
            }
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:8px;">
          <span style="font-weight:900; color:#0369a1;">💰 收銀盤（點選已放貨幣可取回）：</span>
          <span style="font-weight:900; font-size:1.25rem; color:#b45309; background:#fef3c7; padding:5px 14px; border-radius:99px;">
            目前總額：${formatHKD(currentSum10)}
          </span>
        </div>

        <div class="train-track-zone" id="mk-tray" style="min-height:84px; justify-content:center;"></div>

        <div style="font-weight:900; color:#475569; margin-bottom:8px;">
          👆 點選香港硬幣／紙幣放入收銀盤：
        </div>
        <div class="hkd-wallet-grid" id="mk-wallet"></div>

        ${
          feedbackMsg
            ? `<div style="text-align:center; font-size:1.15rem; font-weight:900; margin:14px 0; padding:12px; border-radius:16px; background:${
                feedbackOk ? "#dcfce7; color:#15803d;" : "#fee2e2; color:#b91c1c;"
              }">${feedbackMsg}</div>`
            : ""
        }

        <div style="display:flex; justify-content:center; gap:12px; margin-top:16px; flex-wrap:wrap;">
          <button type="button" class="chunky-btn btn-gray" id="mk-clear-btn">🔄 清空收銀盤</button>
          <button type="button" class="chunky-btn btn-green" id="mk-confirm-btn">
            ✅ 確認${p.taskType === "change" ? "找贖" : "收款"}！
          </button>
        </div>
      </div>
    `;

    container.querySelector("#mk-quit-btn").addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });

    container.querySelector("#mk-speak-btn").addEventListener("click", () => {
      speakText(p.spoken, "zh-HK");
    });

    const trayEl = container.querySelector("#mk-tray");
    if (trayCoins.length === 0) {
      trayEl.innerHTML = `<span style="color:#64748b; font-weight:800;">👈 點選下面嘅香港硬幣或紙幣放入嚟！</span>`;
    } else {
      trayCoins.forEach((c, idx) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = `hkd-chip ${c.kind}`;
        chip.style.background = c.bg;
        chip.style.borderColor = c.border;
        chip.style.color = c.text;
        chip.textContent = c.label;
        chip.addEventListener("click", () => {
          if (locked) return;
          playSfx("tap");
          trayCoins.splice(idx, 1);
          feedbackMsg = "";
          renderCounter();
        });
        trayEl.appendChild(chip);
      });
    }

    const walletEl = container.querySelector("#mk-wallet");
    combo.syncArena();
    availableDenoms.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hkd-denom-btn ${d.kind}`;
      btn.style.background = d.bg;
      btn.style.borderColor = d.border;
      btn.style.color = d.text;
      btn.innerHTML = `<span style="font-size:1.45rem; font-weight:900;">${d.label}</span><span style="font-size:0.78rem; font-weight:800;">${d.sub}</span>`;
      btn.addEventListener("click", () => {
        if (locked) return;
        playSfx("tap");
        trayCoins.push(d);
        feedbackMsg = "";
        renderCounter();
      });
      walletEl.appendChild(btn);
    });

    container.querySelector("#mk-clear-btn").addEventListener("click", () => {
      if (locked) return;
      playSfx("tap");
      trayCoins = [];
      feedbackMsg = "";
      renderCounter();
    });

    container.querySelector("#mk-confirm-btn").addEventListener("click", () => {
      if (locked) return;
      if (currentSum10 === p.target10) {
        locked = true;
        score++;
        combo.hit(trayEl, "💰 精明小老闆！");
        feedbackMsg = `🎉 啱晒！${formatHKD(p.target10)} 銀碼完全正確，你係精明小老闆！`;
        feedbackOk = true;
        renderCounter();
        speakText("多謝小老闆，啱晒呀！", "zh-HK");
        setTimeout(() => {
          locked = false;
          trayCoins = [];
          feedbackMsg = "";
          qIdx++;
          renderCounter();
        }, 1300);
      } else if (currentSum10 < p.target10) {
        combo.miss();
        playSfx("wrong");
        feedbackMsg = `🤔 收銀盤依家係 ${formatHKD(currentSum10)}，仲差少少呀！再加多啲銀仔試吓！`;
        feedbackOk = false;
        renderCounter();
      } else {
        combo.miss();
        playSfx("wrong");
        feedbackMsg = `🤔 收銀盤依家係 ${formatHKD(currentSum10)}，放多咗少少喎！點選上面嘅銀仔可以攞返出嚟！`;
        feedbackOk = false;
        renderCounter();
      }
    });
  }

  renderCounter();
}
