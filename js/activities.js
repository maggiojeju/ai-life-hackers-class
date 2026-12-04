// 학생 화면의 활동 패널. 슬라이드마다 ACT 정의에 맞는 입력 화면을 그립니다.
import { el, toast, safeUrl, resizeImage, copyText, isCorrect, hash, nameOnlyKey } from "./ui.js";
import { ACT, ALL_ACTS, NO_RESP, TECH, DATACARDS } from "./deck.js";
import { SESSION_ID } from "./config.js";
import { db, doc, getDoc, getDocs, setDoc, onSnapshot, serverTimestamp, respRef, respCol, respColAt, secretRef, assignRef } from "./fb.js";

const R = {};

export function renderActivity(host, ctx) {
  host.innerHTML = "";
  const def = ACT[ctx.id];
  if (!def) { host.appendChild(el("p", { class: "muted center" }, "이 화면은 선생님 설명을 듣는 시간이에요.")); return () => {}; }
  const box = el("div", { class: "act" }, el("div", { class: "act-head" }, el("h3", {}, def.title), statusChip(ctx, def)));
  host.appendChild(box);
  const body = el("div", { class: "act-body" });
  box.appendChild(body);
  const fn = R[def.type];
  const r = fn ? fn(body, ctx, def) : null;
  return typeof r === "function" ? r : () => {};
}

function statusChip(ctx, def) {
  if (["links", "copy", "datacards"].includes(def.type)) return null;
  if (!ctx.open()) return el("span", { class: "chip closed" }, "마감");
  return el("span", { class: "chip live" }, "제출 가능");
}

// ---------- 공통 ----------
async function loadMine(ctx) {
  try { const s = await getDoc(respRef(ctx.id, ctx.no)); return s.exists() ? s.data() : null; } catch { return null; }
}
async function save(ctx, data, extra = {}) {
  await setDoc(respRef(ctx.id, ctx.no), { no: String(ctx.no), data, at: serverTimestamp(), ...extra }, { merge: true });
}
function footer(ctx, label, onClick, saved) {
  const st = el("span", { class: "muted" }, saved ? "제출했어요 ✓ 고쳐서 다시 낼 수 있어요" : "");
  const btn = el("button", { class: "btn primary", disabled: !ctx.open() }, saved ? "다시 제출" : label);
  btn.onclick = async () => {
    btn.disabled = true;
    try { const ok = await onClick(); if (ok !== false) { st.textContent = "제출했어요 ✓ 고쳐서 다시 낼 수 있어요"; btn.textContent = "다시 제출"; toast("제출 완료!"); } }
    catch (e) { console.error(e); toast(errMsg(e)); }
    finally { btn.disabled = !ctx.open(); }
  };
  return el("div", { class: "foot" }, btn, st);
}
export function errMsg(e) {
  const c = String(e && (e.code || e.message) || e);
  if (c.includes("permission")) return "지금은 제출할 수 없어요 (마감되었거나 입장 정보가 없어요)";
  if (c.includes("unavailable") || c.includes("network")) return "인터넷 연결을 확인해 주세요";
  return "저장하지 못했어요. 다시 눌러 주세요";
}

function choiceGroup(item, value, disabled, onChange) {
  const multi = item.kind === "check" || item.multi;
  let cur = multi ? new Set(Array.isArray(value) ? value : []) : value;
  const wrap = el("div", { class: "choices" + (item.opts.length > 4 ? " many" : "") });
  const btns = item.opts.map((o, i) => {
    const b = el("button", { class: "choice", type: "button", disabled }, o);
    b.onclick = () => {
      if (multi) {
        if (cur.has(i)) cur.delete(i);
        else { if (item.multi && cur.size >= item.multi) return toast(`${item.multi}개까지 고를 수 있어요`); cur.add(i); }
      } else cur = i;
      paint(); onChange && onChange(get());
    };
    return b;
  });
  const get = () => (multi ? [...cur].sort((a, b) => a - b) : cur);
  const paint = () => btns.forEach((b, i) => b.classList.toggle("on", multi ? cur.has(i) : cur === i));
  btns.forEach((b) => wrap.appendChild(b));
  paint();
  return { node: wrap, get, btns };
}

function itemField(item, value, disabled) {
  const q = el("p", { class: "q" }, item.q);
  if (item.img) q.prepend(el("img", { class: "qimg", src: item.img, alt: item.q }));
  if (item.kind === "radio" || item.kind === "check") {
    const g = choiceGroup(item, value, disabled);
    return { node: el("div", { class: "item" }, q, g.node), get: g.get, btns: g.btns };
  }
  if (item.kind === "scale") {
    const opts = []; for (let i = item.min; i <= item.max; i++) opts.push(String(i));
    const g = choiceGroup({ ...item, kind: "radio", opts }, value == null ? null : value - item.min, disabled);
    const n = el("div", { class: "item" }, q, el("div", { class: "scale" }, el("span", { class: "muted" }, item.lo), g.node, el("span", { class: "muted" }, item.hi)));
    return { node: n, get: () => (g.get() == null ? null : g.get() + item.min) };
  }
  const inp = item.kind === "long"
    ? el("textarea", { rows: 3, maxlength: 500, disabled, placeholder: item.ph || "" })
    : el("input", { type: "text", maxlength: 120, disabled, placeholder: item.ph || "" });
  inp.value = value || "";
  return { node: el("div", { class: "item" }, q, inp), get: () => inp.value.trim() };
}

// ---------- 설문 · 퀴즈 ----------
R.survey = R.quiz = (body, ctx, def) => {
  const wait = el("p", { class: "muted" }, "불러오는 중…");
  body.appendChild(wait);
  loadMine(ctx).then((mine) => {
    wait.remove();
    const vals = (mine && mine.data) || {};
    const rev = def.type === "quiz" && ctx.revealed();
    const fields = def.items.map((it) => {
      const f = itemField(it, vals[it.id], !ctx.open() || rev);
      if (rev && it.answer != null && f.btns) {
        const ans = Array.isArray(it.answer) ? it.answer : [it.answer];
        f.btns.forEach((b, i) => { if (ans.includes(i)) b.classList.add("right"); });
        const ok = isCorrect(it, vals[it.id]);
        f.node.appendChild(el("p", { class: ok ? "good" : "bad" }, ok ? "정답! ✓" : vals[it.id] == null ? "답하지 않았어요" : "아쉬워요. 초록색이 정답이에요"));
      }
      body.appendChild(f.node);
      return [it, f];
    });
    if (rev) return;
    body.appendChild(footer(ctx, "제출", async () => {
      const data = {};
      for (const [it, f] of fields) { const v = f.get(); if (v != null && v !== "" && !(Array.isArray(v) && !v.length)) data[it.id] = v; }
      if (def.type === "survey" && Object.keys(data).length < def.items.length) { toast("모든 문항에 답해 주세요"); return false; }
      if (!Object.keys(data).length) { toast("답을 골라 주세요"); return false; }
      await save(ctx, data);
    }, !!mine));
  });
};

// ---------- 외부 사전 설문 (학생 코드 찾기 + 링크) ----------
R.extsurvey = (body, ctx, def) => {
  let saved = "";
  try { saved = localStorage.getItem("alh-name") || ""; } catch {}
  const name = el("input", { type: "text", maxlength: 20, placeholder: "내 이름" }); name.value = saved;
  const out = el("div", { class: "codebox" });
  const find = el("button", { class: "btn primary" }, "내 학생 코드 찾기");
  const show = async () => {
    out.innerHTML = "";
    if (!name.value.trim()) return toast("이름을 적어 주세요");
    find.disabled = true;
    try {
      // 명단 이름은 가운데 글자가 *로 가려져 있을 수 있어요 (예: 김*지). 가능한 모양을 모두 찾아봅니다.
      const full = name.value.normalize("NFC").replace(/\s/g, "");
      const ch = [...full];
      const cands = new Set([full]);
      if (ch.length >= 3) {
        for (let i = 1; i < ch.length - 1; i++) cands.add(ch.map((c, j) => (j === i ? "*" : c)).join(""));
        cands.add(ch.map((c, j) => (j > 0 && j < ch.length - 1 ? "*" : c)).join(""));
      } else if (ch.length === 2) cands.add(ch[0] + "*");
      const snaps = await Promise.all([...cands].map(async (c) => getDoc(doc(db, "survcodes", await nameOnlyKey(c)))));
      const codes = [...new Set(snaps.flatMap((s) => (s.exists() ? s.data().codes || [] : [])))];
      if (!codes.length) { out.appendChild(el("p", { class: "bad" }, "코드를 찾지 못했어요. 이름을 다시 확인하거나 선생님께 알려 주세요.")); return; }
      if (codes.length > 1) out.appendChild(el("p", { class: "muted" }, "같은 이름이 여러 명이에요. 선생님께 내 코드를 확인하세요."));
      codes.forEach((c) => out.appendChild(el("div", { class: "foot" }, el("span", { class: "code" }, c), el("button", { class: "btn", onclick: () => copyText(c) }, "복사"))));
    } catch (e) { toast(errMsg(e)); } finally { find.disabled = false; }
  };
  find.onclick = show;
  name.onkeydown = (e) => { if (e.key === "Enter") show(); };
  body.append(
    el("div", { class: "item" }, el("p", { class: "q" }, "1. 이름을 넣고 내 학생 코드 찾기 → 복사"), el("div", { class: "foot" }, name, find), out),
    el("div", { class: "item" }, el("p", { class: "q" }, `2. ${def.word || "사전 설문"} 열기 → 코드 붙여 넣기 → 답하기`), el("div", {}, el("a", { class: "btn primary", href: def.url, target: "_blank", rel: "noopener" }, `${def.word || "사전 설문"} 열기 ↗`)))
  );
  loadMine(ctx).then((mine) => {
    body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, "3. 설문을 다 냈으면 눌러 주세요")));
    body.appendChild(footer(ctx, "설문 완료!", async () => { await save(ctx, { done: true }); }, !!mine));
  });
  if (saved) show();
};

// ---------- 투표 ----------
R.vote = (body, ctx, def) => {
  let unsub = () => {};
  loadMine(ctx).then((mine) => {
    const item = { kind: def.multi ? "check" : "radio", multi: def.multi, opts: def.opts, q: def.q };
    const f = itemField(item, mine && mine.data ? mine.data.v : null, !ctx.open());
    body.appendChild(f.node);
    body.appendChild(footer(ctx, "투표", async () => {
      const v = f.get();
      if (v == null || (Array.isArray(v) && !v.length)) { toast("하나 골라 주세요"); return false; }
      await save(ctx, { v });
    }, !!mine));
    if (ctx.revealed()) {
      const res = el("div", { class: "bars" });
      body.appendChild(res);
      unsub = onSnapshot(respCol(ctx.id), (qs) => drawBars(res, def.opts, qs.docs.map((d) => d.data().data?.v)));
    }
  });
  return () => unsub();
};
export function drawBars(host, opts, values, correct) {
  const cnt = opts.map(() => 0);
  let n = 0;
  values.forEach((v) => { if (v == null) return; n++; (Array.isArray(v) ? v : [v]).forEach((i) => { if (cnt[i] != null) cnt[i]++; }); });
  const max = Math.max(1, ...cnt);
  host.innerHTML = "";
  opts.forEach((o, i) => {
    host.appendChild(el("div", { class: "bar" + (correct && correct.includes(i) ? " right" : "") },
      el("span", { class: "bl" }, o),
      el("span", { class: "bt" }, el("span", { class: "bf", style: `width:${(cnt[i] / max) * 100}%` })),
      el("span", { class: "bn" }, String(cnt[i]))));
  });
  host.appendChild(el("p", { class: "muted" }, `응답 ${n}명`));
  return cnt;
}

