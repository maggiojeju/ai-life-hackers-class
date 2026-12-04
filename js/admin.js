import { configured, auth, db, googleLogin, signOut, onAuthStateChanged, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, collection, writeBatch, deleteField, serverTimestamp,
  sessRef, respCol, respRef, secretCol, secretRef, assignRef, scoreCol, scoreRef, rosterRef, SESSION_ID } from "./fb.js";
import { loadDeck, ACT, TECH, RESPONDS } from "./deck.js";
import { SlideView } from "./slide-view.js";
import { daySwitch } from "./dayswitch.js";
import { drawResults } from "./results.js";
// 인증키 미리 채우기: admin.html#key.x1-prompt=...&key.x2-prompt=... 로 열면 이 브라우저에 기억 (저장소·DB에는 안 남음)
const PRESET_KEYS = (() => {
  let m = {};
  try { m = JSON.parse(localStorage.getItem("alh-preset-keys") || "{}"); } catch (e) {}
  const h = new URLSearchParams(location.hash.slice(1));
  let got = false;
  for (const [k, v] of h) if (k.startsWith("key.") && v.trim()) { m[k.slice(4)] = v.trim(); got = true; }
  if (got) { try { localStorage.setItem("alh-preset-keys", JSON.stringify(m)); } catch (e) {} history.replaceState(null, "", location.pathname + location.search); }
  return m;
})();
import { appOpenBtns, pitchCard } from "./activities.js";
import { el, $, toast, safeUrl, looseMatch, isCorrect, ringAssign, seededShuffle, nameOnlyKey } from "./ui.js";

// 자동 채점 기본 키워드 (쉼표로 여러 개). 관리 화면에서 바꾸면 비밀 문서에 저장됩니다.
const DEFAULT_KEYS = { "p1-lensquiz": { l1: "갈릴리, 갈릴래아, galilee", l2: "가드너, gardner", l3: "속초, sokcho" }, "p1-contest": { q4: "", q5: "", q6: "", q7: "" } };
const keysRef = () => secretRef("_keys", "all");

const S = { deck: null, sess: { current: 0 }, sel: 0, tab: "resp", docs: [], secrets: {}, assign: null, keys: {}, unsub: [], names: loadNames(), nos: [] };
function loadNames() { try { return JSON.parse(localStorage.getItem(`alh-names-${SESSION_ID}`) || localStorage.getItem("alh-names-day1") || "{}"); } catch { return {}; } }
const who = (no) => `${no}번${S.names[no] ? " " + S.names[no] : ""}`;

async function main() {
  if (!configured) { $("#login").hidden = false; $("#login-msg").textContent = "js/config.js에 Firebase 설정값을 넣어 주세요."; $("#login-btn").hidden = true; return; }
  S.deck = await loadDeck();
  $("#login-btn").onclick = () => googleLogin().catch((e) => ($("#login-msg").textContent = "로그인 실패: " + e.code));
  onAuthStateChanged(auth, async (u) => {
    if (!u || u.isAnonymous) { $("#login").hidden = false; $("#adm").hidden = true; return; }
    try {
      const a = await getDoc(doc(db, "admins", u.email));
      if (!a.exists()) throw new Error("not admin");
    } catch {
      $("#login").hidden = false;
      $("#login-msg").textContent = `${u.email} 계정은 강사로 등록되어 있지 않아요. Firestore의 admins 컬렉션에 이 이메일을 문서 ID로 추가해 주세요.`;
      $("#login-btn").textContent = "다른 계정으로 로그인";
      $("#login-btn").onclick = async () => { await signOut(auth); googleLogin(); };
      return;
    }
    $("#login").hidden = true; $("#adm").hidden = false; $("#who").textContent = u.email;
    start();
  });
}

function start() {
  $("#curinfo").after(daySwitch());
  S.sv = new SlideView($("#preview"));
  getDoc(sessRef()).then((s) => { if (!s.exists()) setDoc(sessRef(), { current: 0, closed: {}, reveal: {}, phase: {} }); });
  onSnapshot(sessRef(), (s) => {
    const first = !S.sessLoaded; S.sessLoaded = true;
    S.sess = s.exists() ? s.data() : { current: 0 };
    if (first) S.sel = S.sess.current || 0;
    drawList(); drawCenter();
  });
  onSnapshot(rosterRef(), (s) => { S.nos = s.exists() ? s.data().nos || [] : []; drawRight(); });
  getDoc(keysRef()).then((s) => { S.keys = s.exists() ? s.data().keys || {} : {}; }).catch(() => {});
  document.querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => { S.tab = b.dataset.tab; drawRight(); }));
  $("#logout").onclick = () => signOut(auth);
  document.addEventListener("keydown", (e) => {
    if (/INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") move(1);
    if (e.key === "ArrowLeft" || e.key === "PageUp") move(-1);
  });
  selectSlide(S.sel);
}

