/**
 * Game 14: 🀄 中文科 · 魔法筆順畫室 (Magic Stroke Writing Studio)
 * Touch-friendly Mi-Zi-Ge canvas where kids trace Chinese character strokes with sparkle FX!
 */

import { playSfx, speakText } from "../audio.js";
import { createComboTracker, spawnTapBurst } from "../fx.js";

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

export function mountChineseWritingGame(container, gamePayload, callbacks) {
  const cfg = gamePayload.config || {};
  const difficulty = gamePayload.difficulty || cfg.difficulty || "normal";
  const diffBadge = cfg.difficulty_badge || "⭐ 標準";
  const targetCount = Math.max(3, Number(cfg.questions_count || 6));
  const maxStage = Number(cfg.max_stage || (difficulty === "easy" ? 1 : difficulty === "normal" ? 2 : 3));
  const showGuides = cfg.show_stroke_guides !== undefined ? Boolean(cfg.show_stroke_guides) : difficulty !== "hard";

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
  let strokeIdx = 0;
  let completedChar = false;
  let hadMistakeOnChar = false;
  let hintMsg = "";
  let demoPlaying = false;
  const mistakes = [];
  const startTime = Date.now();
  const combo = createComboTracker(container);

  const timerInterval = setInterval(() => {
    const el = container.querySelector("#cw-timer");
    if (!el) return;
    const sec = Math.floor((Date.now() - startTime) / 1000);
    el.textContent = `⏱️ ${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  }, 1000);

  function cleanup() {
    clearInterval(timerInterval);
  }

  function initChar() {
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
    strokeIdx = 0;
    completedChar = false;
    hadMistakeOnChar = false;
    hintMsg = "沿住藍色起筆圓點，順住方向寫出一筆！";
    render();
    const q = questions[qIdx];
    speakText(`請跟住筆順寫「${q.char}」，${q.word}嘅${q.char}！`, "zh-HK");
  }

  function drawBoard(canvas, userPoints = null, demoProgress = null) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    const q = questions[qIdx];
    const strokes = q.strokes || [];

    ctx.clearRect(0, 0, W, H);

    // 1. Mi-Zi-Ge background grid
    ctx.save();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H);
    ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2);
    ctx.moveTo(0, 0); ctx.lineTo(W, H);
    ctx.moveTo(W, 0); ctx.lineTo(0, H);
    ctx.stroke();
    ctx.restore();

    // 2. Faint reference Chinese character
    ctx.save();
    ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
    ctx.font = `900 ${Math.round(W * 0.72)}px "PingFang HK", "Noto Sans TC", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(q.char, W / 2, H / 2 + 6);
    ctx.restore();

    // 3. Completed strokes (solid dark emerald/indigo)
    for (let i = 0; i < strokeIdx; i++) {
      const pts = strokes[i];
      if (!pts || pts.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = completedChar ? "#10b981" : "#1e293b";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo((pts[0][0] / 100) * W, (pts[0][1] / 100) * H);
      for (let k = 1; k < pts.length; k++) {
        ctx.lineTo((pts[k][0] / 100) * W, (pts[k][1] / 100) * H);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 4. Current active stroke guide
    if (!completedChar && strokeIdx < strokes.length) {
      const cur = strokes[strokeIdx];
      if (cur && cur.length >= 2) {
        if (showGuides || demoProgress !== null) {
          ctx.save();
          ctx.strokeStyle = "rgba(59, 130, 246, 0.42)";
          ctx.lineWidth = 10;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo((cur[0][0] / 100) * W, (cur[0][1] / 100) * H);
          for (let k = 1; k < cur.length; k++) {
            ctx.lineTo((cur[k][0] / 100) * W, (cur[k][1] / 100) * H);
          }
          ctx.stroke();
          ctx.restore();
        }

        // Start dot
        const sx = (cur[0][0] / 100) * W;
        const sy = (cur[0][1] / 100) * H;
        ctx.save();
        ctx.fillStyle = "#2563eb";
        ctx.beginPath();
        ctx.arc(sx, sy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(strokeIdx + 1), sx, sy + 1);
        ctx.restore();

        // Demo animated dot if active
        if (demoProgress !== null) {
          const segIdx = Math.min(cur.length - 2, Math.floor(demoProgress * (cur.length - 1)));
          const localT = demoProgress * (cur.length - 1) - segIdx;
          const p0 = cur[segIdx];
          const p1 = cur[segIdx + 1];
          const dx = ((p0[0] + (p1[0] - p0[0]) * localT) / 100) * W;
          const dy = ((p0[1] + (p1[1] - p0[1]) * localT) / 100) * H;
          ctx.save();
          ctx.fillStyle = "#f59e0b";
          ctx.beginPath();
          ctx.arc(dx, dy, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 5. User's live ink path
    if (userPoints && userPoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(userPoints[0][0], userPoints[0][1]);
      for (let i = 1; i < userPoints.length; i++) {
        ctx.lineTo(userPoints[i][0], userPoints[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function checkStrokeMatch(userPts, targetPts, W, H) {
    if (!userPts || userPts.length < 2 || !targetPts || targetPts.length < 2) return false;
    const norm = userPts.map(([x, y]) => [(x / W) * 100, (y / H) * 100]);
    const uStart = norm[0];
    const uEnd = norm[norm.length - 1];
    const tStart = targetPts[0];
    const tEnd = targetPts[targetPts.length - 1];

    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const startDist = dist(uStart, tStart);
    const endDist = dist(uEnd, tEnd);

    // Total path length drawn by user
    let uLen = 0;
    for (let i = 1; i < norm.length; i++) uLen += dist(norm[i - 1], norm[i]);

    // Kid-friendly generous tolerance
    return startDist <= 28 && endDist <= 32 && uLen >= 6;
  }

  function attachCanvasHandlers() {
    const canvas = container.querySelector("#cw-canvas");
    if (!canvas) return;
    drawBoard(canvas);

    let drawing = false;
    let pts = [];

    function getPt(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return [(e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY];
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (completedChar || demoPlaying) return;
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      pts = [getPt(e)];
      drawBoard(canvas, pts);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      e.preventDefault();
      pts.push(getPt(e));
      drawBoard(canvas, pts);
    });

    const finishStroke = (e) => {
      if (!drawing) return;
      drawing = false;
      const q = questions[qIdx];
      const target = (q.strokes || [])[strokeIdx];
      if (checkStrokeMatch(pts, target, canvas.width, canvas.height)) {
        strokeIdx += 1;
        playSfx("tap");
        const rect = canvas.getBoundingClientRect();
        const lastPt = pts[pts.length - 1];
        spawnTapBurst(
          rect.left + (lastPt[0] / canvas.width) * rect.width,
          rect.top + (lastPt[1] / canvas.height) * rect.height,
          6,
          ["✨", "⭐"]
        );

        if (strokeIdx >= (q.strokes || []).length) {
          completedChar = true;
          if (!hadMistakeOnChar) score += 1;
          else score += 1; // Completing the character still counts as mastery!
          playSfx("fanfare");
          combo.hit(canvas, "🖌️ +1");
          spawnTapBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, [q.emoji || "🌟", "✨", "🎉"]);
          hintMsg = `🎉 寫好「${q.char}」字啦！`;
          render();
          speakText(`好犀利！${q.char}，${q.word}！${q.explain}`, "zh-HK");
        } else {
          hintMsg = `✅ 第 ${strokeIdx} 筆啱晒！跟住寫第 ${strokeIdx + 1} 筆！`;
          render();
        }
      } else {
        playSfx("wrong");
        if (!hadMistakeOnChar) {
          hadMistakeOnChar = true;
          mistakes.push({
            subject: "chinese",
            game_id: "chinese_writing",
            prompt: `書寫漢字「${q.char}」（${q.word}）`,
            expected: `共 ${(q.strokes || []).length} 畫正確筆順`,
            given: `第 ${strokeIdx + 1} 筆方向未對準`,
            explain: q.explain || "",
          });
        }
        hintMsg = `💡 試下由藍色圓點「${strokeIdx + 1}」開始，順住虛線方向寫！`;
        drawBoard(canvas, null);
        const hintEl = container.querySelector("#cw-hint");
        if (hintEl) hintEl.textContent = hintMsg;
      }
    };

    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", () => {
      drawing = false;
      drawBoard(canvas, null);
    });
  }

  function playDemo() {
    if (completedChar || demoPlaying) return;
    const canvas = container.querySelector("#cw-canvas");
    if (!canvas) return;
    demoPlaying = true;
    let t = 0;
    const step = () => {
      t += 0.05;
      if (t >= 1) {
        demoPlaying = false;
        drawBoard(canvas, null, null);
        return;
      }
      drawBoard(canvas, null, t);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function render() {
    const q = questions[qIdx];
    const totalStrokes = (q.strokes || []).length;
    const pct = Math.round((qIdx / questions.length) * 100);

    container.innerHTML = `
      <div class="game-shell">
        <div class="game-topbar">
          <button type="button" class="chunky-btn btn-gray" id="cw-quit">⬅ 返回學園</button>
          <div class="game-progress-wrap">
            <div class="game-progress-text">
              <span>🖌️ 魔法筆順畫室 <span class="diff-inline-tag">${esc(diffBadge)}</span></span>
              <span>第 ${qIdx + 1} / ${questions.length} 字 · ✅ ${score}</span>
            </div>
            <div class="game-progress-bar"><div class="game-progress-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="game-timer-pill" id="cw-timer">⏱️ 00:00</div>
        </div>

        <div class="cw-stage-card">
          <div class="cw-header-row">
            <div class="cw-word-badge">${esc(q.emoji || "🖌️")} 詞語：<strong>${esc(q.word)}</strong></div>
            <div class="cw-stroke-pill">筆順進度：${Math.min(strokeIdx, totalStrokes)} / ${totalStrokes} 畫</div>
          </div>

          <div class="cw-hint-bar" id="cw-hint">${esc(hintMsg)}</div>

          <div class="cw-canvas-wrap">
            <canvas id="cw-canvas" class="cw-canvas" width="280" height="280"></canvas>
            ${
              completedChar
                ? `<div class="cw-magic-reveal">
                     <div class="cw-reveal-emoji">${esc(q.emoji || "✨")}</div>
                     <div class="cw-reveal-word">${esc(q.char)} · ${esc(q.word)}</div>
                   </div>`
                : ""
            }
          </div>

          ${
            completedChar
              ? `<div class="mb-feedback ok" style="margin-top:14px;">
                   <strong>🎉 筆順小畫家！完美寫出「${esc(q.char)}」！</strong>
                   <div class="mb-explain">${esc(q.explain || "")}</div>
                   <button type="button" class="touch-btn primary" id="cw-next">${qIdx + 1 >= questions.length ? "🏁 睇成績" : "➡️ 下一個字"}</button>
                 </div>`
              : `<div class="cw-tools-row">
                   <button type="button" class="mini-btn primary" id="cw-demo">👀 示範呢一筆</button>
                   <button type="button" class="mini-btn" id="cw-speak">🔊 讀出詞語</button>
                 </div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#cw-quit")?.addEventListener("click", () => {
      cleanup();
      callbacks.onExit();
    });
    container.querySelector("#cw-demo")?.addEventListener("click", () => {
      playSfx("click");
      playDemo();
    });
    container.querySelector("#cw-speak")?.addEventListener("click", () => {
      speakText(`${q.char}，${q.word}`, "zh-HK");
    });
    container.querySelector("#cw-next")?.addEventListener("click", () => {
      playSfx("click");
      qIdx += 1;
      initChar();
    });

    attachCanvasHandlers();
  }

  initChar();
}