// ---------- 검색 문제 (답 + 출처) ----------
R.search = (body, ctx, def) => {
  if (def.links) body.appendChild(linkRow(def.links));
  if (def.images) {
    body.appendChild(el("div", { class: "lens" }, ...def.images.map((src) => el("img", { src, alt: "렌즈 검색용 이미지" }))));
    body.appendChild(el("p", { class: "muted" }, def.hint));
  }
  const stats = {};
  // 정답 공개 뒤에는 채점 결과가 바뀔 때마다 바로 보여 줍니다
  let lastM = {};
  const paintMarks = () => {
    if (!ctx.revealed()) return;
    const m = lastM;
    for (const [k, st] of Object.entries(stats)) {
      if (!(k in m)) continue;
      st.className = m[k] ? "good" : "bad"; st.textContent = m[k] ? "정답 ✓" : "오답";
    }
  };
  const unsub = onSnapshot(respRef(ctx.id, ctx.no), (snap) => { lastM = (snap.exists() && snap.data().marks) || {}; paintMarks(); }, () => {});
  loadMine(ctx).then((mine) => {
    const data = (mine && mine.data) || {};
    const marks = (mine && mine.marks) || {};
    def.items.forEach((it) => {
      const d = data[it.id] || {};
      const a = el("input", { type: "text", maxlength: 160, placeholder: it.ph || "정답", disabled: !ctx.open() });
      const l = el("input", { type: "url", maxlength: 500, placeholder: "찾은 출처 링크 (https://...)", disabled: !ctx.open() });
      a.value = d.a || ""; l.value = d.link || "";
      const st = el("span", { class: "muted" }, d.a ? "제출됨 ✓" : "");
      stats[it.id] = st;
      const b = el("button", { class: "btn primary", disabled: !ctx.open() }, d.a ? "다시 제출" : "제출");
      b.onclick = async () => {
        if (!a.value.trim()) return toast("답을 적어 주세요");
        if (!safeUrl(l.value)) return toast("출처 링크를 https://로 시작하게 붙여 넣어 주세요");
        b.disabled = true;
        try {
          await setDoc(respRef(ctx.id, ctx.no), { no: String(ctx.no), at: serverTimestamp(), data: { [it.id]: { a: a.value.trim(), link: safeUrl(l.value), at: serverTimestamp() } } }, { merge: true });
          st.className = "muted"; st.textContent = ctx.revealed() ? "채점 중…" : "제출됨 ✓"; b.textContent = "다시 제출"; toast("제출 완료!");
        } catch (e) { toast(errMsg(e)); } finally { b.disabled = !ctx.open(); }
      };
      body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, it.q), el("div", { class: "pair" }, a, l), el("div", { class: "foot" }, b, st)));
    });
    paintMarks();
    if (def.speed) body.appendChild(el("p", { class: "muted" }, "정답 +2점, 문제마다 가장 빨리 맞힌 3명 +1점. 다시 제출하면 제출 시각이 바뀌어요."));
  });
  return () => unsub();
};

// ---------- 친구에게 문제 내기 ----------
R.makequiz = (body, ctx, def) => {
  const phase = ctx.phase() || "make";
  if (phase === "make") return makeQuiz(body, ctx, def);
  return solveQuiz(body, ctx, def, phase);
};
function imagePicker(initial) {
  let data = initial || null;
  const prev = el("img", { class: "thumb", alt: "첨부 이미지 미리보기" });
  const inp = el("input", { type: "file", accept: "image/*" });
  const clr = el("button", { class: "btn ghost", type: "button" }, "사진 빼기");
  const paint = () => { prev.style.display = data ? "block" : "none"; clr.style.display = data ? "inline-block" : "none"; if (data) prev.src = data; };
  inp.onchange = async () => { if (!inp.files[0]) return; data = await resizeImage(inp.files[0]); paint(); };
  clr.onclick = () => { data = null; inp.value = ""; paint(); };
  paint();
  return { node: el("div", { class: "imgpick" }, inp, clr, prev), get: () => data };
}
async function makeQuiz(body, ctx, def) {
  const mine = await loadMine(ctx);
  let sec = null; try { const s = await getDoc(secretRef(ctx.id, ctx.no)); sec = s.exists() ? s.data() : null; } catch {}
  const d = (mine && mine.data) || {};
  const dis = !ctx.open();
  const type = choiceGroup({ kind: "radio", opts: def.types }, def.types.indexOf(d.type), dis);
  const q = el("textarea", { rows: 3, maxlength: 400, disabled: dis, placeholder: "예) 이 사진 속 건물이 있는 나라는? (그 방법으로만 풀리게!)" }); q.value = d.q || "";
  const img = imagePicker(d.img);
  const ans = el("input", { type: "text", maxlength: 120, disabled: dis, placeholder: "정답" }); ans.value = (sec && sec.answer) || "";
  const link = el("input", { type: "url", maxlength: 500, disabled: dis, placeholder: "정답 출처 링크" }); link.value = (sec && sec.link) || "";
  body.append(
    el("div", { class: "item" }, el("p", { class: "q" }, "1. 검색 방법 하나 고르기"), type.node),
    el("div", { class: "item" }, el("p", { class: "q" }, "2. 문제 (렌즈 문제라면 사진도 첨부)"), q, img.node),
    el("div", { class: "item secret" }, el("p", { class: "q" }, "🔒 비밀 칸 (선생님만 봐요)"), el("div", { class: "pair" }, ans, link)),
    el("p", { class: "warn" }, "반 친구 사진이나 실제 사람의 개인정보로는 문제를 내지 않아요.")
  );
  body.appendChild(footer(ctx, "문제 제출", async () => {
    const t = type.get();
    if (t == null || t < 0) { toast("검색 방법을 골라 주세요"); return false; }
    if (!q.value.trim() || !ans.value.trim()) { toast("문제와 정답을 모두 적어 주세요"); return false; }
    if (!safeUrl(link.value)) { toast("정답 출처 링크를 붙여 넣어 주세요"); return false; }
    await setDoc(secretRef(ctx.id, ctx.no), { no: String(ctx.no), answer: ans.value.trim(), link: safeUrl(link.value), at: serverTimestamp() });
    await save(ctx, { type: def.types[t], q: q.value.trim(), img: img.get() || null });
  }, !!mine));
}
function solveQuiz(body, ctx, def, phase) {
  const wait = el("p", { class: "muted" }, "배정된 문제를 불러오는 중…");
  body.appendChild(wait);
  const unsub = onSnapshot(assignRef(ctx.id), async (s) => {
    const map = (s.exists() && s.data().map) || {};
    const targets = map[String(ctx.no)] || [];
    const mine = (await loadMine(ctx)) || {};
    body.innerHTML = "";
    if (!targets.length) { body.appendChild(el("p", { class: "muted" }, "아직 문제가 배정되지 않았어요. 잠시 기다려 주세요.")); return; }
    body.appendChild(el("p", { class: "muted" }, `친구 문제 ${targets.length}개를 풀어 보세요. 맞히면 +2점!`));
    for (const t of targets) {
      let td = null; try { const r = await getDoc(respRef(ctx.id, t)); td = r.exists() ? r.data().data : null; } catch {}
      if (!td) continue;
      const prev = (mine.solve || {})[t] || "";
      const a = el("input", { type: "text", maxlength: 120, placeholder: "내 답", disabled: !ctx.open() || phase === "done" }); a.value = prev;
      const mk = mine.marks && t in mine.marks ? el("span", { class: mine.marks[t] ? "good" : "bad" }, mine.marks[t] ? "정답 ✓" : "오답") : el("span", { class: "muted" }, prev ? "제출됨 ✓" : "");
      const b = el("button", { class: "btn primary", disabled: !ctx.open() || phase === "done" }, prev ? "다시 제출" : "제출");
      b.onclick = async () => {
        if (!a.value.trim()) return toast("답을 적어 주세요");
        b.disabled = true;
        try { await setDoc(respRef(ctx.id, ctx.no), { no: String(ctx.no), solve: { [t]: a.value.trim() } }, { merge: true }); mk.textContent = "제출됨 ✓"; toast("제출 완료!"); }
        catch (e) { toast(errMsg(e)); } finally { b.disabled = !ctx.open(); }
      };
      body.appendChild(el("div", { class: "card-q" },
        el("p", { class: "chip" }, td.type),
        el("p", { class: "q" }, td.q),
        td.img ? el("img", { class: "qimg", src: td.img, alt: "친구가 낸 문제 이미지" }) : null,
        el("div", { class: "foot" }, a, b, mk)));
    }
  });
  return () => unsub();
}

// ---------- 데이터 카드 ----------
export function dataCardNode(c, withTools) {
  const tbl = el("table", { class: "dt" }, el("tr", {}, ...c.cols.map((h) => el("th", {}, h))), ...c.rows.map((r) => el("tr", {}, ...r.map((v) => el("td", {}, typeof v === "number" ? v.toLocaleString("ko-KR") : v)))));
  const tsv = [c.cols, ...c.rows].map((r) => r.join("\t")).join("\n");
  return el("div", { class: "dcard" }, el("h4", {}, c.title), tbl, c.note ? el("p", { class: "muted" }, c.note) : null,
    el("p", { class: "src" }, "출처: " + c.src),
    withTools ? el("div", { class: "foot" },
      c.sheet ? el("a", { class: "btn primary", href: `https://docs.google.com/spreadsheets/d/${c.sheet}/copy`, target: "_blank", rel: "noopener" }, "내 시트로 사본 만들기 ↗") : null,
      el("button", { class: "btn", onclick: () => copyText(tsv) }, "표만 복사")) : null,
    withTools && c.tips ? el("details", { class: "tips" }, el("summary", {}, "💡 이 데이터로 쓸 수 있는 기법"),
      el("ul", {}, ...c.tips.map(([k, v]) => el("li", {}, el("b", {}, k), " ", v))),
      el("p", { class: "muted" }, "숫자 자체를 바꾸는 건 반칙! 진짜 숫자로만 착시를 만들어요.")) : null);
}
R.datacards = (body) => {
  body.appendChild(el("p", { class: "muted" }, "'내 시트로 사본 만들기' → '사본 만들기' 누르기 → 표 선택 → 삽입 → 차트"));
  body.appendChild(el("div", { class: "dgrid" }, ...DATACARDS.map((c) => dataCardNode(c, true))));
};