const sessSet = (patch) => setDoc(sessRef(), patch, { merge: true }).catch((e) => toast("저장 실패: " + e.code));
function move(d) {
  const i = Math.max(0, Math.min(S.deck.slides.length - 1, (S.sess.current || 0) + d));
  sessSet({ current: i }); selectSlide(i);
}
function selectSlide(i) {
  S.sel = i;
  const id = S.deck.slides[i].id;
  if (id !== S.watchId) {
    S.watchId = id;
    S.unsub.forEach((f) => f()); S.unsub = []; S.docs = []; S.secrets = {}; S.assign = null;
    const def = ACT[id];
    if (RESPONDS(id)) {
      S.unsub.push(onSnapshot(respCol(id), (qs) => {
        S.docs = qs.docs.map((d) => ({ no: d.id, ...d.data() })); drawRight();
        // 채점형 활동은 학생이 답을 내거나 고칠 때마다 자동 채점
        if (["search", "makequiz", "hunt"].includes(def.type) && qs.docChanges().some((c) => !c.doc.metadata.hasPendingWrites)) {
          clearTimeout(S.markT); S.markT = setTimeout(() => applyMarks(id).catch(() => {}), 1200);
        }
      }));
      S.unsub.push(onSnapshot(assignRef(id), (s) => { S.assign = s.exists() ? s.data() : null; drawRight(); }));
      const secAct = def.type === "hunt" ? "p2-mission" : id;
      if (["makequiz", "post", "hunt"].includes(def.type)) S.unsub.push(onSnapshot(secretCol(secAct), (qs) => { S.secrets = {}; qs.forEach((d) => (S.secrets[d.id] = d.data())); drawRight(); }));
      if (def.type === "hunt") S.unsub.push(onSnapshot(respCol("p2-mission"), (qs) => { S.posts = {}; qs.forEach((d) => (S.posts[d.id] = d.data().data)); drawRight(); }));
    }
  }
  drawList(); drawCenter(); drawRight();
}

// ---------- 왼쪽: 슬라이드 목록 ----------
function drawList() {
  const ul = $("#slist"); ul.innerHTML = "";
  const secs = S.deck.meta.sections || {};
  const startMap = {}; Object.values(secs).forEach((s) => (startMap[s.start] = s.description.split(":")[0]));
  S.deck.slides.forEach((s, i) => {
    if (startMap[s.id]) ul.appendChild(el("li", { class: "sec" }, startMap[s.id]));
    const def = ACT[s.id];
    const closed = (S.sess.closed || {})[s.id];
    ul.appendChild(el("li", { class: (i === (S.sess.current || 0) ? "cur " : "") + (i === S.sel ? "sel" : ""), onclick: () => selectSlide(i) },
      el("span", { class: "n" }, String(i + 1)), el("span", {}, s.title.slice(0, 22)),
      def && RESPONDS(s.id) ? el("span", { class: "a" }, closed ? "마감" : def.type) : null));
  });
  const cur = ul.querySelector(".sel"); if (cur && !S.listScrolled) { cur.scrollIntoView({ block: "center" }); S.listScrolled = true; }
}

