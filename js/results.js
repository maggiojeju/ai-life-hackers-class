// 대시보드와 관리 화면이 함께 쓰는 실시간 결과 그리기
import { el, safeUrl, isCorrect } from "./ui.js";
import { ACT, TECH, DATACARDS } from "./deck.js";
import { drawBars, postNode, dataCardNode, figNode, figList, formCard, cloudNode, reviewsFor, reviewSummary, codeGallery, linkGallery, showcaseNode, pitchGallery, computeAwards, awardsNode, fakeNode } from "./activities.js";
import { getDocs, respColAt } from "./fb.js";
import { SESSION_ID } from "./config.js";

export const CATS = SESSION_ID === "day1" ? [
  ["search", "🔎 검색왕"], ["quiz", "🧠 퀴즈왕"], ["fact", "🕵️ 팩트체커"], ["trick", "🎭 속임수 장인"], ["lunch", "🍱 급식왕"]
] : [["quiz", "🧠 퀴즈왕"], ["make", "🛠️ 제출왕"]];

const _show = {};
// docs: [{id, ...data}] 형태의 응답 목록
export function drawResults(host, id, docs, ctx) {
  const def = ACT[id];
  host.innerHTML = "";
  if (!def) return;
  const total = ctx.total || 0;
  const head = el("div", {}, el("h2", {}, def.title));
  host.appendChild(head);
  const n = docs.filter((d) => d.data || d.solve).length;
  if (!["links", "copy", "datacards", "showcase", "keyprompt", "awards"].includes(def.type)) head.appendChild(el("p", { class: "big" }, `${n}`, el("small", { style: "font-size:24px;color:#5A6476" }, total ? ` / ${total}명 제출` : "명 제출")));
  const rev = ctx.revealed;
  const T = def.type;
  if ((T === "quiz" || T === "vote" || T === "fakevote") && !rev && !ctx.peek) {
    host.appendChild(el("p", { style: "font-size:22px;color:#5A6476" }, "선생님이 공개하면 결과가 나와요"));
    return;
  }
  if (T === "extsurvey") {
    head.appendChild(el("p", { style: "font-size:22px;color:#5A6476" }, "설문 완료 버튼을 누른 학생 수예요."));
  } else if (T === "survey") {
    def.items.forEach((it) => {
      host.appendChild(el("h3", {}, it.q));
      if (it.kind === "radio" || it.kind === "check") drawBars(host.appendChild(el("div", { class: "bars" })), it.opts, docs.map((d) => d.data?.[it.id]));
      else if (it.kind === "scale") {
        const vals = docs.map((d) => d.data?.[it.id]).filter((v) => v != null);
        const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "-";
        host.appendChild(el("p", { class: "big" }, `평균 ${avg}`, el("small", { style: "font-size:20px" }, ` / ${it.max}`)));
      } else if (it.kind === "text") {
        host.appendChild(el("div", { class: "choices" }, ...docs.map((d) => d.data?.[it.id]).filter(Boolean).map((w) => el("span", { class: "choice" }, w))));
      }
    });
  } else if (T === "quiz") {
    def.items.forEach((it) => {
      const vals = docs.map((d) => d.data?.[it.id]).filter((v) => v != null);
      const okN = vals.filter((v) => isCorrect(it, v)).length;
      host.appendChild(el("h3", {}, it.q, rev && it.answer != null && vals.length ? el("span", { class: "chip live", style: "margin-left:8px" }, `정답률 ${Math.round((okN / vals.length) * 100)}%`) : null));
      const ans = rev && it.answer != null ? (Array.isArray(it.answer) ? it.answer : [it.answer]) : null;
      drawBars(host.appendChild(el("div", { class: "bars" })), it.opts, vals, ans);
    });
  } else if (T === "vote") {
    drawBars(host.appendChild(el("div", { class: "bars" })), def.opts, docs.map((d) => d.data?.v));
  } else if (T === "search") {
    def.items.forEach((it) => {
      const a = docs.filter((d) => d.data?.[it.id]);
      const ok = docs.filter((d) => d.marks?.[it.id]).length;
      host.appendChild(el("div", { class: "rowcard foot" }, el("b", {}, it.q), el("span", {}, `제출 ${a.length}명`), rev ? el("span", { class: "good" }, `정답 ${ok}명`) : null));
    });
  } else if (T === "makequiz") {
    const ph = ctx.phase || "make";
    if (ph === "make") drawBars(host.appendChild(el("div", { class: "bars" })), def.types, docs.map((d) => (d.data ? def.types.indexOf(d.data.type) : null)));
    else {
      const solved = docs.reduce((s, d) => s + Object.keys(d.solve || {}).length, 0);
      host.appendChild(el("p", { style: "font-size:24px" }, `푼 문제 ${solved}개`));
    }
  } else if (T === "post") {
    host.appendChild(el("div", { class: "posts" }, ...docs.filter((d) => d.data).map((d) => postNode(d.data))));
  } else if (T === "hunt") {
    const answers = ctx.assign?.answers;
    if (answers) {
      Object.entries(answers).forEach(([no, a]) => {
        const tries = docs.map((d) => d.data?.[no]).filter(Boolean);
        const hit = tries.filter((t) => t.tech.some((x) => a.tech.includes(x))).length;
        host.appendChild(el("div", { class: "rowcard foot" }, el("b", {}, `${no}번 게시물`), el("span", {}, a.tech.map((i) => TECH[i]).join(" · ")), el("span", { class: hit ? "good" : "bad" }, `${hit}/${tries.length}명 맞힘`)));
      });
    }
  } else if (T === "fakepost") {
    host.appendChild(el("div", { class: "posts" }, ...docs.filter((d) => d.data).sort((a, b) => a.no - b.no).map((d) => fakeNode(d.no || d.id, d.data))));
  } else if (T === "fakevote") {
    const cnt = {}; docs.forEach((d) => { const p = d.data && d.data.pick; if (p) cnt[p] = (cnt[p] || 0) + 1; });
    const tok = (host._tok = (host._tok || 0) + 1);
    getDocs(respColAt(SESSION_ID, def.from)).then((qs) => {
      if (host._tok !== tok) return;
      const rows = qs.docs.map((x) => x.data()).filter((r) => r.data).map((r) => ({ r, n: cnt[String(r.no)] || 0 })).sort((a, b) => b.n - a.n || a.r.no - b.r.no);
      const medal = (i) => ["🥇", "🥈", "🥉"][i] || "";
      host.appendChild(el("div", { class: "posts" }, ...rows.map(({ r, n }, i) => fakeNode(r.no, r.data, el("b", { style: "margin-left:auto;font-size:20px" }, `${n ? medal(i) : ""} ${n}표`)))));
    });
  } else if (T === "link") {
    host.appendChild(el("div", { class: "gallery" }, ...linkGallery(docs)));
    if (def.reviewAs) {
      const tok = (host._tok = (host._tok || 0) + 1);
      getDocs(respColAt(SESSION_ID, def.reviewAs)).then((qs) => {
        if (host._tok !== tok) return;
        const rd = qs.docs.map((x) => x.data());
        const rows = docs.filter((d) => d.data).map((d) => ({ no: String(d.no || d.id), got: reviewsFor(rd, d.no || d.id) })).sort((a, b) => a.no - b.no);
        host.appendChild(el("h3", {}, `💌 친구 리뷰 (모두 ${rd.reduce((n, r) => n + Object.keys((r.data && r.data.r) || {}).length, 0)}개)`));
        host.appendChild(el("div", { class: "posts" }, ...rows.map((x) => el("div", { class: "post" }, el("b", {}, `${x.no}번 앱 · 리뷰 ${x.got.length}개`),
          ...x.got.slice(0, 4).map((g) => el("p", { class: "pbody" }, `${(g.e || []).join("")} ${g.good || ""}${g.fix ? " / 🔧 " + g.fix : ""}`))))));
      });
    }
  } else if (T === "image") {
    host.appendChild(el("div", { class: "pgallery" }, ...figList(docs)));
  } else if (T === "form") {
    host.appendChild(el("div", { class: "fwall big" }, ...docs.filter((d) => d.data).sort((a, b) => a.no - b.no).map((d) => formCard(def, d))));
  } else if (T === "code") {
    if (!def.from) host.appendChild(codeGallery(docs, true));
  } else if (T === "review") {
    const owners = [...new Set(docs.flatMap((d) => Object.keys(d.data?.r || {})))].sort((a, b) => a - b);
    host.appendChild(el("div", { class: "fwall big" }, ...owners.map((n) => { const got = reviewsFor(docs, n); return el("div", { class: "fcard" }, el("b", {}, `${n}번 웹앱 · 리뷰 ${got.length}`), reviewSummary(def, got), ...got.slice(0, 4).map((x) => el("p", {}, x.good ? "👍 " + x.good : "", x.fix ? el("span", { class: "muted" }, " 🔧 " + x.fix) : null))); })));
  } else if (T === "words") {
    host.appendChild(cloudNode(docs, true));
  } else if (T === "answer") {
    const cnt = {};
    docs.forEach((d) => (d.data?.done || []).forEach((x) => (cnt[x] = (cnt[x] || 0) + 1)));
    const done = Object.values(cnt).reduce((a, b) => a + b, 0);
    host.appendChild(el("p", { style: "font-size:24px" }, `친구 설문 응답 ${done}건`));
  } else if (T === "game") {
    const rows = docs.filter((d) => d.data?.totalSec != null).sort((a, b) => a.data.totalSec - b.data.totalSec);
    const avgT = rows.length ? (rows.reduce((s, d) => s + d.data.traps, 0) / rows.length).toFixed(1) : "-";
    host.appendChild(el("p", { style: "font-size:24px" }, `평균 함정 ${avgT}번`));
    host.appendChild(el("ol", { style: "font-size:26px" }, ...rows.slice(0, 5).map((d) => el("li", {}, `${d.no}번 · ${d.data.totalSec}초 (함정 ${d.data.traps})`))));
  } else if (T === "datacards") {
    host.appendChild(el("div", { class: "dgrid" }, ...DATACARDS.map((c) => dataCardNode(c, false))));
  } else if (T === "showcase") {
    const tok = (host._tok = (host._tok || 0) + 1);
    const go = (v) => { if (host._tok === tok) host.appendChild(showcaseNode(def, v.apps, v.revs, null, true)); };
    if (_show[def.from]) go(_show[def.from]);
    else Promise.all([getDocs(respColAt(def.fromDay, def.from)), getDocs(respColAt(def.fromDay, def.reviews))]).then(([a, b]) => {
      _show[def.from] = { apps: a.docs.map((d) => d.data()).filter((r) => r.data && (safeUrl(r.data.url) || r.data.code)), revs: b.docs.map((d) => d.data()) };
      go(_show[def.from]);
    });
  } else if (T === "pitch") {
    host.appendChild(pitchGallery(docs));
  } else if (T === "awards") {
    const stage = def.fakeOnly ? 0 : ctx.peek ? 3 : Number(ctx.phase) || 0;
    const fakeOn = (ctx.peek || rev) && !!def.fakeFrom;
    if (!stage && !fakeOn) { host.appendChild(el("p", { style: "font-size:30px;color:#5A6476" }, "🥁 두구두구… 선생님이 곧 공개해요")); return; }
    head.appendChild(el("p", { style: "font-size:20px;color:#5A6476" }, "웹앱에 낸 활동 수로 셌어요 (가짜뉴스 대회는 따로 시상)"));
    const tok = (host._tok = (host._tok || 0) + 1);
    const fakeP = fakeOn && def.fakeFrom ? Promise.all([getDocs(respColAt(SESSION_ID, def.fakeFrom)), getDocs(respColAt(SESSION_ID, def.fakeVote))]).then(([pq, vq]) => {
      const cnt = {}; vq.docs.forEach((x) => { const p = x.data().data?.pick; if (p) cnt[p] = (cnt[p] || 0) + 1; });
      const rows = pq.docs.map((x) => x.data()).filter((r) => r.data).map((r) => ({ no: String(r.no), n: cnt[String(r.no)] || 0, title: r.data.title })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n);
      if (!rows.length) return [];
      const cut = rows[Math.min(def.fakeCount || 1, rows.length) - 1].n; return rows.filter((r) => r.n >= cut);
    }) : Promise.resolve(null);
    Promise.all([stage && !def.kahootOnly ? computeAwards() : Promise.resolve([]), fakeP]).then(([rows, fake]) => { if (host._tok === tok) host.appendChild(awardsNode(rows, stage, ctx.kahoot, { fixedToday: def.fixedToday, fake, kahootOnly: def.kahootOnly, noKahoot: def.noKahoot })); });
  } else if (T === "links") {
    host.appendChild(el("div", { class: "links" }, ...def.links.map(([t, u]) => el("p", { style: "font-size:28px;font-weight:900;margin:6px 0" }, t + " · " + u.replace(/^https:\/\/(www\.)?/, "")))));
  }
}

