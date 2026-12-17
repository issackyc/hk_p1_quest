/**
 * Extensible Mini-Game Plugin Registry + Subject Metadata + Shared Touch Difficulty Launcher
 * Automatically pre-selects the student's configured default difficulty!
 */

import { playSfx, speakText } from "../audio.js";
import { mountMathMonsterGame } from "./mathMonster.js";
import { mountEnglishMatchGame } from "./englishMatch.js";
import { mountChineseSentenceGame } from "./chineseSentence.js";
import { mountChineseRadicalGame } from "./chineseRadical.js";
import { mountEnglishPhonicsGame } from "./englishPhonics.js";
import { mountEnglishSentenceGame } from "./englishSentence.js";
import { mountMathMarketGame } from "./mathMarket.js";
import { mountGsDetectiveGame } from "./gsDetective.js";
import { mountGsHkGuideGame } from "./gsHkGuide.js";
import { mountGsScienceLabGame } from "./gsScienceLab.js";
import { mountMathBalanceGame } from "./mathBalance.js";
import { mountMathClockGame } from "./mathClock.js";
import { mountEnglishBingoGame } from "./englishBingo.js";
import { mountEnglishStoryGame } from "./englishStory.js";
import { mountChineseWritingGame } from "./chineseWriting.js";
import { mountChineseMeasureGame } from "./chineseMeasure.js";
import { mountGsSortingGame } from "./gsSorting.js";

export const SUBJECT_META = {
  chinese: { key: "chinese", label: "🀄 中文科", short: "中文", cls: "subj-chinese" },
  english: { key: "english", label: "🔤 英文科", short: "英文", cls: "subj-english" },
  math: { key: "math", label: "🔢 數學科", short: "數學", cls: "subj-math" },
  gs: { key: "gs", label: "🌍 常識科", short: "常識", cls: "subj-gs" },
  general: { key: "general", label: "⭐ 綜合科", short: "綜合", cls: "subj-gs" },
};

export const DIFFICULTY_META = {
  easy: { key: "easy", badge: "🌱 初階", short: "初階", color: "#10b981", bg: "#ecfdf5" },
  normal: { key: "normal", badge: "⭐ 標準", short: "標準", color: "#f59e0b", bg: "#fffbeb" },
  hard: { key: "hard", badge: "🔥 高階", short: "高階", color: "#ef4444", bg: "#fef2f2" },
};

const GAME_PLUGINS = {
  math_monster: { id: "math_monster", mount: mountMathMonsterGame },
  math_market: { id: "math_market", mount: mountMathMarketGame },
  math_balance: { id: "math_balance", mount: mountMathBalanceGame },
  math_clock: { id: "math_clock", mount: mountMathClockGame },
  english_match: { id: "english_match", mount: mountEnglishMatchGame },
  english_phonics: { id: "english_phonics", mount: mountEnglishPhonicsGame },
  english_sentence: { id: "english_sentence", mount: mountEnglishSentenceGame },
  english_bingo: { id: "english_bingo", mount: mountEnglishBingoGame },
  english_story: { id: "english_story", mount: mountEnglishStoryGame },
  chinese_sentence: { id: "chinese_sentence", mount: mountChineseSentenceGame },
  chinese_radical: { id: "chinese_radical", mount: mountChineseRadicalGame },
  chinese_writing: { id: "chinese_writing", mount: mountChineseWritingGame },
  chinese_measure: { id: "chinese_measure", mount: mountChineseMeasureGame },
  gs_detective: { id: "gs_detective", mount: mountGsDetectiveGame },
  gs_hk_guide: { id: "gs_hk_guide", mount: mountGsHkGuideGame },
  gs_science_lab: { id: "gs_science_lab", mount: mountGsScienceLabGame },
  gs_sorting: { id: "gs_sorting", mount: mountGsSortingGame },
};

export function registerGamePlugin(id, mountFn) {
  GAME_PLUGINS[id] = { id, mount: mountFn };
}

export function getGamePlugin(id) {
  return GAME_PLUGINS[id] || null;
}