// ---------- 가운데: 미리보기 + 진행 ----------
function drawCenter() {
  const slide = S.deck.slides[S.sel], id = slide.id, def = ACT[id];
  S.sv.show(S.deck.css, slide);
  const cur = S.sess.current || 0;
  $("#curinfo").textContent = `학생 화면: ${cur + 1}. ${S.deck.slides[cur].title}`;
  const c = $("#ctrl"); c.innerHTML = "";
  c.append(
    el("button", { class: "btn", onclick: () => move(-1) }, "◀ 이전"),
    el("button", { class: "btn primary", disabled: S.sel === cur, onclick: () => sessSet({ current: S.sel }) }, S.sel === cur ? "학생들이 보는 중" : "이 슬라이드로 넘기기"),
    el("button", { class: "btn primary", onclick: () => move(1) }, "다음 ▶")
  );
  const a = $("#actctrl"); a.innerHTML = "";
  if (def && RESPONDS(id)) {
    const closed = !!(S.sess.closed || {})[id], rev = !!(S.sess.reveal || {})[id], ph = (S.sess.phase || {})[id] || "make";
    a.append(...[el("b", {}, `활동: ${def.title}`),
      el("button", { class: "btn " + (closed ? "" : "on"), onclick: () => sessSet({ closed: { [id]: closed ? deleteField() : true } }) }, closed ? "다시 열기" : "제출 마감하기"),
      ["quiz", "vote", "search", "hunt", "makequiz", "fakevote"].includes(def.type) ? el("button", { class: "btn " + (rev ? "on" : ""), onclick: () => toggleReveal(id, !rev) }, rev ? "정답 숨기기" : "정답·결과 공개") : null].filter(Boolean));
    if (def.type === "makequiz") a.append(...[["make", "1. 문제 내기"], ["solve", "2. 친구 문제 풀기"], ["done", "3. 끝"]].map(([k, t]) => el("button", { class: "btn " + (ph === k ? "on" : ""), onclick: () => sessSet({ phase: { [id]: k } }) }, t)));
    if (def.type === "makequiz" || def.type === "hunt") a.append(el("button", { class: "btn", onclick: () => doAssign(id) }, S.assign && S.assign.map ? "다시 배정" : "무작위 배정"));
  }
  if (def && def.type === "keyprompt") {
    const cur = String((S.sess.keys || {})[id] || "");
    const inp = el("input", { type: "text", placeholder: def.keyLabel || "공개할 인증키", value: cur || PRESET_KEYS[id] || "", style: "width:320px;font-family:monospace" });
    a.append(el("b", {}, `인증키 공개: ${def.title}`), inp,
      el("button", { class: "btn " + (cur ? "on" : "primary"), onclick: () => { const v = inp.value.trim(); if (!v) return toast("키를 붙여 넣어 주세요"); sessSet({ keys: { [id]: v } }); } }, cur ? "다시 공개(바꾸기)" : "학생에게 공개"),
      cur ? el("button", { class: "btn", onclick: () => sessSet({ keys: { [id]: deleteField() } }) }, "숨기기") : null);
  }
  if (def && def.type === "awards") {
    const st = Number((S.sess.phase || {})[id]) || 0;
    const kno = (S.sess.kahoot || {})[id] || "";
    const kin = el("input", { type: "number", min: "1", placeholder: "카훗 1등 번호", value: kno, style: "width:130px" });
    const stBtn = (n, t) => el("button", { class: "btn " + (st === n ? "on" : st < n ? "primary" : ""), onclick: () => sessSet({ phase: { [id]: n } }) }, t);
    const kSave = el("button", { class: "btn", onclick: () => { const v = String(kin.value || "").trim(); sessSet({ kahoot: { [id]: /^\d+$/.test(v) ? v : deleteField() } }); } }, "번호 저장");
    a.append(...(def.fakeOnly ? [el("b", {}, `활동: ${def.title}`)] : def.kahootOnly ? [el("b", {}, `활동: ${def.title}`), kin, kSave, stBtn(2, "🎯 카훗 1등 공개")] : def.noKahoot ? [el("b", {}, `활동: ${def.title}`), stBtn(1, "① 오늘 3명 공개"), stBtn(3, "② 3일 합산 2명 공개")] : [el("b", {}, `활동: ${def.title}`),
      stBtn(1, "① 오늘 3명 공개"), kin, kSave, stBtn(2, "② 카훗 1명 공개"), stBtn(3, "③ 3일 합산 2명 공개")]),
      def.fakeOnly ? null : el("button", { class: "btn", onclick: () => sessSet({ phase: { [id]: deleteField() } }) }, "모두 숨기기"),
      def.fakeFrom ? el("button", { class: "btn " + ((S.sess.reveal || {})[id] ? "on" : "primary"), onclick: () => sessSet({ reveal: { [id]: (S.sess.reveal || {})[id] ? deleteField() : true } }) }, (S.sess.reveal || {})[id] ? "가짜뉴스 상 숨기기" : "🚨 가짜뉴스 대회 상 공개") : null);
  }
  const bv = $("#bvctrl"); bv.innerHTML = "";
  const curMode = S.sess.boardView?.mode || "auto";
  bv.append(el("b", {}, "대시보드:"), ...[["auto", "자동"], ["slide", "슬라이드만"], ["res", "결과 같이"], ["part", "제출 현황"], ["scores", "점수판"]].map(([k, t]) =>
    el("button", { class: "btn " + (curMode === k ? "on" : ""), onclick: () => sessSet({ boardView: { mode: k, t: Date.now() } }) }, t)));
  $("#notes").textContent = slide.notes || "(발표자 노트 없음)";
}

async function toggleReveal(id, on) {
  const def = ACT[id];
  if (def.type === "hunt") {
    if (on) {
      const qs = await getDocs(secretCol("p2-mission"));
      const answers = {}; qs.forEach((d) => (answers[d.id] = { tech: d.data().tech || [], phrase: d.data().phrase || "" }));
      await setDoc(assignRef(id), { answers }, { merge: true });
    } else await setDoc(assignRef(id), { answers: deleteField() }, { merge: true });
  }
  if (on && (def.type === "search" || def.type === "makequiz" || def.type === "hunt")) await applyMarks(id);
  sessSet({ reveal: { [id]: on ? true : deleteField() } });
}