// ---------- 왜곡 게시물 ----------
R.post = async (body, ctx) => {
  const mine = await loadMine(ctx);
  let sec = null; try { const s = await getDoc(secretRef(ctx.id, ctx.no)); sec = s.exists() ? s.data() : null; } catch {}
  const d = (mine && mine.data) || {};
  const dis = !ctx.open();
  const cardView = el("div", { class: "cardview" });
  const showCard = (i) => { cardView.innerHTML = ""; if (i != null && i >= 0) cardView.appendChild(dataCardNode(DATACARDS[i], true)); };
  const card = choiceGroup({ kind: "radio", opts: DATACARDS.map((c) => c.title) }, DATACARDS.findIndex((c) => c.id === d.card), false, showCard);
  if (dis) card.btns.forEach((x) => x.classList.add("locked"));
  showCard(DATACARDS.findIndex((c) => c.id === d.card));
  const img = imagePicker(d.img);
  const title = el("input", { type: "text", maxlength: 60, disabled: dis, placeholder: "제목 (예: 보증금제, 결국 실패?)" }); title.value = d.title || "";
  const text = el("textarea", { rows: 3, maxlength: 300, disabled: dis, placeholder: "본문 3줄" }); text.value = d.body || "";
  const tags = el("input", { type: "text", maxlength: 80, disabled: dis, placeholder: "#해시태그 #두세개" }); tags.value = d.tags || "";
  const tech = choiceGroup({ kind: "check", multi: 2, opts: TECH }, sec ? sec.tech : [], dis);
  const phrase = el("input", { type: "text", maxlength: 80, disabled: dis, placeholder: "문구 함정에 쓴 표현 (예: 절반밖에)" }); phrase.value = (sec && sec.phrase) || "";
  body.append(
    el("div", { class: "item" }, el("p", { class: "q" }, "1. 데이터 카드 고르기 (누르면 데이터와 시트 사본 버튼이 나와요)"), card.node, cardView),
    el("div", { class: "item" }, el("p", { class: "q" }, "2. 시트로 만든 그래프 캡처 올리기"), img.node),
    el("div", { class: "item" }, el("p", { class: "q" }, "3. 게시물 쓰기"), title, text, tags),
    el("div", { class: "item secret" }, el("p", { class: "q" }, "🔒 비밀 칸: 내가 쓴 기법 1~2개와 문구 함정"), tech.node, phrase),
    el("p", { class: "warn" }, "숫자는 진짜만 · 실제 사람 이름·사진 금지 · 반 안에서만 공유")
  );
  body.appendChild(footer(ctx, "게시물 올리기", async () => {
    const ci = card.get();
    if (ci == null || ci < 0) { toast("데이터 카드를 골라 주세요"); return false; }
    if (!img.get()) { toast("그래프 캡처를 올려 주세요"); return false; }
    if (!title.value.trim() || !text.value.trim()) { toast("제목과 본문을 적어 주세요"); return false; }
    if (!tech.get().length) { toast("비밀 칸에 쓴 기법을 골라 주세요"); return false; }
    await setDoc(secretRef(ctx.id, ctx.no), { no: String(ctx.no), tech: tech.get(), phrase: phrase.value.trim(), at: serverTimestamp() });
    await save(ctx, { card: DATACARDS[ci].id, img: img.get(), title: title.value.trim(), body: text.value.trim(), tags: tags.value.trim(), src: DATACARDS[ci].src });
  }, !!mine));
};
export function postNode(p, big) {
  return el("div", { class: "post" + (big ? " big" : "") },
    el("div", { class: "post-top" }, el("span", { class: "avatar" }, "📊"), el("b", {}, "우리반 데이터 뉴스")),
    p.img ? el("img", { src: p.img, alt: "게시물 그래프" }) : null,
    el("h4", {}, p.title || ""), el("p", { class: "pbody" }, p.body || ""),
    el("p", { class: "tags" }, p.tags || ""), el("p", { class: "src" }, "출처: " + (p.src || "")));
}

// ---------- 기법 헌트 ----------
R.hunt = (body, ctx) => {
  body.appendChild(el("p", { class: "muted" }, "배정을 기다리는 중…"));
  const unsub = onSnapshot(assignRef(ctx.id), async (s) => {
    const a = s.exists() ? s.data() : {};
    const targets = (a.map || {})[String(ctx.no)] || [];
    const answers = a.answers || null;
    const mine = (await loadMine(ctx)) || {};
    body.innerHTML = "";
    if (!targets.length) { body.appendChild(el("p", { class: "muted" }, "아직 게시물이 배정되지 않았어요. 잠시 기다려 주세요.")); return; }
    body.appendChild(el("p", { class: "muted" }, "기법 맞히면 +2점, 문구 함정 찾으면 +1점"));
    for (const t of targets) {
      let p = null; try { const r = await getDoc(respRef("p2-mission", t)); p = r.exists() ? r.data().data : null; } catch {}
      if (!p) continue;
      const prev = (mine.data || {})[t] || {};
      const dis = !ctx.open() || !!answers;
      const g = choiceGroup({ kind: "check", opts: TECH }, prev.tech || [], dis);
      const ph = el("input", { type: "text", maxlength: 80, disabled: dis, placeholder: "함정 문구 (예: 밖에, 무려)" }); ph.value = prev.phrase || "";
      const st = el("span", { class: "muted" }, prev.tech ? "제출됨 ✓" : "");
      const b = el("button", { class: "btn primary", disabled: dis }, prev.tech ? "다시 제출" : "제출");
      b.onclick = async () => {
        if (!g.get().length) return toast("기법을 하나 이상 골라 주세요");
        b.disabled = true;
        try { await setDoc(respRef(ctx.id, ctx.no), { no: String(ctx.no), at: serverTimestamp(), data: { [t]: { tech: g.get(), phrase: ph.value.trim() } } }, { merge: true }); st.textContent = "제출됨 ✓"; toast("제출 완료!"); }
        catch (e) { toast(errMsg(e)); } finally { b.disabled = dis; }
      };
      if (answers && answers[t]) g.btns.forEach((bt, i) => { if (answers[t].tech.includes(i)) bt.classList.add("right"); });
      const mk = mine.marks && mine.marks[t];
      body.appendChild(el("div", { class: "hunt" }, postNode(p),
        el("div", { class: "hunt-in" }, el("p", { class: "q" }, "쓰인 기법은?"), g.node, ph,
          el("div", { class: "foot" }, b, st),
          answers && answers[t] ? el("p", { class: "muted" }, "초록색이 제작자가 쓴 기법" + (answers[t].phrase ? ` · 문구 함정: "${answers[t].phrase}"` : "")) : null,
          mk ? el("p", { class: mk.tech ? "good" : "bad" }, (mk.tech ? "기법 맞힘 +2" : "기법 놓침") + (mk.phrase ? " · 문구 함정 +1" : "")) : null)));
    }
  });
  return () => unsub();
};