export function getSubjectMeta(subjectKey) {
  return SUBJECT_META[subjectKey] || SUBJECT_META.general;
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function describeTierDetails(gameId, tierCfg, tierKey) {
  if (gameId === "math_monster") {
    const totalQ = (tierCfg.stages || 3) * (tierCfg.questions_per_stage || 5);
    if (tierKey === "normal") return `九九乘法＋3個數連乘 · 共 ${totalQ} 題`;
    if (tierKey === "hard") return `雙位數相乘挑戰 · 共 ${totalQ} 題`;
    const modeLabels = {
      p1_add_sub: "小一加減法",
      easy_mult: "2,3,4,5,10 初階乘法",
      multiplication: "2–9 九九乘法表",
      mixed: "加減乘混合挑戰",
    };
    return `${modeLabels[tierCfg.mode] || "算術挑戰"} · 共 ${totalQ} 題${tierCfg.show_visual_hint !== false ? " · 附圖解提示" : ""}`;
  }
  if (gameId === "english_match") {
    const totalP = (tierCfg.rounds || 3) * (tierCfg.pairs_per_round || 6);
    return `共 ${tierCfg.rounds || 3} 關（每關 ${tierCfg.pairs_per_round || 6} 對，合共 ${totalP} 對生字卡）`;
  }
  if (gameId === "chinese_radical") {
    return `共 ${tierCfg.questions_count || 8} 題部首合成挑戰（答啱 ${tierCfg.pass_correct || 5} 題過關）`;
  }
  if (gameId === "chinese_writing") {
    return `米字格筆順寫字 ${tierCfg.questions_count || 6} 字（寫好 ${tierCfg.pass_correct || 4} 字過關）`;
  }
  if (gameId === "chinese_measure") {
    return `量詞泡泡龍 ${tierCfg.questions_count || 8} 題（答啱 ${tierCfg.pass_correct || 5} 題過關 · 粵語朗讀）`;
  }
  if (gameId === "gs_sorting") {
    return `生活與科學快速分類 ${tierCfg.questions_count || 10} 張卡（分對 ${tierCfg.pass_correct || 7} 張過關）`;
  }
  if (gameId === "english_phonics") {
    return `聽音拼字 ${tierCfg.questions_count || 8} 題${tierCfg.show_phonics_hint !== false ? " · 附 Phonics 音節提示" : " · 進階無拼音提示"}`;
  }
  if (gameId === "english_sentence") {
    return `英文排句 ${tierCfg.questions_count || 8} 題（答啱 ${tierCfg.pass_correct || 5} 句過關 · 附英文單字發音）`;
  }
  if (gameId === "math_market") {
    const mLabels = {
      pay_simple: "2件合計與 $20 找贖",
      pay_and_change: "3件合計、5毫與 $50 找贖",
      cents_and_bills: "多件乘法、5毫與 $100 大額找贖",
    };
    return `${mLabels[tierCfg.market_mode] || "港幣收銀挑戰"} · 共 ${tierCfg.questions_count || 8} 位客人`;
  }
  if (gameId === "math_balance") {
    return `天平湊平與比大小共 ${tierCfg.questions_count || 8} 題（答啱 ${tierCfg.pass_correct || 5} 題過關）`;
  }
  if (gameId === "math_clock") {
    return `撥指針與認讀時間共 ${tierCfg.questions_count || 8} 題（答啱 ${tierCfg.pass_correct || 5} 題過關）`;
  }
  if (gameId === "english_bingo") {
    return `聽英文尋寶 ${tierCfg.rounds || 2} 局 3×3 Bingo（每局 ${tierCfg.calls_per_round || 6} 題）`;
  }
  if (gameId === "english_story") {
    const sCount = tierCfg.stories_count || 2;
    const qPer = tierCfg.questions_per_story || 3;
    return `聽英文小故事 ${sCount} 篇（共 ${sCount * qPer} 條理解題，答啱 ${tierCfg.pass_correct || 4} 題過關）`;
  }
  if (gameId === "gs_hk_guide") {
    return `香港地標交通、天氣穿衣與健康餐盤共 ${tierCfg.questions_count || 8} 站（答啱 ${tierCfg.pass_correct || 5} 站過關）`;
  }
  if (gameId === "gs_science_lab") {
    return `磁力、浮沉與自然科學實驗共 ${tierCfg.questions_count || 8} 題（預測成功 ${tierCfg.pass_correct || 5} 題過關）`;
  }
  if (gameId === "gs_detective") {
    return `三色回收箱分類＋香港常識共 ${tierCfg.questions_count || 8} 題（答啱 ${tierCfg.pass_correct || 5} 題過關）`;
  }
  return `共 ${tierCfg.questions_count || 8} 句排句挑戰（答啱 ${tierCfg.pass_correct || 5} 句過關）`;
}

/**
 * Renders a touch-friendly Pre-Game Difficulty Selector pre-selected to
 * `gamePayload.recommended_difficulty` (from the user's profile config),
 * then launches the chosen game plugin!
 */
export function launchGameWithDifficultySelector(container, gamePayload, callbacks) {
  const plugin = getGamePlugin(gamePayload.game_id);
  if (!plugin) return;

  const baseCfg = gamePayload.config || {};
  const presets = baseCfg.difficulty_presets || {};
  const defaultDiff = gamePayload.recommended_difficulty || baseCfg.default_difficulty || "normal";
  const allowSwitch = gamePayload.allow_difficulty_switch !== false;
  const subjMeta = getSubjectMeta(gamePayload.subject);

  let chosenDiff = ["easy", "normal", "hard"].includes(defaultDiff) ? defaultDiff : "normal";

  function renderSelector() {
    container.innerHTML = `
      <div class="game-arena" style="max-width:820px; margin:0 auto; text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; flex-wrap:wrap; gap:8px;">
          <button type="button" class="chunky-btn btn-gray" id="diff-back-btn">⬅ 返回學園</button>
          <div style="display:flex; align-items:center; gap:8px;">
            <span class="subject-badge ${subjMeta.cls}">${esc(subjMeta.label)}</span>
            <span class="g-pill">⏱️ 預計約 ${baseCfg.target_minutes || 5} 分鐘</span>
          </div>
        </div>

        <div style="font-size:4.4rem; margin-bottom:4px;">${esc(gamePayload.icon)}</div>
        <h2 style="font-size:1.85rem; font-weight:900; color:#0f172a;">${esc(gamePayload.title)}</h2>
        <p style="font-size:1rem; color:#64748b; font-weight:700; margin:6px 0 18px;">
          ${esc(gamePayload.subtitle)}
        </p>

        <div style="font-size:1.1rem; font-weight:900; color:#334155; margin-bottom:12px;">
          ${
            allowSwitch
              ? "👇 已根據你嘅個人配置預選難度，亦可以點選調整挑戰難度："
              : "🔒 老師／家長已為你設定專屬挑戰難度："
          }
        </div>

        <div class="diff-cards-grid" id="diff-cards-grid"></div>

        <div style="margin-top:22px;">
          <button type="button" class="chunky-btn btn-primary" id="diff-start-btn" style="min-height:66px; font-size:1.3rem; padding:14px 42px;">
            🚀 開始挑戰（${DIFFICULTY_META[chosenDiff].badge}）！
          </button>
        </div>
      </div>
    `;

    container.querySelector("#diff-back-btn").addEventListener("click", () => {
      playSfx("tap");
      callbacks.onExit();
    });

    const grid = container.querySelector("#diff-cards-grid");
    ["easy", "normal", "hard"].forEach((tierKey) => {
      const meta = DIFFICULTY_META[tierKey];
      const tierCfg = presets[tierKey] || {};
      const isSelected = chosenDiff === tierKey;
      const isUserDefault = defaultDiff === tierKey;
      const lockedOut = !allowSwitch && !isSelected;

      const card = document.createElement("button");
      card.type = "button";
      card.disabled = lockedOut;
      card.className = `diff-select-card ${isSelected ? "selected" : ""} ${lockedOut ? "locked" : ""}`;
      card.style.setProperty("--diff-color", meta.color);
      card.style.setProperty("--diff-bg", meta.bg);

      card.innerHTML = `
        <div class="diff-card-top">
          <span class="diff-tier-badge">${esc(tierCfg.label || meta.badge)}</span>
          ${isUserDefault ? `<span class="user-default-pill">✨ 你嘅預設</span>` : ""}
        </div>
        <div class="diff-desc-line">${esc(describeTierDetails(gamePayload.game_id, tierCfg, tierKey))}</div>
        <div class="diff-bonus-line">
          過關額外獎勵：<strong>+${tierCfg.bonus_stars ?? 2} ⭐</strong> ｜ <strong>+${tierCfg.bonus_coins ?? 2} 🪙</strong>
        </div>
      `;

      if (!lockedOut) {
        card.addEventListener("click", () => {
          playSfx("tap");
          chosenDiff = tierKey;
          renderSelector();
        });
      }
      grid.appendChild(card);
    });

    container.querySelector("#diff-start-btn").addEventListener("click", () => {
      playSfx("fanfare");
      speakText(`開始${gamePayload.title}，${DIFFICULTY_META[chosenDiff].short}難度，加油呀！`, "zh-HK");
      const activeTierCfg = {
        ...baseCfg,
        ...(presets[chosenDiff] || {}),
        difficulty: chosenDiff,
        difficulty_badge: DIFFICULTY_META[chosenDiff].badge,
      };
      const mergedPayload = {
        ...gamePayload,
        difficulty: chosenDiff,
        config: activeTierCfg,
      };
      plugin.mount(container, mergedPayload, {
        onExit: callbacks.onExit,
        onFinish: (result) => {
          callbacks.onFinish({
            ...result,
            difficulty: chosenDiff,
          });
        },
      });
    });
  }

  renderSelector();
}