async function doAssign(id) {
  const def = ACT[id];
  const src = def.type === "hunt" ? "p2-mission" : id;
  const k = def.type === "hunt" ? def.huntCount : def.solveCount;
  const qs = await getDocs(respCol(src));
  const authors = qs.docs.filter((d) => d.data().data).map((d) => d.id);
  if (authors.length < 2) return toast("제출된 항목이 2개 이상이어야 배정할 수 있어요");
  const map = ringAssign(authors, k, `${id}-${Date.now()}`);
  const load = {}; Object.values(map).flat().forEach((n) => (load[n] = (load[n] || 0) + 1));
  for (const n of S.nos.map(String)) {
    if (map[n]) continue;
    const pick = seededShuffle(authors, n + id).sort((a, b) => (load[a] || 0) - (load[b] || 0)).slice(0, k);
    pick.forEach((p) => (load[p] = (load[p] || 0) + 1));
    map[n] = pick;
  }
  await setDoc(assignRef(id), { map, at: serverTimestamp() }, { merge: true });
  toast(`${Object.keys(map).length}명에게 배정했어요`);
}

// ---------- 자동 채점 ----------
function keyList(act, item) {
  const v = (S.keys[act] && S.keys[act][item] != null) ? S.keys[act][item] : (DEFAULT_KEYS[act] || {})[item] || "";
  return v.split(",").map((x) => x.trim()).filter(Boolean);
}
function autoMark(id, d, k, secrets) {
  const def = ACT[id];
  if (def.type === "search") {
    const a = d.data?.[k]?.a; if (!a) return undefined;
    const keys = keyList(id, k); if (!keys.length) return undefined;
    return keys.some((key) => looseMatch(a, key) || String(a).toLowerCase().includes(key.toLowerCase()));
  }
  if (def.type === "makequiz") {
    const a = d.solve?.[k], s = secrets[k]; if (!a || !s) return undefined;
    return looseMatch(a, s.answer);
  }
  if (def.type === "hunt") {
    const g = d.data?.[k], s = secrets[k]; if (!g || !s) return undefined;
    return { tech: (g.tech || []).some((x) => (s.tech || []).includes(x)), phrase: !!(g.phrase && s.phrase && looseMatch(g.phrase, s.phrase)) };
  }
}
function markKeys(id, d) {
  const def = ACT[id];
  if (def.type === "search") return def.items.map((i) => i.id);
  if (def.type === "makequiz") return Object.keys(d.solve || {});
  if (def.type === "hunt") return Object.keys(d.data || {});
  return [];
}
async function loadSecrets(id) {
  const def = ACT[id]; if (def.type === "search") return {};
  const qs = await getDocs(secretCol(def.type === "hunt" ? "p2-mission" : id));
  const o = {}; qs.forEach((d) => (o[d.id] = d.data())); return o;
}
// 채점 대상이 되는 학생 답 (직접 채점 뒤 답이 바뀌면 다시 자동 채점하기 위해 기억)
function answerOf(id, d, k) {
  const t = ACT[id].type;
  if (t === "search") return String(d.data?.[k]?.a ?? "");
  if (t === "makequiz") return String(d.solve?.[k] ?? "");
  if (t === "hunt") return JSON.stringify(d.data?.[k] ?? null);
  return "";
}
// 수동으로 바꾼 칸(manual)은 그대로 두고 나머지를 자동 채점해 resp 문서에 씁니다.
async function applyMarks(id) {
  const secrets = await loadSecrets(id);
  const qs = await getDocs(respCol(id));
  const b = writeBatch(db); let n = 0;
  qs.forEach((snap) => {
    const d = snap.data(), marks = { ...(d.marks || {}) }, manual = d.manual || {};
    let changed = false;
    for (const k of markKeys(id, d)) {
      if (typeof manual[k] === "string" && manual[k] === answerOf(id, d, k)) continue;
      const m = autoMark(id, d, k, secrets);
      if (m === undefined) continue;
      if (JSON.stringify(marks[k]) !== JSON.stringify(m)) { marks[k] = m; changed = true; }
    }
    if (changed) { b.set(snap.ref, { marks }, { merge: true }); n++; }
    else if (Object.values(manual).some((v) => v === true)) { /* 예전 방식 표시는 다음 직접 채점 때 정리 */ }
  });
  if (n) await b.commit();
  return n;
}
async function setMark(id, no, k, val) {
  const d = S.docs.find((x) => x.no === String(no)) || {};
  await setDoc(respRef(id, no), { marks: { [k]: val }, manual: { [k]: answerOf(id, d, k) } }, { merge: true });
}

