// 작은 DOM 도우미. 다른 학생이 쓴 글은 항상 textContent로만 넣습니다.
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v; // 우리가 만든 문자열에만 사용
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  return e;
}
export const $ = (s, r = document) => r.querySelector(s);

export function toast(msg, ms = 2200) {
  let t = document.getElementById("toast");
  if (!t) { t = el("div", { id: "toast" }); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), ms);
}

export function safeUrl(u) {
  try { const x = new URL(String(u).trim()); return x.protocol === "https:" || x.protocol === "http:" ? x.href : null; } catch { return null; }
}

export function norm(s) {
  return String(s || "").toLowerCase().normalize("NFC").replace(/[\s\p{P}\p{S}「」『』]/gu, "");
}
// 두 답이 같은 답인지 느슨하게 비교 (한쪽이 다른 쪽을 포함하면 정답)
export function looseMatch(a, b) {
  const x = norm(a), y = norm(b);
  if (x.length < 2 || y.length < 2) return x === y && x.length > 0;
  return x.includes(y) || y.includes(x);
}

export async function resizeImage(file, max = 1000, q = 0.72) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    let out = c.toDataURL("image/jpeg", q);
    if (out.length > 700000) out = c.toDataURL("image/jpeg", 0.5);
    return out;
  } finally { URL.revokeObjectURL(url); }
}

export async function copyText(t) {
  try { await navigator.clipboard.writeText(t); toast("복사했어요"); }
  catch { const a = el("textarea", {}, t); document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); toast("복사했어요"); }
}

// 같은 입력이면 늘 같은 순서가 나오는 섞기 (배정용)
export function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
export function seededShuffle(arr, seed) {
  const a = [...arr]; let x = hash(seed) || 1;
  for (let i = a.length - 1; i > 0; i--) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; const j = (x >>> 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// 원형 배정: 각 학생이 자기 것을 뺀 k개를 받고, 각 항목도 대략 k번씩 배정됩니다.
export function ringAssign(nos, k, seed) {
  const order = seededShuffle(nos.map(String), seed);
  const n = order.length, map = {};
  for (let i = 0; i < n; i++) {
    map[order[i]] = [];
    for (let d = 1; d <= Math.min(k, n - 1); d++) map[order[i]].push(order[(i + d) % n]);
  }
  return map;
}

export const isCorrect = (item, v) => {
  if (item.answer == null || v == null) return null;
  if (Array.isArray(item.answer) && item.kind === "radio") return item.answer.includes(Number(v));
  if (Array.isArray(item.answer)) {
    const a = [...item.answer].sort().join(","), b = Array.isArray(v) ? [...v].sort().join(",") : "";
    return a === b;
  }
  return Number(v) === item.answer;
};

// 번호 + 이름으로 입장 키를 만듭니다. 서버에는 이름 대신 이 키(해시)만 저장됩니다.
export async function nameKey(no, name) {
  const n = String(parseInt(no, 10));
  const nm = String(name || "").normalize("NFC").replace(/\s/g, "");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`alh-v1:${n}:${nm}`));
  return "K" + [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// 이름만으로 만든 키 (사전 설문 코드 찾기용). 서버에는 이름 대신 이 키만 저장됩니다.
export async function nameOnlyKey(name) {
  const nm = String(name || "").normalize("NFC").replace(/\s/g, "");
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`alh-name-v1:${nm}`));
  return "N" + [...new Uint8Array(buf)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
