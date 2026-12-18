/**
 * Game 17: 📖 英文科 · 英文小故事劇場 (English Story Theater)
 * Interactive British English story listening + tap-to-learn vocabulary + comprehension quiz.
 */

import { playSfx, speakText, speakTextWithCallbacks, stopSpeaking } from "../audio.js";
import { createComboTracker } from "../fx.js";
import { renderStoryIllustration } from "./storyIllustrations.js";

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str ?? "";
  return d.innerHTML;
}

function highlightVocabInSentence(sentenceEn, vocabList) {
  let html = esc(sentenceEn);
  if (!Array.isArray(vocabList) || vocabList.length === 0) return html;
  const sorted = [...vocabList].sort((a, b) => (b.word || "").length - (a.word || "").length);
  for (const v of sorted) {
    const w = String(v.word || "").trim();
    if (!w) continue;
    const escapedRe = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`\\b(${escapedRe})\\b`, "gi");
    html = html.replace(re, `<mark class="est-vocab-mark">$1</mark>`);
  }
  return html;
}

export function mountEnglishStoryGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const storiesTarget = Math.max(1, Number(cfg.stories_count || (difficulty === "hard" ? 3 : 2)));
  const questionsPerStory = Math.max(1, Number(cfg.questions_per_story || (difficulty === "easy" ? 2 : 3)));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));

  let filteredRaw = (gamePayload.questions || []).filter((q) => (q.stage || 1) <= maxStage);
  if (filteredRaw.length < storiesTarget) filteredRaw = gamePayload.questions || [];

  // Prefer stories matching the chosen stage first on normal/hard
  let orderedPool = [];
  if (difficulty === "hard") {
    const stage3 = shuffle(filteredRaw.filter((q) => (q.stage || 1) === 3));
    const others = shuffle(filteredRaw.filter((q) => (q.stage || 1) < 3));
    orderedPool = [...stage3, ...others];
  } else if (difficulty === "normal") {
    const stage2 = shuffle(filteredRaw.filter((q) => (q.stage || 1) === 2));
    const others = shuffle(filteredRaw.filter((q) => (q.stage || 1) !== 2));
    orderedPool = [...stage2, ...others];
  } else {
    orderedPool = shuffle(filteredRaw);
  }

  const stories = orderedPool.slice(0, Math.min(storiesTarget, orderedPool.length)).map((q) => {
    const d = q.data || {};
    const qs = Array.isArray(d.questions) ? d.questions.slice(0, questionsPerStory) : [];
    return {
      title_en: d.title_en || "A Fun English Story",
      title_zh: d.title_zh || "英文小故事",
      emoji: d.emoji || "📖",
      theme: d.theme || "故事",
      sentences: Array.isArray(d.sentences) ? d.sentences : [],
      vocab: Array.isArray(d.vocab) ? d.vocab : [],
      questions: qs,
    };
  });

  if (stories.length === 0) {
    stories.push({
      title_en: "Mimi the Hungry Cat",
      title_zh: "肚餓的小貓咪咪",
      emoji: "🐱",
      theme: "動物",
      sentences: [
        { en: "Mimi is a small white cat.", zh: "咪咪是一隻白色的小貓。" },
        { en: "She finds a big fish in her bowl.", zh: "她在碗裡找到一條大魚。" },
      ],
      vocab: [{ word: "fish", zh: "魚", emoji: "🐟" }],
      questions: [
        {
          q_en: "What colour is Mimi?",
          q_zh: "咪咪是什麼顏色的？",
          choices: ["⬜ White", "⬛ Black", "🟧 Orange", "🟫 Brown"],
          answer_idx: 0,
          clue_idx: 0,
        },
      ],
    });
  }

  const totalQuestions = stories.reduce((sum, s) => sum + s.questions.length, 0);
  const passNeed = Math.min(totalQuestions, Number(cfg.pass_correct || Math.ceil(totalQuestions * 0.65)));

  let storyIdx = 0;
  let phase = "listen"; // "listen" | "quiz"
  let storyQIdx = 0;
  let globalAnswered = 0;
  let score = 0;

  let showEnglish = cfg.show_english_default !== undefined ? Boolean(cfg.show_english_default) : difficulty !== "hard";
  let showChinese = cfg.show_chinese_default !== undefined ? Boolean(cfg.show_chinese_default) : difficulty === "easy";
  let slowMode = false;
  let activeSentenceIdx = -1;
  let isPlayingStory = false;
  let playRunId = 0;
  let playPauseTimer = null;
  let selectedVocabWord = null;

  // Quiz state for current question
  let quizAnswered = false;
  let quizPickedIdx = -1;
  let quizWasCorrect = false;
  let showQuizZh = showChinese;

  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#est-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function stopStoryPlayback() {
    playRunId++;
    isPlayingStory = false;
    if (playPauseTimer) {
      clearTimeout(playPauseTimer);
      playPauseTimer = null;
    }
    stopSpeaking();
  }

  function cleanup() {
    clearInterval(timerInterval);
    stopStoryPlayback();
  }

  function getSpeedRate() {
    return slowMode ? 0.82 : 1.0;
  }

  function playStoryFrom(startIdx = 0) {
    const story = stories[storyIdx];
    if (!story || !story.sentences.length) return;
    stopStoryPlayback();
    isPlayingStory = true;
    const runId = playRunId;

    function playNext(idx) {
      if (runId !== playRunId || !isPlayingStory) return;
      if (idx >= story.sentences.length) {
        isPlayingStory = false;
        activeSentenceIdx = -1;
        render();
        return;
      }
      activeSentenceIdx = idx;
      render();
      const s = story.sentences[idx];
      speakTextWithCallbacks(s.en, "en-GB", {
        playbackRate: getSpeedRate(),
        onEnd: () => {
          if (runId !== playRunId || !isPlayingStory) return;
          playPauseTimer = setTimeout(() => {
            playNext(idx + 1);
          }, 360);
        },
        onError: () => {
          if (runId !== playRunId || !isPlayingStory) return;
          isPlayingStory = false;
          render();
        },
      });
    }

    playNext(startIdx);
  }

  function playSingleSentence(idx) {
    const story = stories[storyIdx];
    if (!story || !story.sentences[idx]) return;
    stopStoryPlayback();
    activeSentenceIdx = idx;
    render();
    const runId = playRunId;
    speakTextWithCallbacks(story.sentences[idx].en, "en-GB", {
      playbackRate: getSpeedRate(),
      onEnd: () => {
        if (runId !== playRunId) return;
        activeSentenceIdx = -1;
        render();
      },
    });
  }

  function enterQuizPhase() {
    stopStoryPlayback();
    activeSentenceIdx = -1;
    phase = "quiz";
    showQuizZh = showChinese;
    render();
    const q = stories[storyIdx].questions[storyQIdx];
    if (q) {
      speakTextWithCallbacks(q.q_en, "en-GB", { playbackRate: getSpeedRate() });
    }
  }

  function advanceAfterQuestion() {
    stopStoryPlayback();
    const story = stories[storyIdx];
    quizAnswered = false;
    quizPickedIdx = -1;
    quizWasCorrect = false;
    storyQIdx++;

    if (storyQIdx < story.questions.length) {
      showQuizZh = showChinese;
      render();
      const nextQ = story.questions[storyQIdx];
      if (nextQ) speakTextWithCallbacks(nextQ.q_en, "en-GB", { playbackRate: getSpeedRate() });
      return;
    }

    // Next story or finish
    storyIdx++;
    storyQIdx = 0;
    selectedVocabWord = null;
    if (storyIdx >= stories.length) {
      cleanup();
      const durationSec = Math.floor((Date.now() - startTime) / 1000);
      callbacks.onFinish({
        score,
        max_score: totalQuestions,
        passed: score >= passNeed,
        duration_sec: durationSec,
      });
      return;
    }

    phase = "listen";
    activeSentenceIdx = -1;
    render();
  }

  function renderTopBar() {
    return `
      <div class="game-topbar">
        <button type="button" class="chunky-btn btn-gray" id="est-quit-btn">⬅ 返回學園</button>
        <div class="game-status-pills">
          <span class="subject-badge subj-english">🔤 英文科</span>
          <span class="g-pill" style="background:#fef3c7; color:#b45309;">${esc(diffBadge)}</span>
          <span class="g-pill">📖 故事 ${storyIdx + 1}/${stories.length}</span>
          <span class="g-pill">⭐ 答啱 ${score}/${totalQuestions}</span>
          <span class="g-pill" id="est-timer">⏱️ 00:00</span>
        </div>
      </div>
    `;
  }

  function renderListenPhase(story) {
    const sentenceRowsHtml = story.sentences
      .map((s, idx) => {
        const isActive = idx === activeSentenceIdx;
        return `
          <button type="button" class="est-sentence-row ${isActive ? "active" : ""}" data-sidx="${idx}">
            <span class="est-s-num">${idx + 1}</span>
            <span class="est-s-body">
              <span class="est-s-en">${highlightVocabInSentence(s.en, story.vocab)}</span>
              ${showChinese ? `<span class="est-s-zh">${esc(s.zh)}</span>` : ""}
            </span>
            <span class="est-s-speaker">${isActive ? "🔊" : "🔈"}</span>
          </button>
        `;
      })
      .join("");

    const pureListeningDots = story.sentences
      .map(
        (_, idx) =>
          `<button type="button" class="est-dot-btn ${idx === activeSentenceIdx ? "active" : ""}" data-sidx="${idx}" title="聽第 ${idx + 1} 句">${idx + 1}</button>`
      )
      .join("");

    const vocabHtml = story.vocab
      .map((v) => {
        const isPicked = selectedVocabWord === v.word;
        return `
          <button type="button" class="est-vocab-pill ${isPicked ? "active" : ""}" data-word="${esc(v.word)}">
            <span>${esc(v.emoji || "✨")}</span>
            <strong>${esc(v.word)}</strong>
            ${isPicked || showChinese ? `<span class="est-vocab-zh">${esc(v.zh)}</span>` : `<span class="est-vocab-tap">🔊</span>`}
          </button>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="game-arena">
        ${renderTopBar()}

        <div class="est-book-card">
          <div class="est-illus-banner">${renderStoryIllustration(story)}</div>
          <div class="est-book-header">
            <div class="est-book-emoji">${esc(story.emoji)}</div>
            <div class="est-book-titles">
              <span class="est-theme-tag">📚 ${esc(story.theme)}故事</span>
              <h2 class="est-title-en">${esc(story.title_en)}</h2>
              <div class="est-title-zh">${esc(story.title_zh)}</div>
            </div>
          </div>

          <div class="est-controls-bar">
            <button type="button" class="chunky-btn ${isPlayingStory ? "btn-sunny" : "btn-primary"}" id="est-play-btn">
              ${isPlayingStory ? "⏸ 暫停朗讀" : "▶️ 播放故事"}
            </button>
            <button type="button" class="chunky-btn btn-gray" id="est-replay-btn">🔄 從頭重聽</button>
            <button type="button" class="mini-btn ${slowMode ? "primary" : ""}" id="est-speed-btn">
              ${slowMode ? "🐢 慢速 (0.8×)" : "🐇 正常語速"}
            </button>
          </div>

          <div class="est-toggles-bar">
            <button type="button" class="mini-btn ${showEnglish ? "primary" : ""}" id="est-toggle-en">
              ${showEnglish ? "👁️ 英文原文：開" : "🙈 英文原文：關（純聽力）"}
            </button>
            <button type="button" class="mini-btn ${showChinese ? "primary" : ""}" id="est-toggle-zh">
              ${showChinese ? "🀄 中文翻譯：開" : "🀄 中文翻譯：關"}
            </button>
          </div>

          ${
            showEnglish
              ? `<div class="est-sentences-list">${sentenceRowsHtml}</div>`
              : `
                <div class="est-pure-listen-box">
                  <div class="est-wave-icon">${isPlayingStory ? "🎧 正在朗讀故事…" : "🎧 純聽力挑戰模式"}</div>
                  <p class="est-pure-hint">
                    ${
                      activeSentenceIdx >= 0
                        ? `正在播放第 <strong>${activeSentenceIdx + 1} / ${story.sentences.length}</strong> 句，專心聽喔！`
                        : "按「▶️ 播放故事」用心聆聽，或點下方數字重聽指定句子；有需要可開啟英文原文。"
                    }
                  </p>
                  <div class="est-dots-row">${pureListeningDots}</div>
                </div>
              `
          }

          ${
            story.vocab.length > 0
              ? `
                <div class="est-vocab-section">
                  <div class="est-vocab-label">✨ 重點生字點讀卡（點選聽發音＋睇中文解釋）：</div>
                  <div class="est-vocab-grid">${vocabHtml}</div>
                </div>
              `
              : ""
          }

          <div class="est-footer-cta">
            <button type="button" class="chunky-btn btn-green" id="est-start-quiz-btn" style="min-height:60px; font-size:1.2rem; padding:12px 32px;">
              ${storyQIdx > 0 ? "🧠 返回繼續答題！" : `🧠 聽完故事，挑戰 ${story.questions.length} 條理解題！`}
            </button>
          </div>
        </div>
      </div>
    `;

    bindCommonEvents();

    container.querySelector("#est-play-btn").addEventListener("click", () => {
      playSfx("tap");
      if (isPlayingStory) {
        stopStoryPlayback();
        render();
      } else {
        const resumeIdx = activeSentenceIdx >= 0 && activeSentenceIdx < story.sentences.length ? activeSentenceIdx : 0;
        playStoryFrom(resumeIdx);
      }
    });

    container.querySelector("#est-replay-btn").addEventListener("click", () => {
      playSfx("tap");
      playStoryFrom(0);
    });

    container.querySelector("#est-speed-btn").addEventListener("click", () => {
      playSfx("tap");
      slowMode = !slowMode;
      render();
    });

    container.querySelector("#est-toggle-en").addEventListener("click", () => {
      playSfx("tap");
      showEnglish = !showEnglish;
      render();
    });

    container.querySelector("#est-toggle-zh").addEventListener("click", () => {
      playSfx("tap");
      showChinese = !showChinese;
      render();
    });

    container.querySelectorAll("[data-sidx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-sidx"));
        playSingleSentence(idx);
      });
    });

    container.querySelectorAll(".est-vocab-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopStoryPlayback();
        activeSentenceIdx = -1;
        const word = btn.getAttribute("data-word");
        selectedVocabWord = word;
        render();
        speakText(word, "en-GB");
      });
    });

    container.querySelector("#est-start-quiz-btn").addEventListener("click", () => {
      playSfx("tap");
      enterQuizPhase();
    });
  }

  function renderQuizPhase(story) {
    const q = story.questions[storyQIdx];
    const clueSentence = story.sentences[q.clue_idx ?? 0];

    const choicesHtml = (q.choices || [])
      .map((choiceText, idx) => {
        let stateCls = "";
        if (quizAnswered) {
          if (idx === q.answer_idx) stateCls = "correct";
          else if (idx === quizPickedIdx) stateCls = "wrong";
        }
        return `
          <button type="button" class="est-choice-btn ${stateCls}" data-cidx="${idx}" ${quizAnswered ? "disabled" : ""}>
            ${esc(choiceText)}
          </button>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="game-arena">
        ${renderTopBar()}

        <div class="est-quiz-card">
          <div class="est-quiz-header">
            <span class="est-theme-tag">${esc(story.emoji)} ${esc(story.title_en)} · 第 ${storyQIdx + 1}/${story.questions.length} 題</span>
            <button type="button" class="mini-btn" id="est-back-story-btn">🎧 重聽故事</button>
          </div>
          <div class="est-illus-banner compact">${renderStoryIllustration(story)}</div>

          <div class="est-question-box">
            <div class="est-q-en-row">
              <h3 class="est-q-en">${esc(q.q_en)}</h3>
              <button type="button" class="speak-mini-btn" id="est-speak-q" title="重讀題目">🔊</button>
            </div>
            ${
              showQuizZh
                ? `<div class="est-q-zh">${esc(q.q_zh)}</div>`
                : `<button type="button" class="mini-btn" id="est-show-qzh-btn" style="margin-top:8px;">🀄 顯示中文題意</button>`
            }
          </div>

          <div class="est-choices-grid">${choicesHtml}</div>

          ${
            quizAnswered
              ? `
                <div class="est-feedback-box ${quizWasCorrect ? "ok" : "bad"}">
                  <div class="est-fb-title">
                    ${quizWasCorrect ? "🎉 Awesome! 你聽得好清楚呀！" : "💡 唔緊要，一齊聽多次故事關鍵句："}
                  </div>
                  ${
                    clueSentence
                      ? `
                        <div class="est-clue-line">
                          <span>「${esc(clueSentence.en)}」</span>
                          <button type="button" class="speak-mini-btn" id="est-speak-clue" title="重聽關鍵句" style="width:38px;height:38px;font-size:1rem;">🔊</button>
                        </div>
                        <div class="est-clue-zh">${esc(clueSentence.zh)}</div>
                      `
                      : ""
                  }
                  <div style="margin-top:12px;">
                    <button type="button" class="chunky-btn btn-primary" id="est-next-q-btn">
                      ${
                        storyQIdx + 1 < story.questions.length
                          ? "➡️ 下一題"
                          : storyIdx + 1 < stories.length
                          ? "📖 進入下一個故事"
                          : "🏆 查看成績"
                      }
                    </button>
                  </div>
                </div>
              `
              : ""
          }
        </div>
      </div>
    `;

    bindCommonEvents();
    combo.syncArena();

    container.querySelector("#est-back-story-btn").addEventListener("click", () => {
      playSfx("tap");
      stopStoryPlayback();
      phase = "listen";
      render();
    });

    container.querySelector("#est-speak-q").addEventListener("click", () => {
      speakTextWithCallbacks(q.q_en, "en-GB", { playbackRate: getSpeedRate() });
    });

    const showZhBtn = container.querySelector("#est-show-qzh-btn");
    if (showZhBtn) {
      showZhBtn.addEventListener("click", () => {
        playSfx("tap");
        showQuizZh = true;
        render();
      });
    }

    container.querySelectorAll(".est-choice-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (quizAnswered) return;
        const idx = Number(btn.getAttribute("data-cidx"));
        quizAnswered = true;
        quizPickedIdx = idx;
        globalAnswered++;
        quizWasCorrect = idx === q.answer_idx;

        if (quizWasCorrect) {
          score++;
          playSfx("correct");
          combo.hit(btn, "📖 Great Listener!");
          if (clueSentence) {
            speakTextWithCallbacks(clueSentence.en, "en-GB", { playbackRate: getSpeedRate() });
          }
        } else {
          playSfx("wrong");
          combo.miss();
          if (clueSentence) {
            speakTextWithCallbacks(clueSentence.en, "en-GB", { playbackRate: getSpeedRate() });
          }
        }
        render();
      });
    });

    const clueSpeakBtn = container.querySelector("#est-speak-clue");
    if (clueSpeakBtn && clueSentence) {
      clueSpeakBtn.addEventListener("click", () => {
        speakTextWithCallbacks(clueSentence.en, "en-GB", { playbackRate: getSpeedRate() });
      });
    }

    const nextBtn = container.querySelector("#est-next-q-btn");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        playSfx("tap");
        advanceAfterQuestion();
      });
    }
  }

  function bindCommonEvents() {
    const quitBtn = container.querySelector("#est-quit-btn");
    if (quitBtn) {
      quitBtn.addEventListener("click", () => {
        cleanup();
        callbacks.onExit();
      });
    }
  }

  function render() {
    const story = stories[storyIdx];
    if (!story) return;
    if (phase === "listen") renderListenPhase(story);
    else renderQuizPhase(story);
  }

  render();
}