// ---------- 오른쪽 ----------
function drawRight() {
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === S.tab));
  const host = $("#right"); host.innerHTML = "";
  if (S.tab === "resp") return drawResp(host);
  if (S.tab === "live") { const id = S.deck.slides[S.sel].id; const box = el("div", { class: "res", style: "padding:0" }); host.appendChild(box); return drawResults(box, id, S.docs, { total: S.nos.length, revealed: true, peek: true, phase: (S.sess.phase || {})[id], kahoot: (S.sess.kahoot || {})[id], assign: S.assign }); }
  if (S.tab === "score") return drawScoreTab(host);
  if (S.tab === "codes") return drawCodes(host);
  if (S.tab === "tools") return drawTools(host);
}

function markBtn(id, d, k, sub) {
  const m = d.marks?.[k]; const val = sub ? m?.[sub] : m;
  const manual = typeof d.manual?.[k] === "string" && d.manual[k] === answerOf(id, d, k);
  const b = el("button", { class: "mk " + (val === true ? "y" : val === false ? "n" : "") + (manual ? "" : " auto"), title: manual ? "직접 채점함" : "자동 채점 (클릭해서 바꾸기)" }, val === true ? "O" : val === false ? "X" : "?");
  b.onclick = () => {
    const nv = !(val === true);
    if (sub) setMark(id, d.no, k, { ...(m || { tech: false, phrase: false }), [sub]: nv });
    else setMark(id, d.no, k, nv);
  };
  return b;
}
function link(u, t) { const s = safeUrl(u); return s ? el("a", { href: s, target: "_blank", rel: "noopener" }, t || "링크") : null; }

