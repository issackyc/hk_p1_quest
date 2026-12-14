/**
 * REST API Client & Session Token Storage for HK P.1 Quest Academy
 */

const TOKEN_STORAGE_KEY = "hk_p1_quest_token_v1";

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {}
}

export async function apiGet(path) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, { method: "GET", headers });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || `請求失敗 (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function apiPost(path, body = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(path, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.error || `操作失敗 (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}


export function isImageAvatar(avatar) {
  const s = String(avatar || "").trim();
  return s.startsWith("/api/avatars/") || s.startsWith("data:image/");
}

function escAttr(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function renderAvatarHtml(avatar, extraClass = "") {
  const val = String(avatar || "🦁").trim() || "🦁";
  if (isImageAvatar(val)) {
    return `<img src="${escAttr(val)}" alt="頭像" class="avatar-img ${escAttr(extraClass)}" />`;
  }
  return escAttr(val);
}

export function cropImageFileToDataUrl(file, size = 256, quality = 0.86) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("未選擇圖片"));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("讀取圖片失敗"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("圖片格式不支援"));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - minSide) / 2);
        const sy = Math.floor((img.height - minSide) / 2);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