export function drawScoreboard(host, scores) {
  host.innerHTML = "";
  host.appendChild(el("h1", {}, "🏆 점수판"));
  const grid = el("div", { class: "sb" });
  CATS.forEach(([k, label]) => {
    let rows = scores.filter((s) => s[k] != null && (k === "lunch" ? s[k] > 0 : s[k] > 0));
    rows.sort((a, b) => (k === "lunch" ? a[k] - b[k] : b[k] - a[k]));
    grid.appendChild(el("div", { class: "cat" }, el("h3", {}, label),
      rows.length ? el("ol", {}, ...rows.slice(0, 5).map((s) => el("li", {}, `${s.no}번`, el("b", {}, k === "lunch" ? `${s[k]}초` : `${s[k]}점`)))) : el("p", {}, "아직 기록 없음")));
  });
  host.appendChild(grid);
}

export function drawParticipation(host, id, docs, nos) {
  host.innerHTML = "";
  const def = ACT[id];
  host.appendChild(el("h1", {}, def ? `✅ 제출 현황 · ${def.title}` : "✅ 제출 현황"));
  const got = new Set(docs.filter((d) => d.data || d.solve).map((d) => String(d.no)));
  host.appendChild(el("p", { style: "font-size:24px" }, `${got.size} / ${nos.length}명`));
  host.appendChild(el("div", { class: "part" }, ...nos.map((n) => el("div", { class: got.has(String(n)) ? "ok" : "" }, String(n)))));
}