function drawResp(host) {
  const id = S.deck.slides[S.sel].id, def = ACT[id];
  if (!def || !RESPONDS(id)) { host.appendChild(el("p", { class: "muted" }, "이 슬라이드에는 응답 활동이 없어요.")); return; }
  const docs = [...S.docs].sort((a, b) => a.no - b.no);
  const got = new Set(docs.map((d) => d.no));
  const missing = S.nos.filter((n) => !got.has(String(n)));
  host.appendChild(el("p", { class: "stat" }, `제출 ${docs.length}명` + (S.nos.length ? ` / ${S.nos.length}명 · 미제출: ${missing.join(", ") || "없음"}` : "")));
  if (def.type === "search" || def.type === "makequiz" || def.type === "hunt") {
    host.appendChild(el("div", { class: "ctrl" }, el("button", { class: "btn", onclick: async () => toast(`${await applyMarks(id)}명 자동 채점`) }, "자동 채점 실행"), el("span", { class: "stat" }, "흐린 O/X는 자동, 클릭하면 직접 채점")));
  }
  if (def.type === "search") {
    const kbox = el("div", { class: "item" }, el("p", { class: "q" }, "자동 채점 키워드 (쉼표로 구분, 학생에게 안 보임)"));
    def.items.forEach((it) => {
      const inp = el("input", { type: "text", value: keyList(id, it.id).join(", "), placeholder: it.id + " 정답 키워드" });
      inp.onchange = async () => { S.keys[id] = { ...(S.keys[id] || {}), [it.id]: inp.value }; await setDoc(keysRef(), { no: "all", keys: S.keys }, { merge: true }); toast("저장"); };
      kbox.append(el("label", { class: "stat" }, it.q), inp);
    });
    host.appendChild(kbox);
    const t = el("table", { class: "rtable" }, el("tr", {}, el("th", {}, "번호"), ...def.items.map((it) => el("th", {}, it.id))));
    docs.forEach((d) => t.appendChild(el("tr", {}, el("td", {}, who(d.no)), ...def.items.map((it) => {
      const x = d.data?.[it.id]; if (!x) return el("td", {}, "-");
      const tm = x.at?.toDate ? x.at.toDate().toLocaleTimeString("ko-KR") : "";
      return el("td", {}, markBtn(id, d, it.id), " ", x.a, " ", link(x.link, "출처"), el("div", { class: "stat" }, tm));
    }))));
    host.appendChild(t); return;
  }
  const t = el("table", { class: "rtable" });
  docs.forEach((d) => {
    let cell;
    const v = d.data || {};
    if (def.type === "survey" || def.type === "quiz") cell = def.items.map((it) => {
      const x = v[it.id]; if (x == null) return null;
      const txt = Array.isArray(x) ? x.map((i) => it.opts[i]).join(", ") : it.opts ? (it.kind === "scale" ? x : it.opts[x]) : x;
      const ok = def.type === "quiz" ? isCorrect(it, x) : null;
      return el("div", {}, el("span", { class: "stat" }, it.id + ": "), String(txt), ok === true ? " ✓" : ok === false ? " ✗" : "");
    });
    else if (def.type === "extsurvey") cell = "설문 완료";
    else if (def.type === "vote") cell = (Array.isArray(v.v) ? v.v : [v.v]).map((i) => def.opts[i]).join(", ");
    else if (def.type === "makequiz") {
      const sec = S.secrets[d.no] || {};
      cell = [v.q ? el("div", {}, el("b", {}, `[${v.type}] `), v.q) : null, v.img ? el("img", { src: v.img }) : null,
        sec.answer ? el("div", { class: "stat" }, "🔒 정답: " + sec.answer + " ", link(sec.link, "출처")) : null,
        ...Object.entries(d.solve || {}).map(([tno, ans]) => el("div", {}, markBtn(id, d, tno), ` ${tno}번 문제 → ${ans}`))];
    } else if (def.type === "post") {
      const sec = S.secrets[d.no] || {};
      cell = [v.img ? el("img", { src: v.img }) : null, el("div", {}, el("b", {}, v.title || ""), " ", v.body || ""), el("div", { class: "stat" }, v.tags || ""),
        el("div", { class: "stat" }, "🔒 " + (sec.tech || []).map((i) => TECH[i]).join(", ") + (sec.phrase ? ` · "${sec.phrase}"` : ""))];
    } else if (def.type === "hunt") {
      cell = Object.entries(v).map(([tno, g]) => el("div", {}, `${tno}번 글 → ${(g.tech || []).map((i) => TECH[i].slice(0, 1)).join("")} ${g.phrase ? `"${g.phrase}"` : ""} `, "기법", markBtn(id, d, tno, "tech"), " 문구", markBtn(id, d, tno, "phrase")));
    } else if (def.type === "link") cell = el("div", {}, v.url ? link(v.url, v.url) : null, ...(v.code ? appOpenBtns({ no: d.no, data: v }) : []));
    else if (def.type === "pitch") cell = el("div", { style: "max-width:520px" }, pitchCard(d.no, v));
    else if (def.type === "image") cell = el("div", {}, v.img ? el("img", { src: v.img, style: "max-height:240px" }) : null, v.txt ? el("p", {}, v.txt) : null);
    else if (def.type === "form") cell = def.fields.map((f) => el("div", {}, el("span", { class: "stat" }, f.q.split(/[:?(]/)[0].trim() + ": "), String(f.kind === "radio" ? f.opts[v[f.id]] ?? "" : v[f.id] ?? "")));
    else if (def.type === "code") cell = v.code ? el("div", {}, el("iframe", { sandbox: "allow-scripts allow-forms allow-modals", srcdoc: v.code, style: "width:360px;height:240px;border:1px solid #ddd;border-radius:8px;background:#fff" }), v.txt ? el("p", {}, v.txt) : null) : null;
    else if (def.type === "review") cell = Object.entries(v.r || {}).map(([n, x]) => el("div", {}, el("b", {}, `→ ${n}번 `), (x.e || []).join(""), x.good ? ` 👍 ${x.good}` : "", x.fix ? ` 🔧 ${x.fix}` : ""));
    else if (def.type === "words") cell = (v.words || []).join(", ");
    else if (def.type === "answer") cell = "응답한 설문: " + (v.done || []).join(", ");
    else if (def.type === "game") cell = `${v.totalSec}초 · 함정 ${v.traps}번 · ${v.plays || 1}회 플레이`;
    t.appendChild(el("tr", {}, el("td", { style: "white-space:nowrap" }, who(d.no)), el("td", {}, cell)));
  });
  if (def.type === "hunt" && S.assign?.map) host.appendChild(el("p", { class: "stat" }, `배정됨: ${Object.keys(S.assign.map).length}명`));
  if (def.type === "makequiz" && S.assign?.map) host.appendChild(el("p", { class: "stat" }, `배정됨: ${Object.keys(S.assign.map).length}명`));
  host.appendChild(t);
}

// ---------- 점수 ----------
async function computeScores() {
  const get = async (id) => (await getDocs(respCol(id))).docs.map((d) => ({ no: d.id, ...d.data() }));
  if (SESSION_ID !== "day1") return computeScores2(get);
  const sc = {}; const add = (no, k, v) => { sc[no] = sc[no] || { search: 0, quiz: 0, fact: 0, trick: 0, lunch: null }; sc[no][k] += v; };
  S.nos.forEach((n) => add(String(n), "quiz", 0));
  for (const id of ["p1-lensquiz", "p1-contest", "p1-make", "p3-game"]) await applyMarks(id).catch(() => {});
  // 검색: 렌즈 · 대회
  for (const id of ["p1-lensquiz", "p1-contest"]) {
    const docs = await get(id);
    docs.forEach((d) => Object.entries(d.marks || {}).forEach(([k, m]) => m === true && add(d.no, "search", 2)));
    if (ACT[id].speed) ACT[id].items.forEach((it) => {
      docs.filter((d) => d.marks?.[it.id] === true && d.data?.[it.id]?.at).sort((a, b) => a.data[it.id].at.toMillis() - b.data[it.id].at.toMillis()).slice(0, 3).forEach((d) => add(d.no, "search", 1));
    });
  }
  // 친구 문제
  const mk = await get("p1-make"); const solvedBy = {};
  mk.forEach((d) => Object.entries(d.marks || {}).forEach(([t, m]) => { solvedBy[t] = solvedBy[t] || [0, 0]; solvedBy[t][1]++; if (m === true) { solvedBy[t][0]++; add(d.no, "search", 2); } }));
  Object.entries(solvedBy).forEach(([t, [ok, tries]]) => { if (tries && ok > 0 && ok * 2 >= tries) add(t, "search", 2); });
  // 퀴즈
  for (const [id, def] of Object.entries(ACT)) {
    if (def.type !== "quiz") continue;
    (await get(id)).forEach((d) => def.items.forEach((it) => { if (!it.poll && isCorrect(it, d.data?.[it.id])) add(d.no, "quiz", 1); }));
  }
  // 헌트
  const hunt = await get("p3-game"); const hits = {};
  hunt.forEach((d) => Object.entries(d.marks || {}).forEach(([t, m]) => { hits[t] = hits[t] || [0, 0]; hits[t][1]++; if (m.tech) { hits[t][0]++; add(d.no, "fact", 2); } if (m.phrase) add(d.no, "fact", 1); }));
  Object.entries(hits).forEach(([t, [ok, tries]]) => { if (tries && !ok) add(t, "trick", 2); });
  // 게임
  (await get("p4-game")).forEach((d) => { if (d.data?.totalSec != null) { add(d.no, "quiz", 0); sc[d.no].lunch = d.data.totalSec; } });
  const old = {}; (await getDocs(scoreCol())).forEach((d) => (old[d.id] = d.data()));
  const b = writeBatch(db);
  Object.entries(sc).forEach(([no, s]) => {
    const adj = old[no]?.adj || 0;
    b.set(scoreRef(no), { ...s, adj, total: s.search + s.quiz + s.fact + s.trick + adj, at: serverTimestamp() });
  });
  await b.commit();
  toast(`${Object.keys(sc).length}명 점수 계산 완료`);
  drawRight();
}
// 2일차부터: 퀴즈 정답 1점, 활동 제출 1건당 1점
async function computeScores2(get) {
  const sc = {}; const add = (no, k, v) => { sc[no] = sc[no] || { quiz: 0, make: 0 }; sc[no][k] += v; };
  S.nos.forEach((n) => add(String(n), "quiz", 0));
  for (const [id, def] of Object.entries(ACT)) {
    if (!RESPONDS(id)) continue;
    (await get(id)).forEach((d) => {
      if (def.type === "quiz") def.items.forEach((it) => { if (!it.poll && isCorrect(it, d.data?.[it.id])) add(d.no, "quiz", 1); });
      else if (def.type === "answer") add(d.no, "make", Math.min(5, (d.data?.done || []).length));
      else if (d.data) add(d.no, "make", 1);
    });
  }
  const old = {}; (await getDocs(scoreCol())).forEach((d) => (old[d.id] = d.data()));
  const b = writeBatch(db);
  Object.entries(sc).forEach(([no, s]) => { const adj = old[no]?.adj || 0; b.set(scoreRef(no), { ...s, adj, total: s.quiz + s.make + adj, at: serverTimestamp() }); });
  await b.commit();
  toast(`${Object.keys(sc).length}명 점수 계산 완료`);
  drawRight();
}
async function drawScoreTab(host) {
  host.append(el("div", { class: "ctrl" }, el("button", { class: "btn primary", onclick: () => computeScores().catch((e) => toast("실패: " + e.code)) }, "점수 다시 계산"), el("span", { class: "stat" }, "채점 결과를 모아 점수판에 반영")));
  const qs = await getDocs(scoreCol());
  const rows = qs.docs.map((d) => ({ no: d.id, ...d.data() })).sort((a, b) => b.total - a.total);
  const cols = SESSION_ID === "day1" ? [["search", "검색"], ["quiz", "퀴즈"], ["fact", "팩트"], ["trick", "속임수"], ["lunch", "급식(초)"]] : [["quiz", "퀴즈"], ["make", "제출"]];
  const sum = (r, a) => cols.filter(([k]) => k !== "lunch").reduce((x, [k]) => x + (r[k] || 0), 0) + a;
  const t = el("table", { class: "rtable" }, el("tr", {}, ...["번호", ...cols.map((c) => c[1]), "보정", "합계"].map((h) => el("th", {}, h))));
  rows.forEach((r) => {
    const adj = el("input", { type: "text", value: String(r.adj || 0), style: "width:50px;padding:2px 4px" });
    adj.onchange = async () => { const a = parseInt(adj.value, 10) || 0; await updateDoc(scoreRef(r.no), { adj: a, total: sum(r, a) }); drawRight(); };
    t.appendChild(el("tr", {}, el("td", {}, who(r.no)), ...cols.map(([k]) => el("td", {}, r[k] ?? "-")), el("td", {}, adj), el("td", {}, el("b", {}, r.total))));
  });
  host.appendChild(t);
}

// ---------- 학생 명단 (사전 설문 코드) ----------
function drawCodes(host) {
  const ta = el("textarea", { class: "mono", rows: 12, placeholder: "엑셀에서 번호·이름·학생코드 세 열을 복사해 붙여 넣기\n1\t홍길동\tAB12CD" });
  host.append(el("p", { class: "stat" }, `등록된 학생 수: ${S.nos.length}명`),
    el("p", { class: "stat" }, "학생이 사전 설문 화면에서 이름을 넣으면 학생 코드를 찾아 복사할 수 있어요. 서버에는 이름 대신 이름으로 만든 암호화 키와 코드만 저장됩니다. 웹앱 입장은 학생이 스스로 적은 번호와 이름으로 하고, 명단과 맞춰 보지 않아요. 다시 등록하면 이전 명단은 지워집니다."), ta,
    el("div", { class: "ctrl" }, el("button", { class: "btn primary", onclick: () => saveCodes(ta.value).catch((e) => toast("실패: " + e.code)) }, "명단 등록")));
}
async function saveCodes(text) {
  const rows = text.split(/\r?\n/).map((l) => l.split(/\t|,/).map((x) => x.trim())).filter((r) => r.length >= 3 && /^\d+$/.test(r[0]) && r[1] && r[2]);
  if (!rows.length) return toast("'번호, 이름, 학생코드'로 된 줄이 없어요");
  const map = {};
  for (const r of rows) { const k = await nameOnlyKey(r[1]); (map[k] = map[k] || []).push(r[2]); }
  const old = await getDocs(collection(db, "survcodes"));
  const refs = [];
  old.forEach((d) => { if (!map[d.id]) refs.push(["del", d.ref]); });
  Object.entries(map).forEach(([k, codes]) => refs.push(["set", doc(db, "survcodes", k), { codes }]));
  const nos = rows.map((_, i) => i + 1);
  for (let i = 0; i < refs.length; i += 400) {
    const b = writeBatch(db);
    refs.slice(i, i + 400).forEach(([op, ref, v]) => (op === "del" ? b.delete(ref) : b.set(ref, v)));
    if (i === 0) b.set(rosterRef(), { nos });
    await b.commit();
  }
  const dup = Object.values(map).filter((c) => c.length > 1).length;
  toast(`${rows.length}명 등록 완료` + (dup ? ` (같은 이름 ${dup}건)` : ""));
}

// ---------- 도구 ----------
function drawTools(host) {
  host.append(
    el("h3", {}, "내보내기"),
    el("button", { class: "btn", onclick: exportCsv }, "전체 응답 CSV 받기"),
    el("h3", {}, "초기화"),
    el("p", { class: "stat" }, "수업 전 연습 데이터를 지울 때 씁니다. 되돌릴 수 없어요."),
    el("div", { class: "ctrl" },
      el("button", { class: "btn", onclick: () => confirm("진행 상태(현재 슬라이드, 마감, 공개)를 처음으로 돌릴까요?") && setDoc(sessRef(), { current: 0, closed: {}, reveal: {}, phase: {} }) }, "진행 상태 초기화"),
      el("button", { class: "btn warn-btn", onclick: wipe }, "모든 응답·점수 삭제"))
  );
}
const actIds = () => Object.keys(ACT).filter(RESPONDS);
async function exportCsv() {
  const lines = [["활동", "번호", "이름(이 브라우저)", "응답", "채점"]];
  for (const id of actIds()) {
    (await getDocs(respCol(id))).forEach((d) => { const x = d.data(); lines.push([id, d.id, S.names[d.id] || "", JSON.stringify({ data: x.data, solve: x.solve }), JSON.stringify(x.marks || {})]); });
  }
  (await getDocs(scoreCol())).forEach((d) => lines.push(["점수", d.id, S.names[d.id] || "", JSON.stringify(d.data()), ""]));
  const csv = "﻿" + lines.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: `ai-life-hackers-${SESSION_ID}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
}
async function wipe() {
  if (!confirm("이 일차의 모든 응답, 비밀 칸, 배정, 점수를 삭제할까요? 되돌릴 수 없어요.")) return;
  const refs = [];
  for (const id of actIds()) {
    (await getDocs(respCol(id))).forEach((d) => refs.push(d.ref));
    (await getDocs(secretCol(id))).forEach((d) => refs.push(d.ref));
    refs.push(assignRef(id));
  }
  (await getDocs(scoreCol())).forEach((d) => refs.push(d.ref));
  for (let i = 0; i < refs.length; i += 400) { const b = writeBatch(db); refs.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
  toast(`${refs.length}개 문서 삭제`);
}

main().catch((e) => { console.error(e); toast("불러오지 못했어요"); });