// ---------- 역대급 가짜뉴스 대회: 사례 올리기 / 투표 ----------
export function fakeNode(no, d, extra) {
  const u = safeUrl(d.url);
  return el("div", { class: "post fake" },
    el("div", { class: "post-top" }, el("span", { class: "avatar" }, "🚨"), el("b", {}, `${no}번이 찾은 사례`), extra || null),
    el("h4", {}, d.title || ""),
    d.what ? el("p", { class: "pbody" }, "📰 " + d.what) : null,
    d.harm ? el("p", { class: "pbody" }, "⚠️ " + d.harm) : null,
    u ? el("a", { class: "src", href: u, target: "_blank", rel: "noopener noreferrer" }, "출처 열기 ↗") : null);
}
R.fakepost = (body, ctx, def) => {
  let unsub = () => {};
  loadMine(ctx).then((mine) => {
    const d = (mine && mine.data) || {}; const dis = !ctx.open();
    const title = el("input", { type: "text", maxlength: 60, disabled: dis, placeholder: "제목 (예: 가짜 폭발 사진에 주식시장이 출렁)" }); title.value = d.title || "";
    const what = el("textarea", { rows: 3, maxlength: 250, disabled: dis, placeholder: "어떤 가짜뉴스였나요? 생성형 AI가 어떻게 쓰였나요?" }); what.value = d.what || "";
    const harm = el("textarea", { rows: 2, maxlength: 200, disabled: dis, placeholder: "어떤 문제가 생겼나요? 왜 '역대급'인가요?" }); harm.value = d.harm || "";
    const url = el("input", { type: "url", maxlength: 600, disabled: dis, placeholder: "출처 기사 링크 (있으면)" }); url.value = d.url || "";
    body.append(
      el("p", { class: "warn" }, "실제로 있었던 사례를 찾아 올려요. 새 가짜뉴스를 만들지 않아요 · 친구·선생님 이름과 사진은 절대 올리지 않아요"),
      el("div", { class: "item" }, el("p", { class: "q" }, "1. 제목"), title),
      el("div", { class: "item" }, el("p", { class: "q" }, "2. 무슨 일이었나요?"), what),
      el("div", { class: "item" }, el("p", { class: "q" }, "3. 왜 문제였나요?"), harm),
      el("div", { class: "item" }, el("p", { class: "q" }, "4. 출처 링크 (선택)"), url));
    body.appendChild(footer(ctx, "사례 올리기", async () => {
      if (!title.value.trim() || !what.value.trim()) { toast("제목과 내용을 적어 주세요"); return false; }
      const raw = url.value.trim(); const u = safeUrl(raw);
      if (raw && !u) { toast("링크는 https://로 시작해야 해요"); return false; }
      const data = { title: title.value.trim(), what: what.value.trim(), harm: harm.value.trim() }; if (u) data.url = u;
      await save(ctx, data);
    }, !!mine));
    if (def.voteAs && ACT[def.voteAs]) {
      const sub = el("div", {});
      body.append(el("p", { class: "q", style: "margin-top:16px" }, "👇 친구들이 올린 사례 · 가장 '역대급'인 사례에 바로 투표해요"), sub);
      const stop = R.fakevote(sub, { ...ctx, id: def.voteAs, open: () => true }, ACT[def.voteAs]);
      unsub = () => stop && stop();
      return;
    }
    const g = el("div", { class: "posts fakes" });
    body.append(el("p", { class: "q" }, "친구들이 올린 사례"), g);
    unsub = onSnapshot(respCol(ctx.id), (qs) => {
      g.innerHTML = "";
      qs.docs.map((x) => x.data()).filter((r) => r.data).sort((a, b) => a.no - b.no).forEach((r) => g.appendChild(fakeNode(r.no, r.data)));
    });
  });
  return () => unsub();
};
R.fakevote = (body, ctx, def) => {
  let unsub = () => {};
  loadMine(ctx).then((mine) => {
    let pick = mine && mine.data && mine.data.pick ? String(mine.data.pick) : null;
    let rows = [];
    const st = el("p", { class: "muted" });
    const g = el("div", { class: "posts fakes" });
    body.append(st, g);
    const draw = () => {
      st.textContent = pick ? `${pick}번 사례에 투표했어요 ✓ (바꿀 수 있어요)` : "가장 '역대급'인 사례 하나에 투표해요. 내 사례에는 못 해요";
      g.innerHTML = "";
      if (!rows.length) { g.appendChild(el("p", { class: "muted" }, "아직 올라온 사례가 없어요.")); return; }
      rows.forEach((r) => {
        const no = String(r.no), me = no === String(ctx.no);
        const b = el("button", { class: "btn " + (pick === no ? "on" : "primary"), disabled: me || !ctx.open() }, me ? "내 사례" : pick === no ? "✓ 내 투표" : "🏆 역대급!");
        b.onclick = async () => {
          b.disabled = true;
          try { await save(ctx, { pick: no }); pick = no; toast("투표 완료!"); } catch (e) { toast(errMsg(e)); }
          draw();
        };
        g.appendChild(fakeNode(no, r.data, el("span", { style: "margin-left:auto" }, b)));
      });
    };
    unsub = onSnapshot(respColAt(SESSION_ID, def.from), (qs) => {
      rows = qs.docs.map((x) => x.data()).filter((r) => r.data).sort((a, b) => a.no - b.no);
      draw();
    });
  });
  return () => unsub();
};
// ---------- 링크 제출 ----------
R.link = (body, ctx, def) => {
  let unsub = () => {};
  if (def.copyPre && ctx.slide.pre) {
    const text = ctx.slide.pre;
    body.append(el("p", { class: "q" }, "① 프롬프트 틀 복사 → [ ] 빈칸 채우기"), el("pre", { class: "copybox" }, text), el("div", { class: "foot" }, el("button", { class: "btn primary", onclick: () => copyText(text) }, "프롬프트 복사")));
  }
  if (def.links) body.appendChild(linkRow(def.links));
  loadMine(ctx).then((mine) => {
    const inp = el("input", { type: "url", maxlength: 600, disabled: !ctx.open(), placeholder: def.label });
    inp.value = (mine && mine.data && mine.data.url) || "";
    body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, def.label), inp));
    let ta = null;
    if (def.allowCode) {
      ta = el("textarea", { class: "codeed", rows: 8, spellcheck: "false", maxlength: 200000, disabled: !ctx.open(), placeholder: "<!DOCTYPE html> … 로 시작하는 코드를 통째로 붙여 넣으세요" });
      ta.value = (mine && mine.data && mine.data.code) || "";
      const pv = el("button", { class: "btn ghost", type: "button" }, "👀 내 코드 웹페이지로 열어 보기");
      const up = el("input", { type: "file", accept: ".html,.htm,text/html", disabled: !ctx.open(), style: "max-width:260px" });
      up.onchange = async () => { const f = up.files[0]; if (!f) return; if (f.size > 200000) { toast("파일이 너무 커요 (200KB까지)"); return; } ta.value = await f.text(); toast("HTML 파일을 불러왔어요. 제출을 눌러 주세요"); };
      pv.onclick = () => { if (ta.value.trim()) openCodeTab(ta.value, "내 웹앱"); else toast("코드를 먼저 붙여 넣어 주세요"); };
      body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, def.codeLabel || "또는 코드 붙여 넣기 (Canvas 오른쪽 위 ‘코드’ 보기 → 전체 복사)"), ta, el("div", { class: "foot" }, pv, el("span", { class: "muted" }, "또는 HTML 파일 올리기"), up)));
    }
    body.appendChild(footer(ctx, def.allowCode ? "제출" : "링크 제출", async () => {
      const raw = inp.value.trim();
      const u = safeUrl(raw);
      const code = ta ? ta.value.trim() : "";
      if (code.length > 200000) { toast("코드가 너무 길어요"); return false; }
      if (!u && !code) { toast(ta ? "링크나 코드 중 하나는 넣어 주세요" : "https://로 시작하는 링크를 붙여 넣어 주세요"); return false; }
      if (raw && !u) { toast("링크는 https://로 시작해야 해요"); return false; }
      if (u && def.match && !def.match.test(u) && !confirm("보통 쓰는 링크 모양과 달라요. 그래도 제출할까요?")) return false;
      const data = {}; if (u) data.url = u; if (code) data.code = code;
      await save(ctx, data);
    }, !!mine));
    if (def.reviewAs && ACT[def.reviewAs]) {
      const sub = el("div", { class: "item" });
      body.append(el("p", { class: "q", style: "margin-top:16px" }, def.reviewTitle || "친구 앱 써 보고 바로 리뷰 남기기"), sub);
      const stop = R.review(sub, { ...ctx, id: def.reviewAs }, ACT[def.reviewAs]);
      const prev = unsub; unsub = () => { prev(); stop && stop(); };
    } else if (def.gallery) {
      const g = el("div", { class: "gallery" });
      body.append(el("p", { class: "q" }, def.galleryTitle || "친구들의 인포그래픽"), g);
      let sig = null;
      unsub = onSnapshot(respCol(ctx.id), (qs) => {
        const ds = qs.docs.map((d) => d.data()); const s2 = sigOf(ds) + ds.map((r) => r.data?.url || "").join(); if (s2 === sig) return; sig = s2;
        g.innerHTML = "";
        linkGallery(ds).forEach((n) => g.appendChild(n));
      });
    }
  });
  return () => unsub();
};
// 링크 또는 코드로 낸 친구 작품 카드
export function appOpenBtns(r, list, idx) {
  const out = [];
  const u = safeUrl(r.data?.url);
  if (typeof r.data?.code === "string" && r.data.code) {
    out.push(el("button", { class: "btn", type: "button", onclick: () => openCodeTab(r.data.code, `${r.no}번 친구 웹앱`) }, "웹페이지로 열기 ↗"));
    if (list) out.push(el("button", { class: "btn ghost", type: "button", onclick: () => openViewer(list, idx) }, "🔍 크게 보기"));
  }
  if (u) out.push(el("a", { class: "btn" + (out.length ? " ghost" : ""), href: u, target: "_blank", rel: "noopener" }, out.length ? "공유 링크 ↗" : "웹앱 열기 ↗"));
  return out;
}
export function linkGallery(docs) {
  const all = docs.filter((r) => safeUrl(r.data?.url) || r.data?.code).sort((a, b) => a.no - b.no);
  const codes = all.filter((r) => typeof r.data?.code === "string" && r.data.code);
  return all.map((r) => {
    if (!codes.includes(r)) return el("a", { class: "gcard", href: safeUrl(r.data.url), target: "_blank", rel: "noopener" }, `${r.no}번`, el("small", {}, "열기 ↗"));
    const k = codes.indexOf(r);
    const f = codeFrame(r.data.code, "cthumbf"); f.tabIndex = -1;
    const thumb = el("button", { class: "cthumb", type: "button", title: "눌러서 크게 보기" }, f, el("span", { class: "chint" }, "🔍 크게 보기"));
    thumb.onclick = () => openViewer(codes, k);
    return el("figure", { class: "cfig appcard" }, thumb, el("figcaption", {}, `${r.no}번`), el("div", { class: "foot" }, ...appOpenBtns(r, codes, k)));
  });
}

// ---------- 이미지 올리기 + 갤러리 ----------
// def.ref: 따라 그릴 기준 그림, def.text: 이미지와 함께 받을 글 한 칸 {q, ph, long}
R.image = (body, ctx, def) => {
  let unsub = () => {};
  if (def.ref) { const r = el("img", { class: "poster ref", src: def.ref, alt: def.refLabel || "기준 그림" }); r.onclick = () => r.classList.toggle("zoom"); body.append(el("p", { class: "q" }, def.refLabel || "기준 그림"), r); }
  if (def.links) body.appendChild(linkRow(def.links));
  loadMine(ctx).then((mine) => {
    let data = (mine && mine.data && mine.data.img) || null;
    const prev = el("img", { class: "poster", alt: "내 이미지 미리보기" });
    const inp = el("input", { type: "file", accept: "image/*", disabled: !ctx.open() });
    const paint = () => { prev.style.display = data ? "block" : "none"; if (data) prev.src = data; };
    inp.onchange = async () => { if (!inp.files[0]) return; data = await resizeImage(inp.files[0], 1600, 0.75); paint(); };
    paint();
    body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, def.label), inp, prev));
    let txt = null;
    if (def.text) {
      txt = def.text.long ? el("textarea", { rows: 3, maxlength: 600, disabled: !ctx.open(), placeholder: def.text.ph || "" }) : el("input", { type: "text", maxlength: 200, disabled: !ctx.open(), placeholder: def.text.ph || "" });
      txt.value = (mine && mine.data && mine.data.txt) || "";
      body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, def.text.q), txt));
    }
    body.appendChild(footer(ctx, "올리기", async () => {
      if (!data) { toast("이미지 파일을 골라 주세요"); return false; }
      if (txt && !txt.value.trim()) { toast(def.text.q + " 칸도 채워 주세요"); return false; }
      await save(ctx, txt ? { img: data, txt: txt.value.trim() } : { img: data });
    }, !!mine));
    if (def.gallery) {
      const g = el("div", { class: "pgallery" });
      body.append(el("p", { class: "q" }, def.galleryTitle || "친구들의 이미지 (누르면 크게)"), g);
      let sig = null;
      unsub = onSnapshot(respCol(ctx.id), (qs) => {
        const ds = qs.docs.map((d) => d.data()); const s2 = sigOf(ds); if (s2 === sig) return; sig = s2;
        g.innerHTML = "";
        figList(ds).forEach((n) => g.appendChild(n));
      });
    }
  });
  return () => unsub();
};
export function figList(docs) {
  const list = docs.filter((r) => String(r.data?.img || "").startsWith("data:image/")).sort((a, b) => a.no - b.no);
  return list.map((r, k) => figNode(r, list, k));
}
export function figNode(r, list, idx) {
  if (!String(r.data?.img || "").startsWith("data:image/")) return document.createTextNode("");
  const im = el("img", { src: r.data.img, alt: `${r.no}번` });
  im.onclick = () => list ? openViewer(list, idx) : im.classList.toggle("zoom");
  return el("figure", {}, im, el("figcaption", {}, `${r.no}번`, r.data.txt ? el("span", { class: "ftxt" }, r.data.txt) : null));
}

