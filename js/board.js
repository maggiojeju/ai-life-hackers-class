import { configured, db, anon, doc, onSnapshot, sessRef, respCol, assignRef, scoreCol, rosterRef, SESSION_ID } from "./fb.js";
import { loadDeck, ACT, RESPONDS, SHOWS } from "./deck.js";
import { SlideView } from "./slide-view.js";
import { daySwitch } from "./dayswitch.js";
import { drawResults, drawScoreboard, drawParticipation } from "./results.js";
import { $, el } from "./ui.js";

const S = { sess: { current: 0 }, mode: "auto", teacherMode: null, docs: [], actId: null, unsub: () => {}, assign: null, unA: () => {}, scores: [], nos: [] };

async function main() {
  if (!configured) { document.body.appendChild(el("p", { style: "padding:40px" }, "Firebase 설정 전입니다.")); return; }
  const [deck] = await Promise.all([loadDeck(), anon()]);
  S.deck = deck;
  $("#bpos").after(daySwitch());
  S.sv = new SlideView($("#bslide"));
  onSnapshot(sessRef(), (s) => {
    S.sess = s.exists() ? s.data() : { current: 0 };
    const bv = S.sess.boardView;
    if (bv && bv.t !== S.teacherMode) { S.teacherMode = bv.t; S.mode = bv.mode; }
    follow();
  });
  onSnapshot(rosterRef(), (s) => { S.nos = s.exists() ? s.data().nos || [] : []; draw(); }, () => {});
  onSnapshot(scoreCol(), (qs) => { S.scores = qs.docs.map((d) => ({ no: d.id, ...d.data() })); draw(); }, () => {});
  document.querySelectorAll("[data-mode]").forEach((b) => (b.onclick = () => { S.mode = b.dataset.mode; draw(); }));
  $("#fs").onclick = () => document.documentElement.requestFullscreen?.();
}

function follow() {
  const slide = S.deck.slides[S.sess.current || 0];
  S.sv.show(S.deck.css, slide);
  $("#bpos").textContent = `${(S.sess.current || 0) + 1} / ${S.deck.slides.length}`;
  if (slide.id !== S.actId) {
    S.actId = slide.id; S.unsub(); S.unA(); S.docs = []; S.assign = null;
    if (RESPONDS(slide.id)) {
      S.unsub = onSnapshot(respCol(slide.id), (qs) => { S.docs = qs.docs.map((d) => ({ no: d.id, ...d.data() })); draw(); });
      S.unA = onSnapshot(assignRef(slide.id), (s) => { S.assign = s.exists() ? s.data() : null; draw(); }, () => {});
    } else { S.unsub = () => {}; S.unA = () => {}; }
  }
  draw();
}

function draw() {
  if (!S.deck) return;
  const id = S.actId, def = ACT[id];
  document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === S.mode));
  const main = $("#bmain"), res = $("#bres"), full = $("#bfull");
  const showRes = S.mode === "res" || (S.mode === "auto" && def && SHOWS(id));
  if (S.mode === "scores" || S.mode === "part") {
    main.hidden = true; full.hidden = false;
    if (S.mode === "scores") drawScoreboard(full, S.scores);
    else drawParticipation(full, id, S.docs, S.nos);
    return;
  }
  main.hidden = false; full.hidden = true;
  main.classList.toggle("with-res", !!(showRes && def));
  res.hidden = !(showRes && def);
  if (showRes && def) drawResults(res, id, S.docs, { total: S.nos.length, revealed: !!(S.sess.reveal || {})[id], phase: (S.sess.phase || {})[id], kahoot: (S.sess.kahoot || {})[id], assign: S.assign });
  S.sv.fit();
}

main().catch((e) => { console.error(e); document.body.appendChild(el("p", { style: "padding:40px" }, "불러오지 못했습니다. 새로고침해 주세요.")); });