// ---------- 글 여러 칸 (사례 정리, 계획) ----------
R.form = (body, ctx, def) => {
  let unsub = () => {};
  const wait = el("p", { class: "muted" }, "불러오는 중…");
  body.appendChild(wait);
  loadMine(ctx).then((mine) => {
    wait.remove();
    const vals = (mine && mine.data) || {};
    const fields = def.fields.map((f) => { const x = itemField({ ...f, kind: f.kind || "text" }, vals[f.id], !ctx.open()); body.appendChild(x.node); return [f, x]; });
    body.appendChild(footer(ctx, "제출", async () => {
      const data = {};
      for (const [f, x] of fields) { const v = x.get(); if ((v == null || v === "") && !f.optional) { toast(`'${f.q}' 칸을 채워 주세요`); return false; } if (v != null && v !== "") data[f.id] = v; }
      await save(ctx, data);
    }, !!mine));
    if (def.wall) {
      const w = el("div", { class: "fwall" });
      body.append(el("p", { class: "q", style: "margin-top:16px" }, "친구들의 생각"), w);
      unsub = onSnapshot(respCol(ctx.id), (qs) => {
        w.innerHTML = "";
        qs.docs.map((d) => d.data()).filter((r) => r.data && String(r.no) !== String(ctx.no)).sort((a, b) => a.no - b.no).forEach((r) => w.appendChild(formCard(def, r)));
        if (!w.children.length) w.appendChild(el("p", { class: "muted" }, "아직 다른 친구의 글이 없어요."));
      });
    }
  });
  return () => unsub();
};
export function formCard(def, r) {
  return el("div", { class: "fcard" }, el("b", {}, `${r.no}번`), ...def.fields.map((f) => {
    let v = r.data[f.id]; if (v == null || v === "") return null;
    if (f.kind === "radio") v = f.opts[v];
    return el("p", {}, el("small", {}, f.q.split(/[:?(]/)[0].trim()), String(v));
  }));
}

// ---------- 낱말 모으기 + 워드 클라우드 ----------
export function splitWords(t, max) {
  return [...new Set(String(t || "").split(/[,，、\n]+/).map((w) => w.trim().replace(/\s+/g, " ").slice(0, 20)).filter(Boolean))].slice(0, max || 8);
}
export function cloudNode(docs, big) {
  const cnt = new Map();
  docs.forEach((d) => (d.data?.words || []).forEach((w) => { const k = w.toLowerCase(); const c = cnt.get(k) || { w, n: 0 }; c.n++; cnt.set(k, c); }));
  const arr = [...cnt.values()].sort((a, b) => b.n - a.n).slice(0, big ? 70 : 45);
  const max = arr.length ? arr[0].n : 1;
  const colors = ["#E8742A", "#1F2A44", "#3E7CB1", "#3E9B5C", "#B5487A", "#7A5AB5"];
  const order = arr.map((x, i) => [x, i]).sort((a, b) => hash(a[0].w) - hash(b[0].w));
  const box = el("div", { class: "cloud" + (big ? " big" : "") });
  if (!arr.length) box.appendChild(el("p", { class: "muted" }, "아직 모인 낱말이 없어요."));
  order.forEach(([x, i]) => {
    const r = max > 1 ? (x.n - 1) / (max - 1) : 0.4;
    const px = Math.round((big ? 22 : 15) + r * (big ? 58 : 30));
    box.appendChild(el("span", { style: `font-size:${px}px;color:${colors[i % colors.length]};font-weight:${r > 0.5 ? 900 : 700}`, title: `${x.n}명` }, x.w));
  });
  return box;
}
R.words = (body, ctx, def) => {
  let unsub = () => {};
  loadMine(ctx).then((mine) => {
    const ta = el("textarea", { rows: 3, maxlength: 300, disabled: !ctx.open(), placeholder: def.ph || "" });
    ta.value = ((mine && mine.data && mine.data.words) || []).join(", ");
    body.append(el("div", { class: "item" }, el("p", { class: "q" }, def.q), ta));
    body.appendChild(footer(ctx, "제출", async () => {
      const words = splitWords(ta.value, def.max);
      if (!words.length) { toast("낱말을 하나 이상 적어 주세요"); return false; }
      ta.value = words.join(", ");
      await save(ctx, { words });
    }, !!mine));
    const host = el("div", {});
    body.append(el("p", { class: "q", style: "margin-top:14px" }, "우리 반 워드 클라우드"), host);
    unsub = onSnapshot(respCol(ctx.id), (qs) => { host.innerHTML = ""; host.appendChild(cloudNode(qs.docs.map((d) => d.data()))); });
  });
  return () => unsub();
};

// ---------- 친구 설문 응답하기 ----------
R.answer = (body, ctx, def) => {
  let links = {}, done = {}, mineDone = [], picks = null;
  const list = el("div", {});
  body.appendChild(el("p", { class: "muted" }, "아직 응답이 적은 친구 설문부터 배정돼요. 응답하고 '응답했어요'를 눌러 주세요."));
  body.appendChild(list);
  const paint = () => {
    const cnt = {};
    Object.values(done).forEach((arr) => (arr || []).forEach((n) => (cnt[n] = (cnt[n] || 0) + 1)));
    const cands = Object.keys(links).filter((n) => n !== String(ctx.no) && !mineDone.includes(n));
    if (!picks) picks = [];
    picks = picks.filter((n) => cands.includes(n));
    const rest = cands.filter((n) => !picks.includes(n)).sort((a, b) => (cnt[a] || 0) - (cnt[b] || 0) || hash(ctx.no + a) - hash(ctx.no + b));
    while (picks.length < def.count && rest.length) picks.push(rest.shift());
    list.innerHTML = "";
    list.appendChild(el("p", { class: "good" }, `내가 응답한 설문 ${mineDone.length}개`));
    if (!Object.keys(links).length) list.appendChild(el("p", { class: "muted" }, "아직 제출된 설문 링크가 없어요."));
    const row = (n) => {
      const did = mineDone.includes(n);
      const b = did ? el("span", { class: "good" }, "응답함 ✓") : el("button", { class: "btn primary", disabled: !ctx.open() }, "응답했어요");
      if (!did) b.onclick = async () => {
        b.disabled = true;
        try { mineDone = [...new Set([...mineDone, n])]; await save(ctx, { done: mineDone }); toast("고마워요!"); paint(); }
        catch (e) { toast(errMsg(e)); b.disabled = false; }
      };
      return el("div", { class: "foot rowcard" }, el("b", {}, `${n}번 친구의 설문`), el("span", { class: "muted" }, `응답 ${cnt[n] || 0}명`),
        el("a", { class: "btn", href: links[n], target: "_blank", rel: "noopener" }, "설문 열기 ↗"), b);
    };
    picks.forEach((n) => list.appendChild(row(n)));
    const all = Object.keys(links).filter((n) => n !== String(ctx.no) && !picks.includes(n))
      .sort((a, b) => (mineDone.includes(a) - mineDone.includes(b)) || (cnt[a] || 0) - (cnt[b] || 0) || Number(a) - Number(b));
    if (all.length) {
      list.appendChild(el("p", { class: "q", style: "margin-top:14px" }, `📋 전체 설문 목록 (${all.length}개 · 응답이 적은 순)`));
      all.forEach((n) => list.appendChild(row(n)));
    }
    if (!picks.length && Object.keys(links).length) list.appendChild(el("p", { class: "muted" }, "모든 친구 설문에 응답했어요! 👏"));
  };
  const u1 = onSnapshot(respCol(def.from), (qs) => { links = {}; qs.forEach((d) => { const u = safeUrl(d.data().data?.url); if (u) links[d.id] = u; }); paint(); });
  const u2 = onSnapshot(respCol(ctx.id), (qs) => { done = {}; qs.forEach((d) => (done[d.id] = d.data().data?.done || [])); mineDone = done[String(ctx.no)] || mineDone; paint(); });
  return () => { u1(); u2(); };
};

// ---------- 친구 웹앱 리뷰 ----------
// 내 리뷰는 내 응답 문서 data.r[친구번호] = {e:[이모지], good, fix} 에 모입니다.
export function reviewsFor(docs, no) {
  return docs.map((d) => ({ by: String(d.no), ...((d.data?.r || {})[String(no)] || {}) })).filter((x) => x.by !== String(no) && (x.e?.length || x.good || x.fix));
}
export function reviewSummary(def, list) {
  const cnt = {}; list.forEach((x) => (x.e || []).forEach((e) => (cnt[e] = (cnt[e] || 0) + 1)));
  return el("div", { class: "rsum" }, ...def.emojis.filter((e) => cnt[e]).map((e) => el("span", { class: "chip" }, `${e} ${cnt[e]}`)));
}
R.review = (body, ctx, def) => {
  let links = {}, docs = [], mine = null, picks = null;
  const recv = el("div", { class: "rbox" }), list = el("div", {});
  body.append(el("p", { class: "muted" }, "친구 웹앱을 열어 써 보고, 반응을 고르고 한 줄씩 남겨요. 리뷰가 적은 웹앱부터 배정돼요."), recv, list);
  const card = (n) => {
    const cur = (mine && mine[n]) || {};
    const done = !!(cur.e?.length || cur.good || cur.fix);
    const g = choiceGroup({ kind: "check", opts: def.emojis }, (cur.e || []).map((e) => def.emojis.indexOf(e)).filter((i) => i >= 0), !ctx.open());
    g.node.classList.add("emo");
    const good = el("input", { type: "text", maxlength: 120, disabled: !ctx.open(), placeholder: "👍 좋은 점 (예: 버튼이 커서 쓰기 쉬워)" });
    const fix = el("input", { type: "text", maxlength: 120, disabled: !ctx.open(), placeholder: "🔧 고치면 좋을 점 (예: 휴대폰에서 글자가 잘려)" });
    good.value = cur.good || ""; fix.value = cur.fix || "";
    const st = el("span", { class: done ? "good" : "muted" }, done ? "리뷰함 ✓" : "");
    const btn = el("button", { class: "btn primary", disabled: !ctx.open() }, done ? "고쳐서 다시 남기기" : "리뷰 남기기");
    btn.onclick = async () => {
      const e = g.get().map((i) => def.emojis[i]);
      if (!e.length && !good.value.trim()) { toast("반응을 고르거나 좋은 점을 적어 주세요"); return; }
      btn.disabled = true;
      try {
        mine = { ...(mine || {}), [n]: { e, good: good.value.trim(), fix: fix.value.trim() } };
        await save(ctx, { r: mine }); toast("리뷰를 남겼어요!"); st.textContent = "리뷰함 ✓"; st.className = "good"; btn.textContent = "고쳐서 다시 남기기";
      } catch (err) { toast(errMsg(err)); } finally { btn.disabled = !ctx.open(); }
    };
    return el("div", { class: "rcard" }, el("div", { class: "foot" }, el("b", {}, `${n}번 친구의 웹앱`), el("span", { class: "muted" }, `리뷰 ${reviewsFor(docs, n).length}개`),
      ...appOpenBtns({ no: n, data: links[n] }, [{ no: n, data: links[n] }], 0), st), g.node, good, fix, el("div", { class: "foot" }, btn));
  };
  const paintRecv = () => {
    recv.innerHTML = "";
    if (!links[String(ctx.no)]) { recv.appendChild(el("p", { class: "muted" }, "내 앱 링크를 제출하면 친구들의 리뷰가 여기에 모여요.")); return; }
    const got = reviewsFor(docs, ctx.no);
    recv.append(el("p", { class: "q" }, `💌 내 앱이 받은 리뷰 ${got.length}개`), reviewSummary(def, got),
      ...got.map((x) => el("div", { class: "rline" }, el("small", {}, `${x.by}번 ${(x.e || []).join("")}`), x.good ? el("p", {}, "👍 " + x.good) : null, x.fix ? el("p", {}, "🔧 " + x.fix) : null)));
  };
  const paint = () => {
    paintRecv();
    if (mine === null) return;
    const cands = Object.keys(links).filter((n) => n !== String(ctx.no));
    const cnt = (n) => reviewsFor(docs, n).length;
    picks = picks || [];
    cands.filter((n) => mine[n] && !picks.includes(n)).forEach((n) => picks.push(n));
    const fresh = cands.filter((n) => !picks.includes(n)).sort((a, b) => cnt(a) - cnt(b) || hash(ctx.no + a) - hash(ctx.no + b));
    while (picks.filter((n) => !mine[n]).length < def.count && picks.length < cands.length && fresh.length) picks.push(fresh.shift());
    if (list.contains(document.activeElement)) return;
    list.innerHTML = "";
    if (!cands.length) { list.appendChild(el("p", { class: "muted" }, "아직 제출된 친구 웹앱이 없어요.")); return; }
    picks.filter((n) => links[n]).forEach((n) => list.appendChild(card(n)));
    const rest = cands.filter((n) => !picks.includes(n)).sort((a, b) => cnt(a) - cnt(b) || Number(a) - Number(b));
    if (rest.length) {
      list.appendChild(el("p", { class: "q", style: "margin-top:14px" }, `📋 다른 친구 웹앱 (${rest.length}개 · 리뷰가 적은 순) · 눌러서 리뷰 칸 열기`));
      rest.forEach((n) => { const b = el("button", { class: "btn" }, `${n}번 웹앱 (리뷰 ${cnt(n)})`); b.onclick = () => { picks.push(n); paint(); }; list.appendChild(b); });
    }
  };
  loadMine(ctx).then((m) => { mine = (m && m.data && m.data.r) || {}; paint(); });
  const u1 = onSnapshot(respCol(def.from), (qs) => { links = {}; qs.forEach((d) => { const v = d.data().data || {}; const u = safeUrl(v.url); const c = typeof v.code === "string" && v.code ? v.code : ""; if (u || c) links[d.id] = { url: u || "", code: c }; }); paint(); });
  const u2 = onSnapshot(respCol(ctx.id), (qs) => { docs = qs.docs.map((d) => d.data()); paint(); });
  return () => { u1(); u2(); };
};

// ---------- 웹앱 안에서 바로 HTML 고치기 ----------
// 학생이 쓴 코드는 항상 sandbox iframe(스크립트만 허용, 같은 출처 아님)에서만 실행합니다.
const SANDBOX = "allow-scripts allow-forms allow-modals allow-pointer-lock";
// 새 탭으로 열기: 바깥 페이지는 스크립트 없는 껍데기, 학생 코드는 그 안의 sandbox iframe에서만 실행됩니다.
export function openCodeTab(code, title) {
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title || "친구 웹앱")}</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%;display:block}</style><iframe sandbox="${SANDBOX}" srcdoc="${esc(code)}"></iframe>`;
  const u = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  window.open(u, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export function codeFrame(code, cls) {
  const f = el("iframe", { class: cls || "cframe", sandbox: SANDBOX, title: "미리보기" });
  f.srcdoc = code || "";
  return f;
}
// ---------- 친구 결과물 크게 보기 (이전/다음 넘기기) ----------
// list: [{no, data:{code|img, txt}}]. 코드는 sandbox iframe에서만 실행합니다.
export function openViewer(list, i) {
  if (!list.length) return;
  document.querySelector(".viewer")?.remove();
  const title = el("b", {}), txt = el("span", { class: "vtxt" }), stage = el("div", { class: "vstage" });
  const prev = el("button", { class: "vnav", type: "button", title: "이전 (←)" }, "◀");
  const next = el("button", { class: "vnav", type: "button", title: "다음 (→)" }, "▶");
  const close = el("button", { class: "btn ghost", type: "button" }, "✕ 닫기");
  const reload = el("button", { class: "btn ghost", type: "button" }, "↻ 다시 실행");
  const tab = el("button", { class: "btn ghost", type: "button" }, "새 탭에서 웹페이지로 ↗");
  tab.onclick = () => openCodeTab(list[i].data.code, `${list[i].no}번 친구`);
  const box = el("div", { class: "viewer" }, el("div", { class: "vbar" }, title, txt, tab, reload, close), el("div", { class: "vmain" }, prev, stage, next));
  const show = () => {
    i = (i + list.length) % list.length;
    const r = list[i];
    title.textContent = `${r.no}번 친구 (${i + 1}/${list.length})`;
    txt.textContent = r.data.txt || "";
    stage.innerHTML = "";
    if (r.render) { stage.appendChild(r.render()); reload.style.display = tab.style.display = "none"; }
    else if (typeof r.data.code === "string") { stage.appendChild(codeFrame(r.data.code, "cframe vframe")); reload.style.display = tab.style.display = ""; }
    else { stage.appendChild(el("img", { src: r.data.img, alt: `${r.no}번` })); reload.style.display = tab.style.display = "none"; }
  };
  const key = (e) => { if (e.key === "Escape") done(); else if (e.key === "ArrowLeft") { i--; show(); } else if (e.key === "ArrowRight") { i++; show(); } };
  const done = () => { box.remove(); document.removeEventListener("keydown", key); };
  prev.onclick = () => { i--; show(); }; next.onclick = () => { i++; show(); };
  close.onclick = done; reload.onclick = show;
  box.onclick = (e) => { if (e.target === box) done(); };
  document.addEventListener("keydown", key);
  document.body.appendChild(box);
  show();
}
function codeCard(list, idx, big) {
  const r = list[idx];
  const f = codeFrame(r.data.code, "cthumbf");
  f.tabIndex = -1;
  const thumb = el("button", { class: "cthumb" + (big ? " big" : ""), type: "button", title: "눌러서 크게 보기" }, f, el("span", { class: "chint" }, "🔍 눌러서 크게 보기"));
  thumb.onclick = () => openViewer(list, idx);
  return el("figure", { class: "cfig" }, thumb, el("figcaption", {}, `${r.no}번`, r.data.txt ? el("span", { class: "ftxt" }, r.data.txt) : null));
}
export function codeGallery(docs, big) {
  const list = docs.filter((r) => typeof r.data?.code === "string").sort((a, b) => a.no - b.no);
  if (!list.length) return el("p", { class: "muted" }, "아직 제출한 친구가 없어요.");
  return el("div", { class: "cgallery" + (big ? " big" : "") }, ...list.map((r, k) => codeCard(list, k, big)));
}
// 같은 내용이면 다시 그리지 않아서 보던 화면이 깜빡이지 않게 합니다.
function sigOf(docs) { return docs.map((r) => `${r.no}:${r.at?.seconds ?? r.at ?? ""}:${(r.data?.code || r.data?.img || "").length}`).sort().join("|"); }
R.code = (body, ctx, def) => {
  if (def.from) {
    const g = el("div", {});
    body.append(el("p", { class: "muted" }, "친구들이 제출한 화면이에요. 직접 눌러 볼 수도 있어요."), g);
    let sig = null;
    return onSnapshot(respCol(def.from), (qs) => { const ds = qs.docs.map((d) => d.data()); const s2 = sigOf(ds); if (s2 === sig) return; sig = s2; g.innerHTML = ""; g.appendChild(codeGallery(ds)); });
  }
  let unsub = () => {};
  const key = `alh-code-${ctx.id}`;
  const wrap = el("div", { class: "codewrap" });
  const ta = el("textarea", { class: "codeed", spellcheck: "false", rows: 16, disabled: !ctx.open() });
  const prev = codeFrame("", "cframe live");
  let starter = def.text || "";
  let timer = 0;
  const run = () => { prev.srcdoc = ta.value; try { localStorage.setItem(key, ta.value); } catch {} };
  ta.oninput = () => { clearTimeout(timer); timer = setTimeout(run, 400); };
  ta.onkeydown = (e) => { if (e.key === "Tab") { e.preventDefault(); const p = ta.selectionStart; ta.setRangeText("  ", p, ta.selectionEnd, "end"); ta.oninput(); } };
  const full = el("button", { class: "btn ghost", type: "button" }, "⛶ 크게 보기");
  full.onclick = () => { wrap.classList.toggle("full"); full.textContent = wrap.classList.contains("full") ? "✕ 작게 보기" : "⛶ 크게 보기"; };
  const reset = el("button", { class: "btn ghost", type: "button" }, "↺ 처음 코드로");
  reset.onclick = () => { if (confirm("고친 내용을 지우고 처음 코드로 돌릴까요?")) { ta.value = starter; run(); } };
  const tools = el("div", { class: "foot" }, full, reset, ...(def.links || []).map(([t, u]) => el("a", { class: "btn ghost", href: u, target: "_blank", rel: "noopener" }, t + " ↗")));
  wrap.append(tools, el("div", { class: "codepane" }, el("div", {}, el("p", { class: "q" }, "✏️ 코드 (고치면 바로 오른쪽·아래에 반영)"), ta), el("div", {}, el("p", { class: "q" }, "👀 미리보기"), prev)));
  body.appendChild(wrap);
  let txt = null;
  if (def.text2) { txt = el("input", { type: "text", maxlength: 200, disabled: !ctx.open(), placeholder: def.text2.ph || "" }); body.appendChild(el("div", { class: "item" }, el("p", { class: "q" }, def.text2.q), txt)); }
  const getStarter = def.file ? fetch(def.file).then((r) => r.text()) : Promise.resolve(def.fromPre ? (ctx.slide.pre || "") : starter);
  Promise.all([getStarter.catch(() => ""), loadMine(ctx)]).then(([st, mine]) => {
    starter = st;
    let draft = null; try { draft = localStorage.getItem(key); } catch {}
    ta.value = draft != null ? draft : (mine && mine.data && mine.data.code) || starter;
    if (txt) txt.value = (mine && mine.data && mine.data.txt) || "";
    run();
    body.appendChild(footer(ctx, "내 화면 제출", async () => {
      if (!ta.value.trim()) { toast("코드가 비어 있어요"); return false; }
      if (ta.value.length > 60000) { toast("코드가 너무 길어요"); return false; }
      const data = { code: ta.value };
      if (txt) data.txt = txt.value.trim();
      await save(ctx, data);
    }, !!mine));
    if (def.gallery) {
      const g = el("div", {});
      body.append(el("p", { class: "q", style: "margin-top:14px" }, (def.galleryTitle || "친구들의 화면") + " · 누르면 크게, ◀ ▶로 넘겨 보기"), g);
      let sig = null;
      unsub = onSnapshot(respCol(ctx.id), (qs) => { const ds = qs.docs.map((d) => d.data()).filter((r) => String(r.no) !== String(ctx.no)); const s2 = sigOf(ds); if (s2 === sig) return; sig = s2; g.innerHTML = ""; g.appendChild(codeGallery(ds)); });
    }
  });
  return () => { unsub(); clearTimeout(timer); };
};

// ---------- 게임 ----------
R.game = (body, ctx) => {
  const rec = el("p", { class: "good" }, "");
  const frame = el("iframe", { class: "game", src: "game/index.html", title: "급식왕 탈출" });
  const full = el("button", { class: "btn ghost" }, "크게 보기");
  full.onclick = () => frame.requestFullscreen && frame.requestFullscreen();
  body.append(el("div", { class: "foot" }, rec, full), frame);
  let best = null, plays = 0;
  loadMine(ctx).then((m) => { if (m && m.data) { best = m.data; plays = m.data.plays || 0; rec.textContent = `내 최고 기록: ${best.totalSec}초 (함정 ${best.traps}번)`; } });
  const on = async (e) => {
    if (e.source !== frame.contentWindow || !e.data || e.data.type !== "gupsikking-result") return;
    const r = e.data; plays++;
    const better = !best || r.totalSec < best.totalSec;
    const data = better ? { totalSec: r.totalSec, elapsedSec: r.elapsedSec, traps: r.traps, falls: r.falls || [], plays } : { ...best, plays };
    try { await save(ctx, data); best = data; rec.textContent = `내 최고 기록: ${best.totalSec}초 (함정 ${best.traps}번)` + (better ? " · 기록 저장 ✓" : ""); toast(better ? "기록 저장!" : "이전 기록이 더 좋아요"); }
    catch (err) { toast(errMsg(err)); }
  };
  window.addEventListener("message", on);
  return () => window.removeEventListener("message", on);
};

// ---------- 링크 · 복사 ----------
function linkRow(links) {
  return el("div", { class: "links" }, ...links.map(([t, u]) => el("a", { class: "btn", href: u, target: "_blank", rel: "noopener" }, t + " ↗")));
}
R.links = (body, ctx, def) => { body.appendChild(linkRow(def.links)); };
R.copy = (body, ctx, def) => {
  if (def && def.texts) {
    // 여러 프롬프트를 골라 복사 (예: A안·B안)
    def.texts.forEach(([label, t], i) => body.appendChild(el("details", { class: "nlm", open: i === 0 }, el("summary", {}, label), el("pre", { class: "copybox" }, t),
      el("div", { class: "foot" }, el("button", { class: "btn primary", onclick: () => copyText(t) }, "복사하기")))));
    if (def.links) body.appendChild(linkRow(def.links));
    if (def.info) body.appendChild(el("details", { class: "nlm" }, el("summary", {}, def.info[0]), el("p", { style: "white-space:pre-line;margin:8px 0 0;line-height:1.6" }, def.info[1])));
    return;
  }
  const links = (def && def.links) || [["Gemini 열기", "https://gemini.google.com"]];
  let text = (def && def.text) || ctx.slide.pre || "";
  const box = el("pre", { class: "copybox" + (def && def.file ? " tall" : "") }, def && def.file ? "불러오는 중…" : text);
  const btn = el("button", { class: "btn primary", onclick: () => copyText(text) }, def && def.file ? "코드 전체 복사" : "복사하기");
  body.append(box, el("div", { class: "foot" }, btn, ...links.map(([t, u]) => el("a", { class: "btn ghost", href: u, target: "_blank", rel: "noopener" }, t + " ↗"))));
  if (def && def.file) fetch(def.file).then((r) => r.text()).then((t) => { text = t; box.textContent = t; }).catch(() => { box.textContent = "코드를 불러오지 못했어요. 새로고침해 주세요."; });
};


// =================== 3일차 ===================

// ---------- 어제 만든 웹앱 다시 보기 (다른 일차의 제출물 + 리뷰) ----------
// def.fromDay, def.from(링크 제출 활동), def.reviews(리뷰 활동)
async function loadShowcase(def) {
  const [a, b] = await Promise.all([getDocs(respColAt(def.fromDay, def.from)), def.reviews ? getDocs(respColAt(def.fromDay, def.reviews)) : Promise.resolve({ docs: [] })]);
  return { apps: a.docs.map((d) => d.data()).filter((r) => r.data && (safeUrl(r.data.url) || r.data.code)), revs: b.docs.map((d) => d.data()) };
}
export function showcaseNode(def, apps, revs, me, big) {
  const emo = (ACT2REVIEW(def) || {}).emojis || ["👍", "😍", "🤩", "💡", "😂", "🔧"];
  const codes = apps.filter((r) => typeof r.data.code === "string" && r.data.code);
  const sorted = apps.slice().sort((x, y) => (String(y.no) === String(me)) - (String(x.no) === String(me)) || x.no - y.no);
  return el("div", { class: "fwall" + (big ? " big" : "") }, ...sorted.map((r) => {
    const got = reviewsFor(revs, r.no);
    const k = codes.indexOf(r);
    return el("div", { class: "fcard scard" + (String(r.no) === String(me) ? " mine" : "") },
      el("b", {}, String(r.no) === String(me) ? `내 웹앱 (${r.no}번)` : `${r.no}번 웹앱`), el("small", {}, `리뷰 ${got.length}개`),
      el("div", { class: "foot" }, ...appOpenBtns(r, k >= 0 ? codes : null, k)),
      reviewSummary({ emojis: emo }, got),
      ...got.slice(0, big ? 3 : 2).map((x) => el("p", {}, x.good ? "👍 " + x.good : "", x.fix ? el("span", { class: "muted" }, " 🔧 " + x.fix) : null)));
  }));
}
function ACT2REVIEW(def) { return ALL_ACTS[def.fromDay] && ALL_ACTS[def.fromDay][def.reviews]; }
R.showcase = (body, ctx, def) => {
  const wait = el("p", { class: "muted" }, "어제 웹앱을 불러오는 중…");
  body.append(el("p", { class: "muted" }, def.text || ""), wait);
  loadShowcase(def).then(({ apps, revs }) => {
    wait.remove();
    if (!apps.length) { body.appendChild(el("p", { class: "muted" }, "어제 제출된 웹앱이 없어요.")); return; }
    body.appendChild(showcaseNode(def, apps, revs, ctx.no));
  }).catch(() => { wait.textContent = "불러오지 못했어요. 새로고침해 주세요."; });
};

// ---------- 인증키 공개형 프롬프트 ----------
// def.text: 프롬프트 (def.slot 자리에 키가 들어감). 선생님이 관리 화면에서 키를 공개하면 나타납니다.
R.keyprompt = (body, ctx, def) => {
  const slot = def.slot || "여기에_인증키_붙여넣기";
  const key = ctx.keyVal ? ctx.keyVal() : "";
  const ta = el("textarea", { class: "codeed", rows: 14, spellcheck: "false" });
  let draft = null; const sk = `alh-kp-${ctx.id}`;
  try { draft = localStorage.getItem(sk); } catch {}
  ta.value = draft || def.text || ctx.slide.pre || "";
  ta.oninput = () => { try { localStorage.setItem(sk, ta.value); } catch {} };
  const kbox = key
    ? el("div", { class: "keybox open" }, el("span", {}, "🔑 인증키"), el("code", {}, key),
        el("button", { class: "btn", type: "button", onclick: () => copyText(key) }, "키 복사"),
        el("button", { class: "btn primary", type: "button", onclick: () => {
          if (!ta.value.includes(slot)) { toast("프롬프트에서 '" + slot + "' 자리를 찾지 못했어요. 직접 붙여 넣어 주세요"); return; }
          ta.value = ta.value.split(slot).join(key); ta.oninput(); toast("프롬프트에 키를 넣었어요!");
        } }, "프롬프트에 키 넣기"))
    : el("div", { class: "keybox" }, el("span", {}, "🔒 인증키"), el("code", {}, "선생님이 공개하면 여기에 나타나요"));
  const reset = el("button", { class: "btn ghost", type: "button", onclick: () => { if (confirm("고친 내용을 지우고 처음 프롬프트로 돌릴까요?")) { ta.value = def.text || ctx.slide.pre || ""; ta.oninput(); } } }, "↺ 처음 프롬프트로");
  body.append(kbox, el("p", { class: "q" }, def.label || "① 프롬프트를 읽어 보고 ② 키를 넣고 ③ 디자인 부분을 내 마음대로 고쳐요"), ta,
    el("div", { class: "foot" }, el("button", { class: "btn primary", type: "button", onclick: () => copyText(ta.value) }, "프롬프트 복사"), reset,
      ...(def.links || [["Gemini 열기", "https://gemini.google.com"]]).map(([t, u]) => el("a", { class: "btn ghost", href: u, target: "_blank", rel: "noopener" }, t + " ↗"))));
  if (def.note) body.appendChild(el("p", { class: "muted" }, def.note));
};

// ---------- 발표 자료 만들기 ----------
const PITCH_F = [
  ["name", "웹앱 이름", "예: 우리 학교 오늘"],
  ["intent", "기획 의도 (어떤 문제를, 누구를 위해)", "예: 급식과 시간표를 따로 찾기 귀찮은 우리 반 친구들을 위해", true],
  ["flow", "데이터 흐름 (입력 → 받아오는 데이터 → 저장 → 보여 주는 것)", "예: 학교 이름 입력 → NEIS API로 급식 → 시트에 좋아요 저장 → 인기 메뉴 순위", true],
  ["review", "리뷰를 반영해 고친 부분", "예: '글씨가 작다'는 리뷰를 보고 메뉴 글씨를 키웠다", true],
  ["next", "나중에 더 고치고 싶은 부분", "예: 알레르기 알림을 휴대폰으로 받기", true],
  ["feel", "만들면서 느낀 점", "예: 데이터를 연결하니 진짜 쓰는 앱이 된 느낌", true]
];
export function pitchCard(no, d, big) {
  const blk = (k, t) => el("div", { class: "pk-" + k }, el("p", { class: "pl" }, t), el("p", { class: "pt" }, d[k] || "…"));
  return el("div", { class: "pitch" + (big ? " big" : "") },
    el("div", { class: "phead" }, el("span", { class: "pno" }, `${no}번`), el("h2", {}, d.name || "내 웹앱 이름"), safeUrl(d.url) ? el("a", { href: safeUrl(d.url), target: "_blank", rel: "noopener" }, "웹앱 열기 ↗") : null),
    el("div", { class: "pgrid" }, blk("intent", "🎯 기획 의도"), blk("flow", "🔄 데이터 흐름"), blk("review", "💬 리뷰 반영"), blk("next", "🔧 다음에 고칠 점"), blk("feel", "💡 느낀 점")));
}
function pitchSource(no, d) {
  return `# ${d.name || "내 웹앱"} 발표 자료 (${no}번)\n\n## 기획 의도\n${d.intent || ""}\n\n## 데이터 흐름\n${d.flow || ""}\n\n## 리뷰를 반영해 고친 부분\n${d.review || ""}\n\n## 나중에 고치고 싶은 부분\n${d.next || ""}\n\n## 만들면서 느낀 점\n${d.feel || ""}\n`;
}
function pitchPrompt(d) {
  return `업로드한 소스로 중학생이 1분 동안 발표할 인포그래픽을 만들어 줘.\n- 제목: ${d.name || "내 웹앱"}\n- 다섯 칸: 기획 의도 → 데이터 흐름 → 리뷰 반영 → 다음에 고칠 점 → 느낀 점\n- 데이터 흐름은 화살표 그림(입력 → 받아오는 데이터 → 저장 → 보여 주는 것)으로\n- 글은 짧게, 칸마다 그림 아이콘 하나\n- 소스에 없는 내용, 사람 이름, 개인정보는 넣지 마\n- 밝고 귀여운 색, 세로 방향, 한국어`;
}
R.pitch = (body, ctx, def) => {
  const wait = el("p", { class: "muted" }, "불러오는 중…");
  body.appendChild(wait);
  const one = (a) => a ? getDoc(respRef(a, ctx.no)).then((s) => (s.exists() ? s.data() : null)).catch(() => null) : null;
  Promise.all([loadMine(ctx), one(def.flowFrom), one(def.linkFrom), one(def.fixFrom)]).then(([mine, flow, link, fix]) => {
    wait.remove();
    const d = Object.assign({}, (mine && mine.data) || {});
    const fd = (flow && flow.data) || {};
    if (!d.flow && (fd.input || fd.ext || fd.save)) d.flow = [fd.input, fd.ext, fd.save, fd.use].filter(Boolean).join(" → ");
    if (!d.url && link && link.data && safeUrl(link.data.url)) d.url = link.data.url;
    const xd = (fix && fix.data) || {};
    if (!d.review && (xd.got || xd.fix)) d.review = [xd.got && `리뷰: ${xd.got}`, xd.fix && `고친 점: ${xd.fix}`].filter(Boolean).join(" → ");
    const prev = el("div", { class: "pwrap" });
    const paint = () => { prev.innerHTML = ""; prev.appendChild(pitchCard(ctx.no, d)); };
    const inputs = PITCH_F.map(([k, q, ph, long]) => {
      const i = long ? el("textarea", { rows: 2, maxlength: 400, disabled: !ctx.open(), placeholder: ph }) : el("input", { type: "text", maxlength: 60, disabled: !ctx.open(), placeholder: ph });
      i.value = d[k] || ""; i.oninput = () => { d[k] = i.value; paint(); };
      return el("div", { class: "item" }, el("p", { class: "q" }, q), i);
    });
    const url = el("input", { type: "url", maxlength: 600, disabled: !ctx.open(), placeholder: "웹앱 링크 (제출한 링크가 있으면 자동으로 들어가요)" });
    url.value = d.url || ""; url.oninput = () => { d.url = url.value.trim(); paint(); };
    paint();
    body.append(el("p", { class: "q" }, "👀 내 발표 슬라이드 미리보기 (칸을 고치면 바로 바뀌어요)"), prev, ...inputs, el("div", { class: "item" }, el("p", { class: "q" }, "웹앱 링크 (선택)"), url));
    body.appendChild(footer(ctx, "발표 자료 저장", async () => {
      const data = {}; for (const [k] of PITCH_F) if ((d[k] || "").trim()) data[k] = d[k].trim().slice(0, 400);
      if (!data.name || !data.intent) { toast("웹앱 이름과 기획 의도는 꼭 채워 주세요"); return false; }
      const u = safeUrl(d.url || ""); if (u) data.url = u;
      await save(ctx, data);
    }, !!mine));
    const src = el("details", { class: "nlm" }, el("summary", {}, "📒 (선택) NotebookLM 인포그래픽으로 만들기"),
      el("ol", { class: "muted" }, el("li", {}, "아래 '소스 복사' → NotebookLM 새 노트북 → 소스 추가 → 복사한 텍스트 붙여 넣기"), el("li", {}, "스튜디오 → 인포그래픽 → 맞춤설정에 '프롬프트 복사' 내용 붙여 넣기"), el("li", {}, "만든 인포그래픽을 다운로드해서 다음 슬라이드에 올리기")),
      el("div", { class: "foot" }, el("button", { class: "btn primary", type: "button", onclick: () => copyText(pitchSource(ctx.no, d)) }, "소스 복사"),
        el("button", { class: "btn", type: "button", onclick: () => copyText(pitchPrompt(d)) }, "인포그래픽 프롬프트 복사"),
        el("a", { class: "btn ghost", href: "https://notebooklm.google.com", target: "_blank", rel: "noopener" }, "NotebookLM 열기 ↗")));
    body.appendChild(src);
  });
};
export function pitchGallery(docs) {
  const list = docs.filter((r) => r.data && r.data.name).sort((a, b) => a.no - b.no);
  if (!list.length) return el("p", { class: "muted" }, "아직 저장한 발표 자료가 없어요.");
  const vl = list.map((r) => ({ no: r.no, data: { txt: r.data.name }, render: () => pitchCard(r.no, r.data, true) }));
  return el("div", { class: "pgal" }, ...list.map((r, k) => { const c = el("button", { class: "pthumb", type: "button", title: "눌러서 크게 보기" }, pitchCard(r.no, r.data)); c.onclick = () => openViewer(vl, k); return c; }));
}

// ---------- 3일 성실상 ----------
// 일차별 응답 활동마다 제출하면 1점, 리뷰·친구 설문 응답은 한 건에 1점 (각 활동 최대 5점)
let _awards = null;
export function computeAwards() {
  if (_awards) return _awards;
  _awards = (async () => {
    const tot = {};
    const add = (no, day, v) => { if (!/^\d+$/.test(String(no))) return; const t = (tot[no] = tot[no] || { no: String(no), total: 0, day1: 0, day2: 0, day3: 0 }); t.total += v; t[day] += v; };
    for (const [day, acts] of Object.entries(ALL_ACTS)) {
      const ids = Object.keys(acts).filter((id) => !NO_RESP.includes(acts[id].type) && !acts[id].noScore);
      const snaps = await Promise.all(ids.map((id) => getDocs(respColAt(day, id)).catch(() => ({ docs: [] }))));
      snaps.forEach((qs, i) => {
        const def = acts[ids[i]];
        qs.docs.forEach((s) => {
          const r = s.data(); const no = r.no || s.id;
          if (def.type === "review") add(no, day, Math.min(5, Object.keys((r.data && r.data.r) || {}).length));
          else if (def.type === "answer") add(no, day, Math.min(5, ((r.data && r.data.done) || []).length));
          else if (def.type === "makequiz" && r.solve) add(no, day, 1 + Math.min(4, Object.keys(r.solve).length));
          else if (r.data) add(no, day, 1);
        });
      });
    }
    return Object.values(tot).sort((a, b) => b.total - a.total || a.no - b.no);
  })();
  setTimeout(() => (_awards = null), 60000);
  return _awards;
}
const topN = (rows, key, n) => {
  const pool = rows.filter((r) => r[key] > 0).sort((x, y) => y[key] - x[key] || x.no - y.no);
  if (!pool.length) return [];
  const cut = pool[Math.min(n, pool.length) - 1][key];
  return pool.filter((r) => r[key] >= cut);
};
const medal = (i) => ["🥇", "🥈", "🥉"][i] || "🏅";
function awardCards(win, key, unit) {
  return el("div", { class: "awards" }, ...win.map((r) => el("div", { class: "award" }, el("span", { class: "md" }, medal(win.findIndex((x) => x[key] === r[key]))), el("b", {}, `${r.no}번`),
    el("span", {}, `${r[key]}${unit}`), el("small", {}, `1일차 ${r.day1} · 2일차 ${r.day2} · 3일차 ${r.day3}`))));
}
// stage 1: 오늘 열심히 3명 → 2: 카훗 1명 → 3: 3일 합산 2명 (앞에서 받은 학생 제외)
export function awardsNode(rows, stage, kahootNo, opt = {}) {
  const box = el("div", { class: "awstages" });
  if (opt.fake) box.append(el("h3", { class: "awh" }, "🚨 역대급 가짜뉴스 대회 상"), opt.fake.length ? el("div", { class: "awards" }, ...opt.fake.map((f, i) => el("div", { class: "award" },
    el("span", { class: "md" }, medal(opt.fake.findIndex((x) => x.n === f.n))), el("b", {}, `${f.no}번`), el("span", {}, `${f.n}표`), el("small", {}, f.title || "")))) : el("p", { class: "muted" }, "아직 투표가 없어요."));
  if (!stage) return box;
  if (opt.kahootOnly) {
    const k = kahootNo ? String(kahootNo) : "";
    box.append(el("h3", { class: "awh" }, "🎯 카훗 최다 정답 상 (1명)"),
      k ? el("div", { class: "awards" }, el("div", { class: "award" }, el("span", { class: "md" }, "🎯"), el("b", {}, `${k}번`), el("span", {}, "카훗 1등"))) : el("p", { class: "muted" }, "선생님이 번호를 입력하면 나와요."));
    return box;
  }
  const fx = opt.fixedToday;
  const today = fx ? fx.map(([no, v]) => Object.assign({ no: String(no), day1: 0, day2: 0, day3: 0 }, rows.find((r) => r.no === String(no)) || {}, { day3: v })) : topN(rows, "day3", 3);
  const used = new Set(today.map((r) => r.no));
  const k = kahootNo ? String(kahootNo) : "";
  if (k) used.add(k);
  if (stage >= 1) box.append(el("h3", { class: "awh" }, "🔥 오늘 열심히 상 (3위까지, 동점 포함)"), today.length ? awardCards(today, "day3", "점") : el("p", { class: "muted" }, "아직 오늘 기록이 없어요."));
  if (stage >= 2 && !opt.noKahoot) box.append(el("h3", { class: "awh" }, "🎯 카훗 최다 정답 상 (1명)"),
    k ? el("div", { class: "awards" }, el("div", { class: "award" }, el("span", { class: "md" }, "🎯"), el("b", {}, `${k}번`), el("span", {}, "카훗 1등"))) : el("p", { class: "muted" }, "카훗이 끝나면 선생님이 입력해요."));
  if (stage >= 3) {
    const tot = topN(rows.filter((r) => !used.has(r.no)), "total", 2);
    box.append(el("h3", { class: "awh" }, "🏆 3일 성실상 (2명)"), tot.length ? awardCards(tot, "total", "점") : el("p", { class: "muted" }, "기록이 없어요."),
      el("p", { class: "muted", style: "font-size:18px" }, "앞에서 상을 받은 친구는 빼고 셌어요."));
  }
  return box;
}
R.awards = (body, ctx) => {
  body.appendChild(el("p", { class: "muted center" }, ctx.revealed() ? "🏆 큰 화면에서 수상자를 확인해요! 3일 동안 정말 수고했어요." : "🥁 선생님이 곧 발표해요. 큰 화면을 봐 주세요!"));
};
